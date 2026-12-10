import { describe, expect, test } from "bun:test";
import { CROP_PEST_INDEX, CROPS_WITH_PEST_GUIDE } from "./crop-pesticide-index";
import { getAllCrops } from "./master-crop-data";

describe("crop pesticide index", () => {
  test("covers every crop in the master catalog", () => {
    const missing = getAllCrops()
      .map((c) => c.name)
      .filter((name) => !CROPS_WITH_PEST_GUIDE.has(name));
    expect(missing).toEqual([]);
  });

  test("ids are unique", () => {
    const ids = CROP_PEST_INDEX.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("every chemical has a dose and a source; no-spray entries explain why", () => {
    for (const e of CROP_PEST_INDEX) {
      for (const c of e.chemicals) {
        expect(c.dose.length).toBeGreaterThan(0);
        expect(c.source.url).toMatch(/^https:\/\//);
      }
      if (e.chemicals.length === 0) expect(e.noSprayNote ?? "").not.toBe("");
    }
  });

  test("shared rice threats are listed once for all three seasons", () => {
    const blast = CROP_PEST_INDEX.find((e) => e.id === "rice-blast")!;
    expect(blast.cropList).toEqual(["বোরো ধান", "আমন ধান", "আউশ ধান"]);
  });
});

describe("pest photos", () => {
  test("every photo is a freely licensed Commons file with a credit", () => {
    const withPhoto = CROP_PEST_INDEX.filter((e) => e.photo);
    expect(withPhoto.length).toBe(CROP_PEST_INDEX.length);
    for (const e of withPhoto) {
      expect(e.photo!.src).toBeTruthy();
      if (!e.photo!.url) {
        expect(e.photo!.credit).toMatch(/^প্রকল্প মালিকের দেওয়া ছবি( · উৎস: \S+)?$/);
        continue;
      }
      expect(e.photo!.url).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      expect(e.photo!.license).toMatch(/^(CC BY(-SA)? [1-4]\.0|CC0|Public domain)/i);
      expect(e.photo!.credit.length).toBeGreaterThan(0);
      expect(e.photo!.src).toBeTruthy();
    }
  });
});
