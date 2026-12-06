import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { MAX_SPEECH_CHUNK } from "@/lib/speech-text";
import {
  LIVE_SESSION_SECONDS,
  LIVE_WS_URL,
  buildLiveSetup,
  type LiveSetup,
} from "@/lib/live-diagnosis";

const SpeakSchema = z.object({
  // Bangla chunks are split client-side; leave a little room for punctuation.
  text: z
    .string()
    .trim()
    .min(1)
    .max(MAX_SPEECH_CHUNK + 100),
});

/** One chunk of Bangla text → speech audio (Gemini TTS, admin-configurable model). */
export const speakText = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => SpeakSchema.parse(d))
  .handler(async ({ data, context }): Promise<{ audioBase64: string; mimeType: string }> => {
    const { assertAiQuota } = await import("./ai-quota.server");
    await assertAiQuota(context.supabase, "tts");
    const { getAiSetting, callSpeech } = await import("./ai-settings.server");
    const setting = await getAiSetting("tts");
    return callSpeech(setting, data.text, "Kore");
  });

const LiveSchema = z.object({
  crop: z.string().trim().min(1).max(50).nullable(),
});

export type LiveSessionTicket = {
  url: string;
  setup: LiveSetup;
  maxSeconds: number;
};

/**
 * Starts one live camera diagnosis: checks the hourly quota (failing closed,
 * because live audio+video is the costliest AI call) and returns a WebSocket
 * URL carrying a single-use token locked to this setup.
 */
export const startLiveDiagnosis = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => LiveSchema.parse(d))
  .handler(async ({ data, context }): Promise<LiveSessionTicket> => {
    const { assertAiQuota } = await import("./ai-quota.server");
    await assertAiQuota(context.supabase, "live_diagnosis", { failClosed: true });
    const { getAiSetting, createLiveToken } = await import("./ai-settings.server");
    const setting = await getAiSetting("live_diagnosis");
    const setup = buildLiveSetup(setting.model, data.crop);
    const token = await createLiveToken(setting, setup, {
      sessionMinutes: LIVE_SESSION_SECONDS / 60 + 1,
    });
    return {
      url: `${LIVE_WS_URL}?access_token=${encodeURIComponent(token)}`,
      setup,
      maxSeconds: LIVE_SESSION_SECONDS,
    };
  });
