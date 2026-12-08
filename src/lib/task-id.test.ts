import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isTaskDone, legacyUpgrades, resolveLegacyTicks, stableTaskId } from "./task-id";
import { LEGACY_TASK_TITLES } from "@/data/legacy-task-titles";
import { LEGACY_SPRAY_IDS } from "@/data/legacy-spray-ids";
import { FARMING_STAGES } from "@/data/farming-guide";
import { buildSpraySchedule } from "./spray-schedule";

describe("stable task ids", () => {
  it("does not depend on task position", () => {
    assert.equal(stableTaskId("seedling", "সেচ দিন"), stableTaskId("seedling", "সেচ দিন"));
    assert.notEqual(stableTaskId("seedling", "সেচ দিন"), stableTaskId("seedling", "সার দিন"));
  });

  it("reads old index ticks against the frozen list, not the current one", () => {
    // Brinjal vegetative index 0 used to be the shoot-borer task; a new task now sits at 0.
    const oldTitle = LEGACY_TASK_TITLES["বেগুন"].vegetative[0];
    const done = resolveLegacyTicks(new Set(["vegetative::0"]), "বেগুন");
    assert.equal(isTaskDone(done, "vegetative", oldTitle), true);
    const nowFirst = FARMING_STAGES["বেগুন"].stages.find((s) => s.id === "vegetative")!.tasks[0]
      .title;
    assert.notEqual(nowFirst, oldTitle);
    assert.equal(isTaskDone(done, "vegetative", nowFirst), false);
  });

  it("re-saves old ticks under the ID of the task they meant", () => {
    const oldTitle = LEGACY_TASK_TITLES["বেগুন"].vegetative[0];
    assert.deepEqual(legacyUpgrades(new Set(["vegetative::0"]), "বেগুন"), [
      stableTaskId("vegetative", oldTitle),
    ]);
    assert.deepEqual(
      legacyUpgrades(new Set(["vegetative::0", stableTaskId("vegetative", oldTitle)]), "বেগুন"),
      [],
    );
  });

  it("every frozen title still exists in today's guide (ticks stay visible)", () => {
    for (const [crop, stages] of Object.entries(LEGACY_TASK_TITLES)) {
      const guide = FARMING_STAGES[crop];
      assert.ok(guide, crop);
      for (const [stageId, titles] of Object.entries(stages)) {
        const now = guide.stages.find((s) => s.id === stageId)?.tasks.map((t) => t.title) ?? [];
        for (const t of titles) assert.ok(now.includes(t), `${crop} ${stageId} ${t}`);
      }
    }
  });
});

describe("old spray ticks", () => {
  it("map only to spray events that exist today", () => {
    for (const [crop, map] of Object.entries(LEGACY_SPRAY_IDS)) {
      const ids = new Set(buildSpraySchedule(crop, "2026-01-01").map((e) => e.id));
      for (const [from, to] of Object.entries(map)) {
        assert.ok(ids.has(to), `${crop} ${from} -> ${to}`);
        assert.ok(/::\d+$/.test(from), from);
      }
    }
  });
  it("are translated in the completion set", () => {
    const done = resolveLegacyTicks(new Set(["spray::vegetative::0"]), "বেগুন");
    assert.equal(done.has("spray::vegetative::brinjal-fsb"), true);
  });
});
