import { test } from "node:test";
import assert from "node:assert/strict";
import { STAGE_PROTECTION, threatById } from "./stage-protection";
import { EXTRA_THREATS, stagePhase } from "./stage-protection-extra";
import { CROP_PEST_INDEX } from "./crop-pesticide-index";
import { buildSpraySchedule } from "@/lib/spray-schedule";

test("every extra threat is attached to its crops and watched in at least one stage", () => {
  for (const e of EXTRA_THREATS) {
    for (const crop of e.crops) {
      const guide = STAGE_PROTECTION[crop];
      assert.ok(guide, `unknown crop ${crop}`);
      assert.ok(threatById(guide, e.threat.id), `${crop}: ${e.threat.id} not attached`);
      assert.ok(
        guide.stages.some((s) => s.watch.includes(e.threat.id)),
        `${crop}: ${e.threat.id} is not watched in any stage`,
      );
    }
  }
});

test("extra threats are secondary and never become plan spray reminders", () => {
  const extraIds = new Set(EXTRA_THREATS.map((e) => e.threat.id));
  for (const e of EXTRA_THREATS) assert.equal(e.threat.secondary, true, e.threat.id);
  for (const crop of Object.keys(STAGE_PROTECTION)) {
    if (crop === "টমেটো") continue; // tomato keeps its own IPM schedule
    for (const ev of buildSpraySchedule(crop)) {
      const id = ev.id.split("::")[2];
      assert.ok(!extraIds.has(id), `${crop}: reminder for secondary threat ${id}`);
    }
  }
});

test("shared pests appear once on the pesticide page with every crop", () => {
  const flea = CROP_PEST_INDEX.filter((e) => e.id === "flea-beetle");
  assert.equal(flea.length, 1);
  assert.equal(flea[0].cropList.length, 11);
  const blackRot = CROP_PEST_INDEX.find((e) => e.id === "cauli-black-rot");
  assert.deepEqual(blackRot?.cropList, ["ফুলকপি", "বাঁধাকপি", "ব্রকলি"]);
});

test("stage phases", () => {
  assert.equal(stagePhase("seedbed"), "E");
  assert.equal(stagePhase("bridge-25"), "E");
  assert.equal(stagePhase("vegetative"), "M");
  assert.equal(stagePhase("panicle"), "L");
  assert.equal(stagePhase("bridge-60"), "L");
  assert.equal(stagePhase("harvest-rice"), null);
});
