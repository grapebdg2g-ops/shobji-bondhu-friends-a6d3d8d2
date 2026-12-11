import { expect, test } from "bun:test";
import { isRecentNews, parseNewsSelection, parseNewsRanking, choosePickWithImage, KRISHOK_BARTA_FALLBACK_IMAGE, NEWS_PREPARATION_CRON, NEWS_PUBLICATION_CRON, dhakaDate, preparationReceipt, staleJobBlock, orderDraftPicks } from "./krishok-barta";

test("daily news accepts the last 24 hours, not only since Dhaka midnight", () => {
  const now = new Date("2026-12-10T01:00:00Z"); // 07:00 Dhaka
  expect(isRecentNews("2026-12-09T18:01:00Z", now)).toBe(true); // after midnight Dhaka
  expect(isRecentNews("2026-12-09T08:00:00Z", now)).toBe(true); // yesterday 14:00 Dhaka
  expect(isRecentNews("2026-12-09T00:59:00Z", now)).toBe(false); // older than 24 h
  expect(isRecentNews("invalid", now)).toBe(false);
  expect(isRecentNews("2026-12-10T03:00:00Z", now)).toBe(false); // future
});

test("news selection must identify one of the supplied headlines", () => {
  expect(parseNewsSelection('{"index":1,"summary":"কৃষি সংবাদ"}', 2).success).toBe(true);
  expect(parseNewsSelection('{"index":3,"summary":"কৃষি সংবাদ"}', 2).success).toBe(false);
  expect(parseNewsSelection('{"index":1.5,"summary":"কৃষি সংবাদ"}', 2).success).toBe(false);
});
test("ranking keeps up to three valid, distinct picks in order", () => {
  const raw = JSON.stringify({ picks: [
    { index: 2, summary: "ক" }, { index: 2, summary: "খ" }, { index: 9, summary: "গ" },
    { index: 1, summary: "ঘ" }, { index: 3, summary: "ঙ" }, { index: 4, summary: "চ" },
  ] });
  expect(parseNewsRanking(raw, 4)?.map((p) => p.index)).toEqual([2, 1, 3]);
});

test("a lower-ranked news item with a photo beats a top item without one", () => {
  expect(choosePickWithImage([{ pick: 1, image: null }, { pick: 2, image: "https://x/img.jpg" }]))
    .toEqual({ pick: 2, image: "https://x/img.jpg" });
});

test("no post goes out without an image: fallback banner when no source has a photo", () => {
  expect(choosePickWithImage([{ pick: 1, image: null }, { pick: 2, image: null }]))
    .toEqual({ pick: 1, image: KRISHOK_BARTA_FALLBACK_IMAGE });
});

test("preparation starts at 7 and publication at 8 Bangladesh time, one hour apart", () => {
  expect(NEWS_PREPARATION_CRON).toBe("0 1 * * *");
  expect(NEWS_PUBLICATION_CRON).toBe("0 2,4,6 * * *");
  expect(dhakaDate(new Date("2026-12-04T18:00:00Z"))).toBe("2026-12-05");
});

test("bad ranking output does not select a made-up news item", () => {
  expect(parseNewsRanking("truncated JSON", 3)).toBeNull();
  expect(choosePickWithImage([])).toBeNull();
});

test("a quiet news day is recorded without pausing; real failures still pause", () => {
  expect(preparationReceipt({ failure: null, skipped: false })).toEqual({ p_error: undefined, p_pause: false });
  expect(preparationReceipt({ failure: "আজকের নতুন কৃষি সংবাদ পাওয়া যায়নি", skipped: true }))
    .toEqual({ p_error: "আজকের নতুন কৃষি সংবাদ পাওয়া যায়নি", p_pause: false });
  expect(preparationReceipt({ failure: "AI সংবাদ বাছাইয়ের ফল পড়া যায়নি", skipped: false }))
    .toEqual({ p_error: "AI সংবাদ বাছাইয়ের ফল পড়া যায়নি", p_pause: true });
});

test("a pause or stuck lease from an earlier day is cleared; today's stays", () => {
  const now = new Date("2026-12-09T02:00:00Z");
  const base = { paused: false, lease_token: null, lease_until: null, attempt_date: "2026-12-07" };
  expect(staleJobBlock({ ...base, paused: true }, "2026-12-09", now)).toBe("pause");
  expect(staleJobBlock({ ...base, paused: true, attempt_date: null }, "2026-12-09", now)).toBe("pause");
  expect(staleJobBlock({ ...base, lease_token: "t", lease_until: "2026-12-07T02:30:00Z" }, "2026-12-09", now)).toBe("lease");
  expect(staleJobBlock({ ...base, paused: true, attempt_date: "2026-12-09" }, "2026-12-09", now)).toBe(null);
  expect(staleJobBlock(base, "2026-12-09", now)).toBe(null);
  expect(staleJobBlock(null, "2026-12-09", now)).toBe(null);
});

test("up to 3 drafts keep AI order, a photo pick leads, others get the fallback banner", () => {
  expect(orderDraftPicks([{ pick: 1, image: null }, { pick: 2, image: "p2" }, { pick: 3, image: null }]))
    .toEqual([{ pick: 2, image: "p2" }, { pick: 1, image: KRISHOK_BARTA_FALLBACK_IMAGE }, { pick: 3, image: KRISHOK_BARTA_FALLBACK_IMAGE }]);
  expect(orderDraftPicks([{ pick: 1, image: "p1" }, { pick: 2, image: null }]))
    .toEqual([{ pick: 1, image: "p1" }, { pick: 2, image: KRISHOK_BARTA_FALLBACK_IMAGE }]);
  expect(orderDraftPicks([])).toEqual([]);
});
