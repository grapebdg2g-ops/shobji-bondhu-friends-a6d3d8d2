// Client-only live camera diagnosis session over the Gemini Live API.
// Streams the back camera (1 JPEG frame per second) and the microphone
// (16 kHz PCM) to Gemini, and plays its spoken Bangla answer (24 kHz PCM).
// The server hands out a single-use token; the API key never reaches the phone.

import { LIVE_INPUT_RATE, LIVE_OUTPUT_RATE, buildLiveKickoff } from "@/lib/live-diagnosis";
import {
  base64ToBytes,
  bytesToBase64,
  floatToPcm16,
  pcm16ToFloat,
  resample,
} from "@/lib/pcm-audio";
import type { LiveSessionTicket } from "@/lib/voice.functions";

export type LiveStatus = "connecting" | "live" | "ended" | "error";

export type LiveCallbacks = {
  onStatus: (status: LiveStatus, message?: string) => void;
  /** Running caption of what the AI is saying (current turn). */
  onAiText: (text: string) => void;
  /** Running caption of what the farmer said (current turn). */
  onUserText: (text: string) => void;
  onSpeaking: (speaking: boolean) => void;
  /** Non-fatal problem, e.g. the microphone could not start (camera still works). */
  onWarning: (message: string) => void;
};

const FRAME_INTERVAL_MS = 1000;
const FRAME_MAX_WIDTH = 768;
const MIC_SEND_INTERVAL_MS = 100;

// Collects microphone samples off the main thread and posts them in batches.
const WORKLET_SOURCE = `
class MicCapture extends AudioWorkletProcessor {
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) this.port.postMessage(ch.slice(0));
    return true;
  }
}
registerProcessor("mic-capture", MicCapture);
`;

type LiveServerMessage = {
  setupComplete?: object;
  goAway?: object;
  serverContent?: {
    interrupted?: boolean;
    turnComplete?: boolean;
    inputTranscription?: { text?: string };
    outputTranscription?: { text?: string };
    modelTurn?: { parts?: { inlineData?: { data?: string; mimeType?: string } }[] };
  };
};

export class LiveDiagnosisSession {
  private ws: WebSocket | null = null;
  private inputCtx: AudioContext | null = null;
  private outputCtx: AudioContext | null = null;
  private micNode: AudioWorkletNode | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private micBuffer: Float32Array[] = [];
  private micTimer: number | null = null;
  private frameTimer: number | null = null;
  private endTimer: number | null = null;
  private canvas = document.createElement("canvas");
  private playing = new Set<AudioBufferSourceNode>();
  private nextPlayTime = 0;
  private aiText = "";
  private userText = "";
  private kickedOff = false;
  private stopped = false;
  muted = false;

  constructor(
    private stream: MediaStream,
    private video: HTMLVideoElement,
    private crop: string | null,
    private cb: LiveCallbacks,
  ) {}

  async start(ticket: LiveSessionTicket): Promise<void> {
    this.cb.onStatus("connecting");
    // Output context must be created/resumed during the user's tap on iOS.
    this.outputCtx = new AudioContext({ sampleRate: LIVE_OUTPUT_RATE });
    await this.outputCtx.resume().catch(() => undefined);

    const ws = new WebSocket(ticket.url);
    this.ws = ws;
    ws.onopen = () => ws.send(JSON.stringify({ setup: ticket.setup }));
    ws.onmessage = (ev) => void this.handleMessage(ev.data);
    ws.onerror = () => this.fail("সংযোগে সমস্যা হয়েছে, ইন্টারনেট দেখে আবার চেষ্টা করুন");
    ws.onclose = (ev) => {
      if (this.stopped) return;
      if (ev.code === 1000 || ev.code === 1005) this.stop();
      else this.fail(closeMessage(ev));
    };
    this.endTimer = window.setTimeout(() => this.stop(), ticket.maxSeconds * 1000);
  }

  private async handleMessage(raw: unknown) {
    const text = typeof raw === "string" ? raw : raw instanceof Blob ? await raw.text() : "";
    if (!text) return;
    let msg: LiveServerMessage;
    try {
      msg = JSON.parse(text);
    } catch {
      return;
    }
    if (msg.setupComplete) {
      await this.beginStreaming();
      return;
    }
    if (msg.goAway) {
      // Server is about to close; end cleanly instead of showing an error.
      window.setTimeout(() => this.stop(), 500);
      return;
    }
    const sc = msg.serverContent;
    if (!sc) return;
    if (sc.interrupted) this.stopPlayback();
    if (sc.inputTranscription?.text) {
      this.userText += sc.inputTranscription.text;
      this.cb.onUserText(this.userText);
    }
    if (sc.outputTranscription?.text) {
      if (!this.aiText) this.userText = "";
      this.aiText += sc.outputTranscription.text;
      this.cb.onAiText(this.aiText);
    }
    for (const part of sc.modelTurn?.parts ?? []) {
      const data = part?.inlineData?.data;
      if (typeof data === "string" && /audio/i.test(part.inlineData?.mimeType ?? "audio")) {
        this.playChunk(data);
      }
    }
    if (sc.turnComplete) {
      this.aiText = "";
      this.userText = "";
    }
  }

  private async beginStreaming() {
    if (this.stopped) return;
    this.cb.onStatus("live");
    try {
      await this.startMic();
    } catch (e) {
      console.error("[live] microphone failed", e);
      this.muted = true;
      this.cb.onWarning("মাইক্রোফোন চালু হয়নি; লিখে প্রশ্ন করতে পারেন");
    }
    this.sendFrame();
    this.frameTimer = window.setInterval(() => this.sendFrame(), FRAME_INTERVAL_MS);
  }

  private send(payload: unknown) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(payload));
  }

  private sendFrame() {
    const v = this.video;
    if (!v.videoWidth || this.stopped) return;
    const scale = Math.min(1, FRAME_MAX_WIDTH / v.videoWidth);
    this.canvas.width = Math.round(v.videoWidth * scale);
    this.canvas.height = Math.round(v.videoHeight * scale);
    const ctx = this.canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(v, 0, 0, this.canvas.width, this.canvas.height);
    const dataUrl = this.canvas.toDataURL("image/jpeg", 0.7);
    this.send({
      realtimeInput: { video: { mimeType: "image/jpeg", data: dataUrl.split(",")[1] } },
    });
    if (!this.kickedOff) {
      this.kickedOff = true;
      this.send({ realtimeInput: { text: buildLiveKickoff(this.crop) } });
    }
  }

  private async startMic() {
    const track = this.stream.getAudioTracks()[0];
    if (!track) return;
    try {
      this.inputCtx = new AudioContext({ sampleRate: LIVE_INPUT_RATE });
    } catch {
      // Some browsers refuse a custom rate; resample from the native rate instead.
      this.inputCtx = new AudioContext();
    }
    const ctx = this.inputCtx;
    await ctx.resume().catch(() => undefined);
    const url = URL.createObjectURL(new Blob([WORKLET_SOURCE], { type: "application/javascript" }));
    try {
      await ctx.audioWorklet.addModule(url);
    } finally {
      URL.revokeObjectURL(url);
    }
    this.micSource = ctx.createMediaStreamSource(new MediaStream([track]));
    this.micNode = new AudioWorkletNode(ctx, "mic-capture");
    this.micNode.port.onmessage = (ev: MessageEvent<Float32Array>) => {
      if (!this.muted) this.micBuffer.push(ev.data);
    };
    this.micSource.connect(this.micNode);
    this.micTimer = window.setInterval(() => this.flushMic(), MIC_SEND_INTERVAL_MS);
  }

  private flushMic() {
    if (!this.micBuffer.length || !this.inputCtx) return;
    const total = this.micBuffer.reduce((n, b) => n + b.length, 0);
    const joined = new Float32Array(total);
    let o = 0;
    for (const b of this.micBuffer) {
      joined.set(b, o);
      o += b.length;
    }
    this.micBuffer = [];
    const pcm = floatToPcm16(resample(joined, this.inputCtx.sampleRate, LIVE_INPUT_RATE));
    this.send({
      realtimeInput: {
        audio: { mimeType: `audio/pcm;rate=${LIVE_INPUT_RATE}`, data: bytesToBase64(pcm) },
      },
    });
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.micBuffer = [];
      this.send({ realtimeInput: { audioStreamEnd: true } });
    }
  }

  private playChunk(b64: string) {
    const ctx = this.outputCtx;
    if (!ctx || this.stopped) return;
    const samples = pcm16ToFloat(base64ToBytes(b64));
    if (!samples.length) return;
    const buffer = ctx.createBuffer(1, samples.length, LIVE_OUTPUT_RATE);
    buffer.getChannelData(0).set(samples);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(ctx.destination);
    const startAt = Math.max(ctx.currentTime + 0.02, this.nextPlayTime);
    src.start(startAt);
    this.nextPlayTime = startAt + buffer.duration;
    this.playing.add(src);
    this.cb.onSpeaking(true);
    src.onended = () => {
      this.playing.delete(src);
      if (this.playing.size === 0) this.cb.onSpeaking(false);
    };
  }

  private stopPlayback() {
    for (const src of this.playing) {
      try {
        src.stop();
      } catch {
        /* already stopped */
      }
    }
    this.playing.clear();
    this.nextPlayTime = 0;
    this.aiText = "";
    this.cb.onSpeaking(false);
  }

  /** Ask a typed question (e.g. when it is too noisy to speak). */
  sendText(text: string) {
    this.send({ realtimeInput: { text } });
  }

  private fail(message: string) {
    if (this.stopped) return;
    this.cleanup();
    this.cb.onStatus("error", message);
  }

  stop() {
    if (this.stopped) return;
    this.cleanup();
    this.cb.onStatus("ended");
  }

  private cleanup() {
    this.stopped = true;
    for (const t of [this.micTimer, this.frameTimer]) if (t !== null) window.clearInterval(t);
    if (this.endTimer !== null) window.clearTimeout(this.endTimer);
    this.stopPlayback();
    this.micSource?.disconnect();
    this.micNode?.disconnect();
    void this.inputCtx?.close().catch(() => undefined);
    void this.outputCtx?.close().catch(() => undefined);
    if (this.ws && this.ws.readyState <= WebSocket.OPEN) this.ws.close(1000);
    this.ws = null;
  }
}

function closeMessage(ev: CloseEvent): string {
  const reason = ev.reason?.toLowerCase() ?? "";
  if (reason.includes("quota") || reason.includes("resource")) {
    return "AI সেবার সীমা শেষ, পরে আবার চেষ্টা করুন";
  }
  if (reason.includes("token") || reason.includes("auth") || reason.includes("expired")) {
    return "লাইভ সেশনের মেয়াদ শেষ, আবার শুরু করুন";
  }
  return "লাইভ সংযোগ বন্ধ হয়ে গেছে, আবার চেষ্টা করুন";
}
