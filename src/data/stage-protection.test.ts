import { test } from "node:test";
import assert from "node:assert/strict";
import { STAGE_PROTECTION, threatById } from "./stage-protection";
import { FARMING_STAGES } from "./farming-guide";
import { parseDosePerLiter } from "@/lib/spray-tools";

const FIRST_EIGHT = ["বোরো ধান", "আমন ধান", "আলু", "বেগুন", "মরিচ", "পেঁয়াজ", "শসা", "ফুলকপি"];
const OFFICIAL =
  /(krishokerjanala\.gov\.bd|baritechnology\.org|brri\.portal\.gov\.bd|ppw\.krishi\.gov\.bd)\//;
// Banned or highly hazardous products must never come back in from old sources.
const FORBIDDEN = /এন্ডোসালফান|endosulfan|কার্বোফুরান|ফুরাডান|carbofuran/i;

test("the first eight crops are covered", () => {
  for (const c of FIRST_EIGHT) assert.ok(STAGE_PROTECTION[c], `missing ${c}`);
});

test("every crop in the master catalog has a guide", () => {
  for (const name of Object.keys(FARMING_STAGES))
    assert.ok(STAGE_PROTECTION[name], `missing guide for ${name}`);
});

test("every guide stage is a real master stage and every master stage has a guide", () => {
  for (const [name, crop] of Object.entries(STAGE_PROTECTION)) {
    const master = FARMING_STAGES[name];
    assert.ok(master, `${name} not in master catalog`);
    const ids = master.stages.map((s) => s.id);
    assert.deepEqual(
      crop.stages.map((s) => s.stageId),
      ids,
      `${name}: guide stages must match master stages in order`,
    );
  }
});

test("watched threats exist and threat ids are unique", () => {
  for (const [name, crop] of Object.entries(STAGE_PROTECTION)) {
    const ids = crop.threats.map((t) => t.id);
    assert.equal(new Set(ids).size, ids.length, `${name}: duplicate threat id`);
    for (const s of crop.stages)
      for (const w of s.watch) assert.ok(threatById(crop, w), `${name}/${s.stageId}: unknown ${w}`);
  }
});

test("every spray has an official source and a dose; no banned products", () => {
  for (const [name, crop] of Object.entries(STAGE_PROTECTION)) {
    for (const t of crop.threats) {
      assert.ok(t.sources.length > 0, `${name}/${t.id}: no source`);
      for (const s of t.sources) assert.match(s.url, OFFICIAL, `${name}/${t.id}: ${s.url}`);
      if (t.sprays.length === 0)
        assert.ok(t.noSprayNote, `${name}/${t.id}: no spray and no reason given`);
      for (const sp of t.sprays) {
        assert.match(sp.source.url, OFFICIAL, `${name}/${t.id}: spray source`);
        assert.ok(sp.dose.trim(), `${name}/${t.id}: empty dose`);
        assert.doesNotMatch(`${sp.ingredient} ${sp.dose} ${sp.note ?? ""}`, FORBIDDEN);
      }
    }
  }
});

test("per-litre doses parse for the tank calculator", () => {
  for (const crop of Object.values(STAGE_PROTECTION))
    for (const t of crop.threats)
      for (const sp of t.sprays)
        if (/লিটার পানি/.test(sp.dose) && !/কেজি বীজ|কেজি আলু/.test(sp.dose))
          assert.ok(parseDosePerLiter(sp.dose), `${t.id}: cannot parse "${sp.dose}"`);
});
