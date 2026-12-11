import { z } from "zod";
import newsField from "@/assets/krishok-barta-field.webp.asset.json";

/** News from the last 24 hours. A "today since midnight" window left only ~7 hours of news at
 * the 07:00 run and often found nothing; repeats are still blocked by the 14-day URL/title check. */
export function isRecentNews(pubDate: string, now = new Date(), hours = 24): boolean {
  const date = new Date(pubDate);
  if (!Number.isFinite(date.getTime()) || date > now) return false;
  return now.getTime() - date.getTime() <= hours * 3600_000;
}

export function parseNewsSelection(raw: string, count: number) {
  return z.object({
    index: z.number().int().min(0).max(count),
    summary: z.string().trim().min(1).max(2000),
    tag: z.enum(["বাজারদর", "কৃষি সহায়তা", "সতর্কতা", "কৃষি সংবাদ"]).optional(),
  }).safeParse(JSON.parse(raw.replace(/```json|```/g, "").trim()));
}
const pickSchema = z.object({
  index: z.number().int().min(1),
  summary: z.string().trim().min(1).max(2000),
  tag: z.enum(["বাজারদর", "কৃষি সহায়তা", "সতর্কতা", "কৃষি সংবাদ"]).optional(),
});
export type NewsPick = z.infer<typeof pickSchema>;

/** Ranked AI picks (best first), deduplicated and limited to supplied headlines. */
export function parseNewsRanking(raw: string, count: number): NewsPick[] | null {
  let json: unknown;
  try { json = JSON.parse(raw.replace(/```json|```/g, "").trim()); }
  catch { return null; }
  const parsed = z.object({ picks: z.array(z.unknown()).max(10) })
    .safeParse(json);
  if (!parsed.success) return null;
  const seen = new Set<number>();
  const out: NewsPick[] = [];
  for (const p of parsed.data.picks) {
    const r = pickSchema.safeParse(p);
    if (!r.success || r.data.index > count || seen.has(r.data.index)) continue;
    seen.add(r.data.index);
    out.push(r.data);
  }
  return out.slice(0, 3);
}

export const KRISHOK_BARTA_FALLBACK_IMAGE = newsField.url;
export const NEWS_PREPARATION_CRON = "0 1 * * *"; // 07:00 Dhaka
export const NEWS_PUBLICATION_CRON = "0 2,4,6 * * *"; // 08:00, 10:00, 12:00 Dhaka

/** First ranked pick that has a publisher photo wins; otherwise the top pick with the fallback banner. */
export function choosePickWithImage<T>(ranked: { pick: T; image: string | null }[]) {
  const first = ranked[0];
  if (!first) return null;
  const withPhoto = ranked.find((r) => r.image);
  if (withPhoto?.image) return { pick: withPhoto.pick, image: withPhoto.image };
  return { pick: first.pick, image: KRISHOK_BARTA_FALLBACK_IMAGE };
}

/** How a finished preparation is recorded. A quiet news day ("skip") is not an error:
 * it is shown to the owner but does not pause the job, so tomorrow runs normally.
 * Any real failure pauses for admin review so billed AI work is never replayed. */
export function preparationReceipt(outcome: { failure: string | null; skipped: boolean }) {
  if (!outcome.failure) return { p_error: undefined, p_pause: false };
  return { p_error: outcome.failure, p_pause: !outcome.skipped };
}

type JobState = { paused: boolean; lease_token: string | null; lease_until: string | null; attempt_date: string | null };

/** A pause or stuck lease left over from an earlier Dhaka day should not stop today's news.
 * Today's own failures still pause (no second AI call the same day). */
export function staleJobBlock(state: JobState | null, today: string, now = new Date()): "pause" | "lease" | null {
  if (!state) return null;
  const earlierDay = !state.attempt_date || state.attempt_date < today;
  if (!earlierDay) return null;
  if (state.paused) return "pause";
  if (state.lease_token && state.lease_until && new Date(state.lease_until) < now) return "lease";
  return null;
}

/** Draft order for the day: AI ranking, but a pick with a publisher photo leads at 08:00.
 * Picks without a photo get the fallback banner. */
export function orderDraftPicks<T>(ranked: { pick: T; image: string | null }[]) {
  const firstPhoto = ranked.findIndex((r) => r.image);
  const ordered = firstPhoto > 0 ? [ranked[firstPhoto]!, ...ranked.filter((_, i) => i !== firstPhoto)] : ranked;
  return ordered.map((r) => ({ pick: r.pick, image: r.image ?? KRISHOK_BARTA_FALLBACK_IMAGE }));
}

/** Dhaka calendar date (YYYY-MM-DD). */
export function dhakaDate(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(now);
}
