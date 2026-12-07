import { test } from "node:test";
import assert from "node:assert/strict";
import { TASK_DETAILS } from "./task-details";
import { FARMING_STAGES } from "./farming-guide";

const OFFICIAL =
  /(krishokerjanala\.gov\.bd|baritechnology\.org|brri\.portal\.gov\.bd|knowledgebank-brri\.org|bamis\.gov\.bd|agritech\.tnau\.ac\.in|objectstorage\.ap-dcc-gazipur-1\.oraclecloud15\.com\/n\/axvjbnqprylg\/b\/V2Ministry)\//;

test("every detail belongs to a real task title in that stage", () => {
  for (const [crop, details] of Object.entries(TASK_DETAILS)) {
    const guide = FARMING_STAGES[crop];
    assert.ok(guide, `${crop} not in master catalog`);
    for (const key of Object.keys(details)) {
      const [stageId, title] = key.split("::");
      const stage = guide.stages.find((s) => s.id === stageId);
      assert.ok(stage, `${crop}: unknown stage ${stageId}`);
      assert.ok(
        stage.tasks.some((t) => t.title === title),
        `${crop}/${stageId}: no task titled "${title}"`,
      );
    }
  }
});

test("every detail has steps and an official source", () => {
  for (const [crop, details] of Object.entries(TASK_DETAILS))
    for (const [key, d] of Object.entries(details)) {
      assert.ok(d.steps.length > 0, `${crop}/${key}: no steps`);
      assert.ok(d.sources.length > 0, `${crop}/${key}: no source`);
      for (const s of d.sources) assert.match(s.url, OFFICIAL, `${crop}/${key}: ${s.url}`);
    }
});
