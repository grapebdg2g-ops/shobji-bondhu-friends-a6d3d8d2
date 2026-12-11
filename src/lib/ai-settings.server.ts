// Server-only: resolves per-feature AI provider/model/key from the
// ai_model_settings table (admin-controlled) and calls the provider.
// API keys live only in server env secrets; the table stores the secret NAME.

export type AiProvider = "torveai" | "gemini" | "lovable_gateway";

export type AiSetting = {
  feature_key: string;
  provider: AiProvider;
  model: string;
  api_key_secret: string;
  is_active: boolean;
};

// Fallbacks used only when a row is missing or cannot be read; disabled rows stay disabled.
const DEFAULTS: Record<string, Omit<AiSetting, "feature_key" | "is_active">> = {
  disease_detection: {
    provider: "torveai",
    model: "claude-sonnet-5",
    api_key_secret: "TORVEAI_API_KEY",
  },
  ai_chat: { provider: "gemini", model: "gemini-2.5-flash", api_key_secret: "GEMINI_API_KEY" },
  chat_suggestions: {
    provider: "gemini",
    model: "gemini-2.5-flash",
    api_key_secret: "GEMINI_API_KEY",
  },
  soil_analysis: {
    provider: "gemini",
    model: "gemini-2.5-flash",
    api_key_secret: "GEMINI_API_KEY",
  },
  price_prediction: {
    provider: "lovable_gateway",
    model: "google/gemini-3-flash-preview",
    api_key_secret: "LOVABLE_API_KEY",
  },
  price_extraction: {
    provider: "lovable_gateway",
    model: "openai/gpt-6-astra",
    api_key_secret: "LOVABLE_API_KEY",
  },
  transcribe: {
    provider: "lovable_gateway",
    model: "openai/gpt-transcribe",
    api_key_secret: "LOVABLE_API_KEY",
  },
  // Voice AI: only Gemini speaks Bangla audio here, so both default to it.
  tts: { provider: "gemini", model: "gemini-3.8-flash-lite-tts", api_key_secret: "GEMINI_API_KEY" },
  live_diagnosis: {
    provider: "gemini",
    model: "gemini-3.8-live",
    api_key_secret: "GEMINI_API_KEY",
  },
};

export async function getAiSetting(featureKey: string): Promise<AiSetting> {
  const fallback = DEFAULTS[featureKey] ?? DEFAULTS.ai_chat;
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin
      .from("ai_model_settings" as never)
      .select("feature_key, provider, model, api_key_secret, is_active")
      .eq("feature_key", featureKey)
      .maybeSingle();
    const row = data as AiSetting | null;
    if (row) return withoutUnreachableGateway(row);
  } catch (e) {
    console.error("ai setting read failed", featureKey, e);
  }
  return withoutUnreachableGateway({ feature_key: featureKey, is_active: true, ...fallback });
}

/**
 * Lovable's AI gateway only works with the LOVABLE_API_KEY that Lovable hosting
 * provides. When the app runs elsewhere (Vercel, own server) that key is
 * missing, so fall back to direct Gemini if GEMINI_API_KEY is set.
 */
export function withoutUnreachableGateway(setting: AiSetting): AiSetting {
  if (setting.provider !== "lovable_gateway") return setting;
  if (resolveAiKey(setting.api_key_secret)) return setting;
  if (!resolveAiKey("GEMINI_API_KEY")) return setting;
  return { ...setting, provider: "gemini", model: "gemini-2.5-flash", api_key_secret: "GEMINI_API_KEY" };
}

export function resolveAiKey(secretName: string): string | null {
  const v = process.env[secretName];
  return v && v.trim() ? v.trim() : null;
}

type ChatMessage = { role: "user" | "assistant"; content: string };
type AiImage = { mimeType: string; data: string }; // base64, no data: prefix

export type AiCallOptions = {
  system?: string;
  messages: ChatMessage[];
  images?: AiImage[];
  json?: boolean;
  temperature?: number;
  maxTokens?: number;
  /** Only supported by Gemini 2.5 Flash; leave other feature requests unchanged. */
  thinkingBudget?: number;
};

const PROVIDER_URLS: Record<Exclude<AiProvider, "gemini">, string> = {
  torveai: "https://api.torveai.com/v1/chat/completions",
  lovable_gateway: "https://ai.gateway.lovable.dev/v1/chat/completions",
};

async function callOpenAiCompatible(
  setting: AiSetting,
  key: string,
  opts: AiCallOptions,
): Promise<string> {
  const messages: unknown[] = [];
  if (opts.system) messages.push({ role: "system", content: opts.system });
  for (const m of opts.messages) {
    messages.push({ role: m.role, content: m.content });
  }
  if (opts.images?.length) {
    const last = messages[messages.length - 1] as { role: string; content: unknown };
    const parts: unknown[] = [
      { type: "text", text: typeof last.content === "string" ? last.content : "" },
      ...opts.images.map((img) => ({
        type: "image_url",
        image_url: { url: `data:${img.mimeType};base64,${img.data}` },
      })),
    ];
    messages[messages.length - 1] = { role: "user", content: parts };
  }

  const res = await fetch(PROVIDER_URLS[setting.provider as "torveai" | "lovable_gateway"], {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: setting.model,
      messages,
      temperature: opts.temperature ?? 0.5,
      max_tokens: opts.maxTokens ?? 2048,
      ...(opts.json ? { response_format: { type: "json_object" } } : {}),
    }),
  });

  if (res.status === 429) throw new Error("অনেক অনুরোধ এসেছে, একটু পরে আবার চেষ্টা করুন");
  if (res.status === 401 || res.status === 403)
    throw new Error("AI API কী সমস্যা, পরে চেষ্টা করুন");
  if (!res.ok) {
    const err = await res.text().catch(() => "");
    console.error("AI provider error", setting.provider, res.status, err.slice(0, 300));
    throw new Error("AI সেবা সাড়া দিচ্ছে না");
  }
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return (data.choices?.[0]?.message?.content ?? "").trim();
}

async function callGemini(setting: AiSetting, key: string, opts: AiCallOptions): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${setting.model}:generateContent?key=${key}`;
  const contents = opts.messages.map((m, i) => {
    const parts: unknown[] = [{ text: m.content }];
    if (i === opts.messages.length - 1 && opts.images?.length) {
      for (const img of opts.images) {
        parts.push({ inline_data: { mime_type: img.mimeType, data: img.data } });
      }
    }
    return { role: m.role === "user" ? "user" : "model", parts };
  });

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...(opts.system ? { system_instruction: { parts: [{ text: opts.system }] } } : {}),
      contents,
      generationConfig: {
        temperature: opts.temperature ?? 0.5,
        maxOutputTokens: opts.maxTokens ?? 2048,
        topP: 0.8,
        ...(opts.json ? { responseMimeType: "application/json" } : {}),
        ...(opts.thinkingBudget !== undefined && /^gemini-2\.5-flash(?:$|-)/.test(setting.model)
          ? { thinkingConfig: { thinkingBudget: opts.thinkingBudget } }
          : {}),
      },
      safetySettings: [
        { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
      ],
    }),
  });

  if (res.status === 429) throw new Error("অনেক অনুরোধ এসেছে, একটু পরে আবার চেষ্টা করুন");
  if (!res.ok) {
    const err = await res.text().catch(() => "");
    console.error("Gemini error", res.status, err.slice(0, 300));
    throw new Error("AI সেবা সাড়া দিচ্ছে না");
  }
  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  return parts
    .map((p: { text?: string }) => (typeof p?.text === "string" ? p.text : ""))
    .join("")
    .trim();
}

/** Call the configured provider for a feature. Throws with a Bangla message on failure. */
export async function callAi(setting: AiSetting, opts: AiCallOptions): Promise<string> {
  assertAiActive(setting);
  const key = resolveAiKey(setting.api_key_secret);
  if (!key) throw new Error("AI সেবা এখন কনফিগার করা নেই");
  if (setting.provider === "gemini") return callGemini(setting, key, opts);
  return callOpenAiCompatible(setting, key, opts);
}

export function assertAiActive(setting: AiSetting): void {
  if (!setting.is_active) throw new Error("এই AI সেবা অ্যাডমিন বন্ধ রেখেছেন");
}

/** Audio uses the selected provider's audio protocol, never a hidden fallback. */
export async function callTranscription(
  setting: AiSetting,
  audio: { audioBase64: string; mimeType: string; extension: string },
): Promise<string> {
  assertAiActive(setting);
  const key = resolveAiKey(setting.api_key_secret);
  if (!key) throw new Error("ভয়েস সেবা এখন কনফিগার করা নেই");

  if (setting.provider === "gemini") {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(setting.model)}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: "এই অডিওর কথাগুলো মূল ভাষায় লিখুন। শুধু কথার প্রতিলিপি দিন, ব্যাখ্যা নয়।",
                },
                {
                  inline_data: { mime_type: audio.mimeType.split(";")[0], data: audio.audioBase64 },
                },
              ],
            },
          ],
        }),
      },
    );
    await assertTranscriptionResponse(res);
    const json = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    return (json.candidates?.[0]?.content?.parts ?? [])
      .map((p) => p.text ?? "")
      .join("")
      .trim();
  }

  const binary = Uint8Array.from(atob(audio.audioBase64), (c) => c.charCodeAt(0));
  const form = new FormData();
  form.append("file", new Blob([binary], { type: audio.mimeType }), `recording.${audio.extension}`);
  form.append("model", setting.model);
  const base =
    setting.provider === "torveai" ? "https://api.torveai.com" : "https://ai.gateway.lovable.dev";
  const res = await fetch(`${base}/v1/audio/transcriptions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}` },
    body: form,
  });
  await assertTranscriptionResponse(res);
  const json = (await res.json()) as { text?: string };
  return (json.text ?? "").trim();
}

async function assertTranscriptionResponse(res: Response): Promise<void> {
  if (res.status === 429) throw new Error("অনেক অনুরোধ, একটু পরে চেষ্টা করুন");
  if (res.status === 402) throw new Error("ক্রেডিট শেষ, পরে চেষ্টা করুন");
  if (!res.ok) throw new Error("নির্বাচিত ভয়েস মডেল বা API দিয়ে রূপান্তর ব্যর্থ হয়েছে");
}

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta";

/**
 * Bangla text → speech with Gemini TTS. Returns base64 audio and its MIME type
 * (WAV, or raw 24 kHz 16-bit PCM labelled audio/L16 on older models).
 */
export async function callSpeech(
  setting: AiSetting,
  text: string,
  voice: string,
): Promise<{ audioBase64: string; mimeType: string }> {
  assertAiActive(setting);
  if (setting.provider !== "gemini") throw new Error("পড়ে শোনানো শুধু Google Gemini দিয়ে চলে");
  const key = resolveAiKey(setting.api_key_secret);
  if (!key) throw new Error("ভয়েস সেবা এখন কনফিগার করা নেই");

  const request = (voiceConfig: unknown) =>
    fetch(`${GEMINI_BASE}/models/${encodeURIComponent(setting.model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: `স্পষ্ট, ধীর ও আন্তরিক বাংলা উচ্চারণে পড়ুন:\n${text}` }],
          },
        ],
        generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig } },
      }),
    });

  // Current models take voiceConfig.voice; older ones only prebuiltVoiceConfig.
  let res = await request({ voice });
  if (res.status === 400) res = await request({ prebuiltVoiceConfig: { voiceName: voice } });
  if (res.status === 429) throw new Error("অনেক অনুরোধ এসেছে, একটু পরে আবার চেষ্টা করুন");
  if (!res.ok) {
    const err = await res.text().catch(() => "");
    console.error("Gemini TTS error", res.status, err.slice(0, 300));
    throw new Error("পড়ে শোনানো যাচ্ছে না, পরে চেষ্টা করুন");
  }
  const json = (await res.json()) as {
    candidates?: {
      content?: { parts?: { inlineData?: { data?: string; mimeType?: string } }[] };
    }[];
  };
  const part = (json.candidates?.[0]?.content?.parts ?? []).find((p) => p.inlineData?.data);
  if (!part?.inlineData?.data) throw new Error("পড়ে শোনানো যাচ্ছে না, পরে চেষ্টা করুন");
  return {
    audioBase64: part.inlineData.data,
    mimeType: part.inlineData.mimeType ?? "audio/L16;rate=24000",
  };
}

/**
 * Mints a single-use Gemini Live token locked to the given setup, so the
 * browser can stream camera and microphone directly without seeing the API key.
 */
export async function createLiveToken(
  setting: AiSetting,
  setup: Record<string, unknown>,
  opts: { sessionMinutes: number },
): Promise<string> {
  assertAiActive(setting);
  if (setting.provider !== "gemini") throw new Error("লাইভ ক্যামেরা শুধু Google Gemini দিয়ে চলে");
  const key = resolveAiKey(setting.api_key_secret);
  if (!key) throw new Error("লাইভ সেবা এখন কনফিগার করা নেই");

  const now = Date.now();
  const res = await fetch(`${GEMINI_BASE}/auth_tokens`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      uses: 1,
      expireTime: new Date(now + opts.sessionMinutes * 60_000).toISOString(),
      newSessionExpireTime: new Date(now + 60_000).toISOString(),
      bidiGenerateContentSetup: setup,
    }),
  });
  if (res.status === 429) throw new Error("অনেক অনুরোধ এসেছে, একটু পরে আবার চেষ্টা করুন");
  if (!res.ok) {
    const err = await res.text().catch(() => "");
    console.error("Gemini live token error", res.status, err.slice(0, 300));
    throw new Error("লাইভ সেবা চালু করা যাচ্ছে না, পরে চেষ্টা করুন");
  }
  const json = (await res.json()) as { name?: unknown };
  if (typeof json.name !== "string" || !json.name) {
    throw new Error("লাইভ সেবা চালু করা যাচ্ছে না, পরে চেষ্টা করুন");
  }
  return json.name;
}
