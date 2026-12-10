// Crop-based spray schedule derived from master crop stages (pest/disease tasks)
// and the pesticide guide. Spray reminders reuse the crop_reminders table so the
// existing daily 6 AM reminder notifications deliver them.
import { FARMING_STAGES } from "@/data/farming-guide";
import { PESTICIDE_GUIDE, type Problem } from "@/data/pesticide-guide";
import { supabase } from "@/integrations/supabase/client";
import { addDays, toIsoDate } from "@/lib/bn-date";
import { buildTomatoSchedule } from "@/lib/tomato-spray-schedule";
import { getGapProfile } from "@/data/gap-protocol";
import { firstHarvestDay } from "@/lib/crop-stage";
import { maxPhiDays } from "@/lib/spray-tools";
import { getBioOptions } from "@/data/crop-knowledge";
import { toBn } from "@/lib/bn";
import {
  getStageProtection,
  threatById,
  TRIGGER_LABEL,
  type Threat,
} from "@/data/stage-protection";

export const SPRAY_REMINDER_PREFIX = "🧪 স্প্রে: ";

export type SprayEvent = {
  id: string; // stored in crop_task_completions.task_id
  day: number;
  title: string;
  desc: string;
  kind: "pest" | "disease" | "nutrient";
  stageName: string;
  stageIcon: string;
  problem?: Problem;
};

function matchProblem(title: string, desc: string): Problem | undefined {
  const text = `${title} ${desc}`;
  const exact = PESTICIDE_GUIDE.find((p) => text.includes(p.name));
  if (exact) return exact;
  return PESTICIDE_GUIDE.find((p) => {
    const key = p.name.split(/[\s(]/)[0];
    return key.length > 2 && text.includes(key);
  });
}

/** Turns a sourced stage-protection threat into the Problem shape the spray tools use. */
export function threatToProblem(t: Threat, cropType: string): Problem {
  return {
    id: t.id,
    type: t.kind === "pest" ? "insect" : "disease",
    name: t.name,
    emoji: t.kind === "pest" ? "🐛" : "🍂",
    crops: cropType,
    symptoms: t.sign,
    organic: t.steps,
    chemicals: t.sprays.map((s) => ({
      name: [s.ingredient, s.formulation].filter(Boolean).join(" "),
      dose: s.dose,
      method: [s.interval, s.note].filter(Boolean).join(" · ") || "স্প্রে",
    })),
    phi: t.harvestGapDays ? `${toBn(t.harvestGapDays)} দিন` : undefined,
  };
}

/**
 * Crops with a sourced stage-protection guide get their schedule from it: one
 * "watch and control" event per watched threat in each stage, spread across the
 * stage. Threshold/on-sight threats say so in the text, so nobody sprays by date alone.
 */
function buildFromStageProtection(cropType: string): SprayEvent[] | null {
  const prot = getStageProtection(cropType);
  const guide = FARMING_STAGES[cropType];
  if (!prot || !guide) return null;
  const events: SprayEvent[] = [];
  for (const stage of guide.stages) {
    const sp = prot.stages.find((s) => s.stageId === stage.id);
    if (!sp) continue;
    const threats = sp.watch
      .map((id) => threatById(prot, id))
      .filter((t): t is Threat => !!t && t.sprays.length > 0 && !t.secondary);
    const span = Math.max(1, stage.endDay - stage.startDay);
    threats.forEach((t, i) => {
      const offset = Math.min(span - 1, Math.round(((i + 1) * span) / (threats.length + 1)));
      const when =
        t.trigger === "threshold" && t.threshold
          ? `${TRIGGER_LABEL[t.trigger]}: ${t.threshold}`
          : TRIGGER_LABEL[t.trigger];
      events.push({
        id: `spray::${stage.id}::${t.id}`,
        day: stage.startDay + offset,
        title: t.name,
        desc: `${when} — ${t.sign}`,
        kind: t.kind,
        stageName: stage.name,
        stageIcon: stage.icon,
        problem: threatToProblem(t, cropType),
      });
    });
  }
  return events.sort((a, b) => a.day - b.day);
}

export function buildSpraySchedule(cropType: string, plantingDate?: string): SprayEvent[] {
  const guide = FARMING_STAGES[cropType];
  if (!guide) return [];
  if (cropType === "টমেটো" && plantingDate)
    return buildTomatoSchedule(
      plantingDate,
      guide.totalDays,
      firstHarvestDay(guide.stages, guide.totalDays),
    );
  const sourced = buildFromStageProtection(cropType);
  if (sourced) return sourced;
  const events: SprayEvent[] = [];
  for (const stage of guide.stages) {
    const sprays = stage.tasks
      .map((t, idx) => ({ t, idx }))
      .filter(({ t }) => t.type === "pest" || t.type === "disease");
    const span = Math.max(1, stage.endDay - stage.startDay);
    sprays.forEach(({ t, idx }, i) => {
      const offset = Math.min(span - 1, Math.round(((i + 1) * span) / (sprays.length + 1)));
      events.push({
        id: `spray::${stage.id}::${idx}`,
        day: stage.startDay + offset,
        title: t.title,
        desc: t.desc,
        kind: t.type as "pest" | "disease",
        stageName: stage.name,
        stageIcon: stage.icon,
        problem: matchProblem(t.title, t.desc),
      });
    });
  }
  return events.sort((a, b) => a.day - b.day);
}

/** Marks the reminder for a completed spray as done so it is no longer notified or listed. */
export async function markSprayReminderDone(
  planId: string,
  cropType: string,
  plantingDate: string,
  eventId: string,
) {
  const e = buildSpraySchedule(cropType, plantingDate).find((x) => x.id === eventId);
  if (!e) return;
  const { error } = await supabase
    .from("crop_reminders")
    .update({ is_done: true })
    .eq("plan_id", planId)
    .in("title", [
      `${SPRAY_REMINDER_PREFIX}${e.title}`,
      `${SPRAY_REMINDER_PREFIX}জৈব বিকল্প: ${e.title}`,
    ])
    .eq("reminder_date", toIsoDate(addDays(plantingDate, e.day)));
  if (error) throw error;
}

/** Harvest (first picking) day for a crop — PHI is counted from here. */
export function harvestStartFor(cropType: string): number {
  const g = FARMING_STAGES[cropType];
  return g ? firstHarvestDay(g.stages, g.totalDays) : 0;
}

/** Longest PHI among every chemical offered for this event (not just the first). */
export function eventPhiDays(e: SprayEvent): number {
  if (!e.problem) return 0;
  const stated = parseInt(bnDigits(e.problem.phi ?? ""), 10) || 0;
  return Math.max(stated, maxPhiDays(e.problem.chemicals.map((c) => c.name)));
}

const bnDigits = (s: string) => s.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));

/**
 * Harvest-safety for every plan: a chemical spray whose PHI runs past the first
 * harvest day becomes a safe bio alternative. GAP plans additionally honour the
 * crop's stricter GAP PHI.
 */
export function applyPhiSafety(
  events: SprayEvent[],
  cropType: string,
  isGap = false,
): SprayEvent[] {
  const harvestDay = harvestStartFor(cropType);
  const gapPhi = isGap ? (getGapProfile(cropType)?.phiDays ?? 0) : 0;
  return events.map((e) => {
    if (!e.problem) return e;
    const daysLeft = harvestDay - e.day;
    const phi = Math.max(eventPhiDays(e), gapPhi);
    if (phi === 0 || daysLeft > phi) return e;
    const bio = getBioOptions(`${e.title} ${e.desc} ${e.problem.name}`);
    const altText =
      bio.length > 0
        ? bio.map((b) => `${b.name} — ${b.dose} (${b.method})`).join("; ")
        : (e.problem.organic[0] ?? "নিম তেল ৫ মিলি/লিটার পানি");
    return {
      ...e,
      title: `জৈব বিকল্প: ${e.title}`,
      desc: `${isGap ? "🛡️ GAP নিয়ম: " : "⛔ "}ফসল তোলা শুরুর আনুমানিক ${toBn(Math.max(0, daysLeft))} দিন বাকি, কিন্তু রাসায়নিকের বিষ কাটতে ${toBn(phi)} দিন লাগে — তাই এখন রাসায়নিক নয়। নিরাপদ বিকল্প: ${altText}`,
      problem: undefined,
    };
  });
}

/** GAP mode wrapper (kept for existing callers). */
export function applyGapSchedule(events: SprayEvent[], cropType: string): SprayEvent[] {
  return applyPhiSafety(events, cropType, true);
}

function expectedSprayReminders(
  cropType: string,
  plantingDate: string,
  isGap: boolean,
): { title: string; reminder_date: string; e: SprayEvent }[] {
  const events = applyPhiSafety(buildSpraySchedule(cropType, plantingDate), cropType, isGap);
  return events.map((e) => ({
    title: `${SPRAY_REMINDER_PREFIX}${e.title}`,
    reminder_date: toIsoDate(addDays(plantingDate, e.day)),
    e,
  }));
}

/**
 * Removes upcoming, not-done spray reminders that no longer match the plan's schedule
 * (for example, titles from before the schedule moved to the sourced pest/disease guides).
 * Past and done reminders are kept as history. Returns how many were removed.
 */
export async function pruneStaleSprayReminders(
  planId: string,
  cropType: string,
  plantingDate: string,
  isGap = false,
): Promise<number> {
  const today = toIsoDate(new Date());
  const want = new Set(
    expectedSprayReminders(cropType, plantingDate, isGap).map(
      (r) => `${r.title}|${r.reminder_date}`,
    ),
  );
  const { data, error } = await supabase
    .from("crop_reminders")
    .select("id, title, reminder_date")
    .eq("plan_id", planId)
    .eq("is_done", false)
    .gte("reminder_date", today)
    .like("title", `${SPRAY_REMINDER_PREFIX}%`);
  if (error) throw error;
  const stale = (data ?? [])
    .filter((r) => !want.has(`${r.title}|${r.reminder_date}`))
    .map((r) => r.id);
  if (stale.length === 0) return 0;
  const { error: delError } = await supabase.from("crop_reminders").delete().in("id", stale);
  if (delError) throw delError;
  return stale.length;
}

/**
 * For plans whose farmer already set spray reminders: if any upcoming ones are stale,
 * replace them with the current schedule. Does nothing for plans without stale reminders.
 */
export async function repairSprayReminders(
  userId: string,
  planId: string,
  cropType: string,
  plantingDate: string,
  isGap = false,
): Promise<number> {
  const removed = await pruneStaleSprayReminders(planId, cropType, plantingDate, isGap);
  if (removed === 0) return 0;
  return syncSprayReminders(userId, planId, cropType, plantingDate, isGap);
}

/** Creates reminders for all upcoming spray dates of a plan (skips existing ones). */
export async function syncSprayReminders(
  userId: string,
  planId: string,
  cropType: string,
  plantingDate: string,
  isGap = false,
) {
  const today = toIsoDate(new Date());
  await pruneStaleSprayReminders(planId, cropType, plantingDate, isGap);
  const expected = expectedSprayReminders(cropType, plantingDate, isGap);
  const { data: existing } = await supabase
    .from("crop_reminders")
    .select("title, reminder_date")
    .eq("plan_id", planId)
    .like("title", `${SPRAY_REMINDER_PREFIX}%`);
  const have = new Set((existing ?? []).map((r) => `${r.title}|${r.reminder_date}`));
  const rows = expected
    .map(({ title, reminder_date, e }) => ({
      user_id: userId,
      plan_id: planId,
      crop_type: cropType,
      title,
      note: e.problem?.chemicals[0]
        ? `${e.problem.chemicals[0].name} · ${e.problem.chemicals[0].dose}`
        : e.desc.slice(0, 120),
      reminder_date,
    }))
    .filter((r) => r.reminder_date >= today && !have.has(`${r.title}|${r.reminder_date}`));
  if (rows.length === 0) return 0;
  const { error } = await supabase.from("crop_reminders").insert(rows);
  if (error) throw error;
  return rows.length;
}
