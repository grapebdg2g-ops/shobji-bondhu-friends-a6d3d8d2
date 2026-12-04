import { z } from "zod";

export function isDhakaNewsToday(pubDate: string, now = new Date()): boolean {
  const date = new Date(pubDate);
  if (!Number.isFinite(date.getTime()) || date > now) return false;
  const format = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" });
  return format.format(date) === format.format(now);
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
  const parsed = z.object({ picks: z.array(z.unknown()).max(10) })
    .safeParse(JSON.parse(raw.replace(/```json|```/g, "").trim()));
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

export const KRISHOK_BARTA_FALLBACK_IMAGE = "/krishok-barta/default.webp";

/** First ranked pick that has a publisher photo wins; otherwise the top pick with the fallback banner. */
export function choosePickWithImage<T>(ranked: { pick: T; image: string | null }[]) {
  if (!ranked.length) return null;
  const withPhoto = ranked.find((r) => r.image);
  if (withPhoto) return { pick: withPhoto.pick, image: withPhoto.image as string };
  return { pick: ranked[0].pick, image: KRISHOK_BARTA_FALLBACK_IMAGE };
}

/** Dhaka calendar date (YYYY-MM-DD). */
export function dhakaDate(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(now);
}
