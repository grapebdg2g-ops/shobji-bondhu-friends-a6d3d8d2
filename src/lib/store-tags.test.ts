import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  STORE_TAGS,
  matchProducts,
  packsFor,
  recommendationsFromText,
  tagsInText,
} from "./store-tags";
import { CROP_PEST_INDEX } from "@/data/crop-pesticide-index";
import { ACTIVE_INGREDIENTS } from "@/data/crop-knowledge";

describe("store tags", () => {
  it("has unique ids", () => {
    const ids = STORE_TAGS.map((t) => t.id);
    assert.equal(new Set(ids).size, ids.length);
  });

  it("finds ingredients with Bangla case endings and spelling variants", () => {
    assert.deepEqual(tagsInText("ম্যানকোজেবের সাথে স্পিনোস্যাড"), ["mancozeb", "spinosad"]);
    assert.deepEqual(tagsInText("ক্লোরানট্রানিলিপ্রোল ১৮.৫ এসসি"), ["chlorantraniliprole"]);
    assert.deepEqual(tagsInText("বোরিক এসিড ১০ কেজি/হেক্টর"), ["boron"]);
  });

  it("prefers the longer name", () => {
    assert.deepEqual(tagsInText("ট্রাইকো কম্পোস্ট দিন"), ["tricho-compost"]);
    assert.deepEqual(tagsInText("জিংক সালফেট"), ["zinc"]);
  });

  it("does not match inside other words", () => {
    assert.deepEqual(tagsInText("নিম্ন মাত্রা"), []);
    assert.deepEqual(tagsInText("dimethoates"), []);
    assert.deepEqual(tagsInText("সালফেট"), []);
  });

  it("never returns blocked ingredients", () => {
    assert.deepEqual(tagsInText("carbofuran"), []);
  });

  it("splits alternatives and keeps mixes together", () => {
    assert.deepEqual(recommendationsFromText("ম্যানকোজেব বা প্রোপিনেব"), [
      ["mancozeb"],
      ["propineb"],
    ]);
    assert.deepEqual(recommendationsFromText("মেটালাক্সিল + ম্যানকোজেব ২ গ্রাম/লিটার"), [
      ["metalaxyl", "mancozeb"],
    ]);
    assert.deepEqual(
      recommendationsFromText([
        "আক্রান্ত পাতা তুলে ফেলুন",
        "ম্যানকোজেব ৮০ WP ২ গ্রাম/লিটার",
        "বেশি হলে মেটালাক্সিল + ম্যানকোজেব",
      ]),
      [["mancozeb"], ["metalaxyl", "mancozeb"]],
    );
  });

  it("covers every chemical in the pesticide guide", () => {
    const missing = new Set<string>();
    for (const e of CROP_PEST_INDEX)
      for (const ch of e.chemicals) {
        const name = ch.name.replace(/(বিষটোপ)/, "");
        if (!tagsInText(name).length && !/ব্লিচিং|বীজের দ্রবণ/.test(name)) missing.add(ch.name);
      }
    assert.deepEqual([...missing], []);
  });

  it("covers every active ingredient in crop knowledge (except blocked)", () => {
    const missing = ACTIVE_INGREDIENTS.filter(
      (a) => a.id !== "carbofuran" && !tagsInText(a.ingredient).length,
    ).map((a) => a.ingredient);
    assert.deepEqual(missing, []);
  });
});

describe("matchProducts", () => {
  const P = (
    id: string,
    tags: string[],
    extra: Partial<{ stock: number; pin: number; price: number }> = {},
  ) => ({
    id,
    ingredient_ids: tags,
    stock: 10,
    pin: 0,
    price: 100,
    ...extra,
  });
  const products = [
    P("mz-big", ["mancozeb"], { price: 600 }),
    P("mz-small", ["mancozeb"], { price: 190 }),
    P("mz-out", ["mancozeb"], { price: 50, stock: 0 }),
    P("ridomil", ["metalaxyl", "mancozeb"]),
    P("boron", ["boron"]),
  ];

  it("separates exact products from mixes and sorts stock then price", () => {
    const m = matchProducts(products, ["mancozeb"]);
    assert.deepEqual(
      m.exact.map((p) => p.id),
      ["mz-small", "mz-big", "mz-out"],
    );
    assert.deepEqual(
      m.mixes.map((p) => p.id),
      ["ridomil"],
    );
  });

  it("matches a mix only to the same mix", () => {
    const m = matchProducts(products, ["metalaxyl", "mancozeb"]);
    assert.deepEqual(
      m.exact.map((p) => p.id),
      ["ridomil"],
    );
    assert.deepEqual(m.mixes, []);
  });

  it("puts pinned products first", () => {
    const m = matchProducts(
      [...products, P("pinned", ["mancozeb"], { pin: 5, price: 999 })],
      ["mancozeb"],
    );
    assert.equal(m.exact[0].id, "pinned");
  });
});

describe("packsFor", () => {
  it("rounds up to whole packs", () => {
    assert.equal(packsFor(0.67, 500), 2);
    assert.equal(packsFor(1, 1000), 1);
    assert.equal(packsFor(13.4, 10000), 2);
  });
  it("needs a pack weight", () => {
    assert.equal(packsFor(1, null), null);
    assert.equal(packsFor(0, 500), null);
  });
});
