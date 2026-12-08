// Stable checklist task IDs: derived from the task title, not its list position,
// so inserting/reordering guide tasks never moves a farmer's tick.
// Legacy ticks were stored as `${stageId}::${index}` against the task list of Oct 2026.
// They are resolved through a frozen snapshot of that list, never the current one,
// because tasks have since been inserted and the indices no longer line up.
import { LEGACY_TASK_TITLES } from "@/data/legacy-task-titles";
import { LEGACY_SPRAY_IDS } from "@/data/legacy-spray-ids";

function hash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

export function stableTaskId(stageId: string, title: string): string {
  return `${stageId}::t${hash(title.trim())}`;
}

export function legacyTaskId(stageId: string, idx: number): string {
  return `${stageId}::${idx}`;
}

const LEGACY_TASK_RE = /^([^:]+)::(\d+)$/;

/** The stable ID an old index tick really meant, or null if it is not a legacy tick. */
export function legacyToStable(cropType: string, taskId: string): string | null {
  const m = LEGACY_TASK_RE.exec(taskId);
  if (!m) return null;
  const title = LEGACY_TASK_TITLES[cropType]?.[m[1]]?.[Number(m[2])];
  return title ? stableTaskId(m[1], title) : null;
}

/** The current spray event an old index-based spray tick refers to, if any. */
export function legacyToSprayId(cropType: string, taskId: string): string | null {
  return LEGACY_SPRAY_IDS[cropType]?.[taskId] ?? null;
}

/**
 * A plan's completion set with old ticks translated to the IDs used today.
 * Old raw IDs stay in the set; nothing matches them by position any more.
 */
export function resolveLegacyTicks(done: Set<string>, cropType: string): Set<string> {
  const out = new Set(done);
  for (const id of done) {
    const mapped = legacyToStable(cropType, id) ?? legacyToSprayId(cropType, id);
    if (mapped) out.add(mapped);
  }
  return out;
}

export function isTaskDone(done: Set<string>, stageId: string, title: string): boolean {
  return done.has(stableTaskId(stageId, title));
}

/** Translated IDs of old ticks that are not saved yet, to re-save once. */
export function legacyUpgrades(done: Set<string>, cropType: string): string[] {
  const out: string[] = [];
  for (const id of done) {
    const mapped = legacyToStable(cropType, id) ?? legacyToSprayId(cropType, id);
    if (mapped && !done.has(mapped) && !out.includes(mapped)) out.push(mapped);
  }
  return out;
}
