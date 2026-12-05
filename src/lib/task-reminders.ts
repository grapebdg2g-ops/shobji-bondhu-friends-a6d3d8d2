// One-tap reminder for a single plan task ("রিমাইন্ডার" button in the task sheet).
// Reuses crop_reminders so the daily 06:00 Dhaka crop-reminders job delivers it.
import { supabase } from "@/integrations/supabase/client";
import { addDays, toIsoDate } from "@/lib/bn-date";

export const TASK_REMINDER_PREFIX = "⏰ কাজ: ";

/**
 * The day the reminder should fire: the task's stage start date when that is still ahead,
 * otherwise tomorrow (today's 06:00 run has usually passed already).
 */
export function taskReminderDate(plantingDate: string, stageStartDay: number, now = new Date()) {
  const stageStart = toIsoDate(addDays(plantingDate, stageStartDay));
  const tomorrow = toIsoDate(addDays(now, 1));
  return stageStart > tomorrow ? stageStart : tomorrow;
}

export type TaskReminderResult = { date: string; alreadySet: boolean };

export async function setTaskReminder(input: {
  userId: string;
  planId: string;
  cropType: string;
  plantingDate: string;
  stageStartDay: number;
  taskTitle: string;
  taskDesc?: string;
}): Promise<TaskReminderResult> {
  const title = `${TASK_REMINDER_PREFIX}${input.taskTitle}`;
  const today = toIsoDate(new Date());
  const { data: existing, error: readError } = await supabase
    .from("crop_reminders")
    .select("reminder_date")
    .eq("plan_id", input.planId)
    .eq("title", title)
    .eq("is_done", false)
    .gte("reminder_date", today)
    .limit(1);
  if (readError) throw readError;
  if (existing?.length) return { date: existing[0].reminder_date, alreadySet: true };

  const date = taskReminderDate(input.plantingDate, input.stageStartDay);
  const { error } = await supabase.from("crop_reminders").insert({
    user_id: input.userId,
    plan_id: input.planId,
    crop_type: input.cropType,
    title,
    note: input.taskDesc ? input.taskDesc.slice(0, 120) : null,
    reminder_date: date,
  });
  if (error) throw error;
  return { date, alreadySet: false };
}
