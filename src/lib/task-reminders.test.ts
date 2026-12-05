import { expect, mock, test } from "bun:test";

mock.module("@/integrations/supabase/client", () => ({ supabase: {} }));
const { taskReminderDate } = await import("./task-reminders");

test("future stage start is used as the reminder date", () => {
  const now = new Date(2026, 11, 5, 10);
  expect(taskReminderDate("2026-12-01", 20, now)).toBe("2026-12-21");
});

test("stage already started or starting today falls back to tomorrow", () => {
  const now = new Date(2026, 11, 5, 10);
  expect(taskReminderDate("2026-11-01", 10, now)).toBe("2026-12-06");
  expect(taskReminderDate("2026-12-01", 4, now)).toBe("2026-12-06");
});

test("stage starting tomorrow is kept", () => {
  const now = new Date(2026, 11, 5, 10);
  expect(taskReminderDate("2026-12-01", 5, now)).toBe("2026-12-06");
});
