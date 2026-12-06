// Client-only read-aloud player. One text plays at a time across the app.
// Uses the phone's own Bangla voice when it has one (free, works offline and
// saves mobile data); otherwise asks the server for Gemini Bangla speech,
// chunk by chunk, fetching the next chunk while the current one plays.

import { speakText } from "@/lib/voice.functions";
import { speechToWav } from "@/lib/pcm-audio";
import { splitForSpeech, toSpeakableText } from "@/lib/speech-text";

export type SpeechState = { id: string | null; status: "idle" | "loading" | "playing" };

let state: SpeechState = { id: null, status: "idle" };
const listeners = new Set<() => void>();
let runToken = 0;
let audio: HTMLAudioElement | null = null;
let objectUrl: string | null = null;
// Recently spoken chunks, so pressing play again does not spend quota or data.
const audioCache = new Map<string, Blob>();
const AUDIO_CACHE_LIMIT = 30;

function setState(next: SpeechState) {
  state = next;
  listeners.forEach((l) => l());
}

export function subscribeSpeech(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSpeechState(): SpeechState {
  return state;
}

const IDLE: SpeechState = { id: null, status: "idle" };
export function getServerSpeechState(): SpeechState {
  return IDLE;
}

function releaseAudio() {
  if (audio) {
    audio.pause();
    audio.src = "";
    audio = null;
  }
  if (objectUrl) {
    URL.revokeObjectURL(objectUrl);
    objectUrl = null;
  }
}

export function stopSpeech() {
  runToken++;
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  releaseAudio();
  if (state.status !== "idle") setState(IDLE);
}

/** A Bangla voice installed on the device, if any. */
async function findBanglaVoice(): Promise<SpeechSynthesisVoice | null> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const pick = () =>
    window.speechSynthesis
      .getVoices()
      .find((v) => v.lang.toLowerCase().replace("_", "-").startsWith("bn")) ?? null;
  const now = pick();
  if (now || window.speechSynthesis.getVoices().length > 0) return now;
  // Voices load asynchronously on first use in Chrome/Android.
  await new Promise<void>((resolve) => {
    const done = () => {
      window.speechSynthesis.removeEventListener("voiceschanged", done);
      resolve();
    };
    window.speechSynthesis.addEventListener("voiceschanged", done);
    setTimeout(done, 700);
  });
  return pick();
}

function speakLocally(chunks: string[], voice: SpeechSynthesisVoice, token: number): Promise<void> {
  return new Promise((resolve) => {
    let i = 0;
    const next = () => {
      if (token !== runToken || i >= chunks.length) return resolve();
      const u = new SpeechSynthesisUtterance(chunks[i++]);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = 0.95;
      u.onend = next;
      u.onerror = () => resolve();
      window.speechSynthesis.speak(u);
    };
    next();
  });
}

async function fetchChunk(text: string): Promise<Blob> {
  const cached = audioCache.get(text);
  if (cached) return cached;
  const { audioBase64, mimeType } = await speakText({ data: { text } });
  const wav = speechToWav(audioBase64, mimeType);
  const blob = new Blob([wav.buffer as ArrayBuffer], { type: "audio/wav" });
  audioCache.set(text, blob);
  if (audioCache.size > AUDIO_CACHE_LIMIT) {
    const oldest = audioCache.keys().next().value;
    if (oldest !== undefined) audioCache.delete(oldest);
  }
  return blob;
}

function playBlob(blob: Blob, token: number): Promise<void> {
  return new Promise((resolve, reject) => {
    if (token !== runToken) return resolve();
    releaseAudio();
    objectUrl = URL.createObjectURL(blob);
    audio = new Audio(objectUrl);
    audio.onended = () => resolve();
    audio.onerror = () => reject(new Error("অডিও চালানো যাচ্ছে না"));
    audio.play().catch(reject);
  });
}

async function speakWithServer(chunks: string[], id: string, token: number) {
  let pending = fetchChunk(chunks[0]);
  for (let i = 0; i < chunks.length; i++) {
    const blob = await pending;
    if (token !== runToken) return;
    // Prefetch the next chunk while this one plays.
    if (i + 1 < chunks.length) {
      pending = fetchChunk(chunks[i + 1]);
      pending.catch(() => undefined);
    }
    setState({ id, status: "playing" });
    await playBlob(blob, token);
  }
}

function friendlyError(e: unknown): string {
  const msg = e instanceof Error ? e.message : "";
  if (/unauthori/i.test(msg)) return "AI কণ্ঠে শুনতে লগইন করুন";
  if (/[ঀ-৿]/.test(msg)) return msg;
  return "পড়ে শোনানো যাচ্ছে না, পরে চেষ্টা করুন";
}

/**
 * Read text aloud in Bangla. Pressing again on the same id stops it.
 * Resolves when playback ends; rejects with a Bangla message on failure.
 */
export async function toggleSpeech(id: string, text: string): Promise<void> {
  if (state.id === id && state.status !== "idle") {
    stopSpeech();
    return;
  }
  stopSpeech();
  const token = runToken;
  const chunks = splitForSpeech(toSpeakableText(text));
  if (chunks.length === 0) return;
  setState({ id, status: "loading" });
  try {
    const voice = await findBanglaVoice();
    if (token !== runToken) return;
    if (voice) {
      setState({ id, status: "playing" });
      await speakLocally(chunks, voice, token);
    } else {
      await speakWithServer(chunks, id, token);
    }
  } catch (e) {
    if (token === runToken) throw new Error(friendlyError(e));
  } finally {
    if (token === runToken) {
      releaseAudio();
      setState(IDLE);
    }
  }
}
