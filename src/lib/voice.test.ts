/// <reference types="bun" />
import { afterEach, expect, mock, test } from "bun:test";

mock.module("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }),
    }),
  },
}));

const { callSpeech, createLiveToken } = await import("./ai-settings.server");
const { splitForSpeech, toSpeakableText, MAX_SPEECH_CHUNK } = await import("./speech-text");
const { buildLiveSetup, buildLiveSystemPrompt } = await import("./live-diagnosis");
const pcm = await import("./pcm-audio");

const originalFetch = globalThis.fetch;
process.env.VOICE_TEST_KEY = "test-only-credential";
const setting = (provider: "gemini" | "torveai", active = true) => ({
  feature_key: "tts",
  provider,
  model: "voice-model",
  api_key_secret: "VOICE_TEST_KEY",
  is_active: active,
});
afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("speakable text drops markdown, links and emoji but keeps Bangla words", () => {
  const out = toSpeakableText("## 🌱 টমেটো\n- **পাতা** হলুদ [দেখুন](https://x.y) ✅\n| ক | খ |");
  expect(out).toContain("টমেটো");
  expect(out).toContain("পাতা হলুদ দেখুন");
  expect(out).not.toMatch(/[#*|🌱✅]|https/u);
});

test("speech chunks break at sentence ends and never exceed the limit", () => {
  const sentence = "আক্রান্ত পাতা তুলে পুড়িয়ে ফেলুন।";
  const chunks = splitForSpeech(Array(40).fill(sentence).join(" "));
  expect(chunks.length).toBeGreaterThan(1);
  for (const c of chunks) {
    expect(c.length).toBeLessThanOrEqual(MAX_SPEECH_CHUNK);
    expect(c.endsWith("।")).toBe(true);
  }
  const long = splitForSpeech("শব্দ ".repeat(300));
  for (const c of long) expect(c.length).toBeLessThanOrEqual(MAX_SPEECH_CHUNK);
  expect(splitForSpeech("")).toEqual([]);
});

test("PCM helpers round-trip and wrap raw speech in a playable WAV", () => {
  const floats = new Float32Array([0, 0.5, -0.5, 1, -1]);
  const back = pcm.pcm16ToFloat(pcm.floatToPcm16(floats));
  floats.forEach((v, i) => expect(Math.abs(back[i] - v)).toBeLessThan(0.001));
  expect(pcm.resample(new Float32Array(48), 48000, 16000).length).toBe(16);
  const raw = pcm.floatToPcm16(floats);
  const wav = pcm.speechToWav(pcm.bytesToBase64(raw), "audio/L16;codec=pcm;rate=24000");
  expect(pcm.isWav(wav)).toBe(true);
  expect(new DataView(wav.buffer).getUint32(24, true)).toBe(24000);
  // Already-WAV replies are passed through untouched.
  expect(pcm.speechToWav(pcm.bytesToBase64(wav), "audio/wav")).toEqual(wav);
});

test("speech retries with the older voice field and returns the audio", async () => {
  const bodies: Record<string, unknown>[] = [];
  globalThis.fetch = mock(async (_url: string, init: RequestInit) => {
    bodies.push(JSON.parse(String(init.body)));
    if (bodies.length === 1) return new Response("bad voice", { status: 400 });
    return Response.json({
      candidates: [
        { content: { parts: [{ inlineData: { data: "QUJD", mimeType: "audio/wav" } }] } },
      ],
    });
  }) as unknown as typeof fetch;
  const out = await callSpeech(setting("gemini"), "নমস্কার", "Kore");
  expect(out).toEqual({ audioBase64: "QUJD", mimeType: "audio/wav" });
  const cfg = (b: Record<string, unknown>) =>
    (b.generationConfig as { speechConfig: { voiceConfig: unknown } }).speechConfig.voiceConfig;
  expect(cfg(bodies[0])).toEqual({ voice: "Kore" });
  expect(cfg(bodies[1])).toEqual({ prebuiltVoiceConfig: { voiceName: "Kore" } });
});

test("speech and live refuse non-Gemini or disabled settings without calling out", async () => {
  globalThis.fetch = mock(() => {
    throw new Error("provider must not run");
  }) as unknown as typeof fetch;
  await expect(callSpeech(setting("torveai"), "ক", "Kore")).rejects.toThrow("Gemini");
  await expect(callSpeech(setting("gemini", false), "ক", "Kore")).rejects.toThrow("বন্ধ");
  await expect(
    createLiveToken(setting("torveai"), {}, { sessionMinutes: 6 }),
  ).rejects.toThrow("Gemini");
});

test("live token is single-use, short-lived and locked to the setup", async () => {
  let body: Record<string, unknown> = {};
  let url = "";
  globalThis.fetch = mock(async (u: string, init: RequestInit) => {
    url = u;
    body = JSON.parse(String(init.body));
    return Response.json({ name: "auth_tokens/abc" });
  }) as unknown as typeof fetch;
  const setup = buildLiveSetup("live-model", "টমেটো");
  const token = await createLiveToken(setting("gemini"), setup, { sessionMinutes: 6 });
  expect(token).toBe("auth_tokens/abc");
  expect(url).toEndWith("/v1beta/auth_tokens");
  expect(body.uses).toBe(1);
  expect(body.bidiGenerateContentSetup).toEqual(JSON.parse(JSON.stringify(setup)));
  const minutes = (Date.parse(String(body.expireTime)) - Date.now()) / 60_000;
  expect(minutes).toBeGreaterThan(5);
  expect(minutes).toBeLessThanOrEqual(6);
});

test("live setup answers in Bangla audio with safety rules", () => {
  const setup = buildLiveSetup("live-model", null);
  expect(setup.model).toBe("models/live-model");
  expect(buildLiveSetup("models/x", null).model).toBe("models/x");
  expect(setup.generationConfig.responseModalities).toEqual(["AUDIO"]);
  const prompt = buildLiveSystemPrompt("বেগুন");
  expect(prompt).toContain("বেগুন");
  expect(prompt).toContain("বাংলায়");
  expect(prompt).toContain("DAE");
  expect(prompt).toContain("PHI");
});
