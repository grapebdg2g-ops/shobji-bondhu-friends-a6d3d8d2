// Server-only: per-user hourly AI quota, enforced in the database by
// public.consume_ai_quota (limits live there). Called with the caller's own
// Supabase client so the quota is tied to the verified auth.uid().

export type AiQuotaFeature =
  | "chat"
  | "follow_ups"
  | "transcribe"
  | "soil_extract"
  | "tts"
  | "live_diagnosis";

export const AI_QUOTA_EXCEEDED_MESSAGE =
  "এক ঘণ্টায় অনেকবার ব্যবহার করা হয়েছে, একটু পর আবার চেষ্টা করুন";

type RpcClient = {
  rpc: (fn: never, args: never) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
};

/**
 * Returns true and records one use when the caller is under the limit.
 * A database error (e.g. the quota function is not deployed yet) is logged and
 * allowed through, so a missing migration never takes AI features offline.
 * Costly features pass failClosed so a failed check blocks the call instead.
 */
export async function consumeAiQuota(
  supabase: unknown,
  feature: AiQuotaFeature,
  opts: { failClosed?: boolean } = {},
): Promise<boolean> {
  const { data, error } = await (supabase as RpcClient).rpc(
    "consume_ai_quota" as never,
    { _feature: feature } as never,
  );
  if (error) {
    console.error(`[ai-quota] check failed for ${feature}:`, error.message);
    return !opts.failClosed;
  }
  return data === true;
}

export async function assertAiQuota(
  supabase: unknown,
  feature: AiQuotaFeature,
  opts: { failClosed?: boolean } = {},
): Promise<void> {
  if (!(await consumeAiQuota(supabase, feature, opts))) throw new Error(AI_QUOTA_EXCEEDED_MESSAGE);
}
