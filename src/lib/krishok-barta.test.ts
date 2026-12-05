import { expect, test } from "bun:test";
import { isDhakaNewsToday, parseNewsSelection, parseNewsRanking, choosePickWithImage, KRISHOK_BARTA_FALLBACK_IMAGE, NEWS_PREPARATION_CRON, NEWS_PUBLICATION_CRON, dhakaDate } from "./krishok-barta";

test("daily news uses today's Bangladesh date, not the previous 24 hours", () => {
  const now = new Date("2026-11-14T02:00:00Z");
  expect(isDhakaNewsToday("2026-11-13T18:01:00Z", now)).toBe(true);
  expect(isDhakaNewsToday("2026-11-13T17:59:00Z", now)).toBe(false);
  expect(isDhakaNewsToday("invalid", now)).toBe(false);
  expect(isDhakaNewsToday("2026-11-14T03:00:00Z", now)).toBe(false);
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
  expect(NEWS_PUBLICATION_CRON).toBe("0 2 * * *");
  expect(dhakaDate(new Date("2026-12-04T18:00:00Z"))).toBe("2026-12-05");
});

test("bad ranking output does not select a made-up news item", () => {
  expect(parseNewsRanking("truncated JSON", 3)).toBeNull();
  expect(choosePickWithImage([])).toBeNull();
});
