/// <reference types="bun" />
import { expect, test } from "bun:test";
import { AI_QUOTA_EXCEEDED_MESSAGE, assertAiQuota, consumeAiQuota } from "./ai-quota.server";
import { isAuthorizedCronRequest, safeEqual } from "./cron-auth.server";

const client = (result: { data: unknown; error: { message: string } | null }) => {
  const calls: unknown[][] = [];
  return {
    calls,
    rpc: async (...args: unknown[]) => {
      calls.push(args);
      return result;
    },
  };
};

test("quota allows a call the database accepts and names the feature", async () => {
  const c = client({ data: true, error: null });
  expect(await consumeAiQuota(c, "chat")).toBe(true);
  expect(c.calls[0]).toEqual(["consume_ai_quota", { _feature: "chat" }]);
});

test("quota rejects a call once the database says the limit is reached", async () => {
  const c = client({ data: false, error: null });
  expect(await consumeAiQuota(c, "transcribe")).toBe(false);
  await expect(assertAiQuota(c, "transcribe")).rejects.toThrow(AI_QUOTA_EXCEEDED_MESSAGE);
});

test("quota lets the call through when the check itself fails", async () => {
  const c = client({ data: null, error: { message: "function does not exist" } });
  expect(await consumeAiQuota(c, "soil_extract")).toBe(true);
});

test("costly features are blocked when the check itself fails", async () => {
  const c = client({ data: null, error: { message: "Unknown AI feature" } });
  expect(await consumeAiQuota(c, "live_diagnosis", { failClosed: true })).toBe(false);
  await expect(assertAiQuota(c, "live_diagnosis", { failClosed: true })).rejects.toThrow(
    AI_QUOTA_EXCEEDED_MESSAGE,
  );
});

test("cron secret comparison is exact", () => {
  expect(safeEqual("abc123", "abc123")).toBe(true);
  expect(safeEqual("abc123", "abc124")).toBe(false);
  expect(safeEqual("abc", "abc123")).toBe(false);
  expect(safeEqual("", "x")).toBe(false);
});

test("cron requests need the configured secret", () => {
  const prev = process.env.CRON_SECRET;
  process.env.CRON_SECRET = "s3cret";
  const req = (h: Record<string, string>) => new Request("https://x/hook", { headers: h });
  expect(isAuthorizedCronRequest(req({ "x-cron-secret": "s3cret" }))).toBe(true);
  expect(isAuthorizedCronRequest(req({ "x-cron-secret": "wrong" }))).toBe(false);
  expect(isAuthorizedCronRequest(req({}))).toBe(false);
  process.env.CRON_SECRET = prev;
});
