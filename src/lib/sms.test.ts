import { expect, test } from "bun:test";
import { readSmsConfig, sendSms, smsDeliversToPhones, toProviderNumber } from "./sms";
import { dispatchSmsOutbox, type OutboxRow, type SmsStore } from "./sms-dispatch";

test("SMS is off unless a known provider and key are configured", () => {
  expect(readSmsConfig({}).provider).toBe("off");
  expect(readSmsConfig({ SMS_PROVIDER: "twilio", SMS_API_KEY: "k" }).provider).toBe("off");
  expect(readSmsConfig({ SMS_PROVIDER: "smsnetbd" }).provider).toBe("off");
  expect(readSmsConfig({ SMS_PROVIDER: " SMSNETBD ", SMS_API_KEY: "k" }).provider).toBe("smsnetbd");
  expect(smsDeliversToPhones(readSmsConfig({ SMS_PROVIDER: "log" }))).toBe(false);
});

test("phone numbers are normalized for the provider", () => {
  expect(toProviderNumber("০১৭১২৩৪৫৬৭৮")).toBe("8801712345678");
  expect(toProviderNumber("+8801912345678")).toBe("8801912345678");
  expect(toProviderNumber("12345")).toBeNull();
  expect(toProviderNumber(null)).toBeNull();
});

test("sms.net.bd success and permanent error mapping", async () => {
  const config = readSmsConfig({
    SMS_PROVIDER: "smsnetbd",
    SMS_API_KEY: "key",
    SMS_SENDER_ID: "Krishok",
  });
  let sentBody = "";
  const ok = await sendSms(config, "8801712345678", "হ্যালো", async (_url, init) => {
    sentBody = String(init.body);
    return Response.json({ error: 0, msg: "ok", data: { request_id: 42 } });
  });
  expect(ok).toEqual({ ok: true, providerRef: "42" });
  expect(sentBody).toContain("sender_id=Krishok");
  const broke = await sendSms(config, "8801712345678", "x", async () =>
    Response.json({ error: 417, msg: "Insufficient balance" }),
  );
  expect(broke.ok).toBe(false);
  if (!broke.ok) expect(broke.retry).toBe(false);
  const flaky = await sendSms(config, "8801712345678", "x", async () => {
    throw new Error("down");
  });
  if (!flaky.ok) expect(flaky.retry).toBe(true);
});

function memoryStore(
  rows: (OutboxRow & { status: string })[],
  phones: Record<string, string | null>,
) {
  const store: SmsStore & { rows: typeof rows; expired: number } = {
    rows,
    expired: 0,
    expireStale: async () => {
      store.expired++;
    },
    loadPending: async (limit) => rows.filter((r) => r.status === "pending").slice(0, limit),
    loadPhones: async (ids) => new Map(ids.map((id) => [id, phones[id] ?? null])),
    claim: async (row) => {
      const r = rows.find((x) => x.id === row.id)!;
      if (r.status !== "pending" || r.attempts !== row.attempts) return false;
      r.attempts++;
      return true;
    },
    finish: async (id, patch) => {
      rows.find((x) => x.id === id)!.status = patch.status;
    },
  };
  return store;
}

test("disabled provider sends nothing and leaves rows pending", async () => {
  const store = memoryStore(
    [{ id: "1", user_id: "u", body: "b", attempts: 0, status: "pending" }],
    { u: "01712345678" },
  );
  let calls = 0;
  const res = await dispatchSmsOutbox(readSmsConfig({}), store, async () => {
    calls++;
    return { ok: true, providerRef: null };
  });
  expect(res.disabled).toBe(true);
  expect(calls).toBe(0);
  expect(store.expired).toBe(1);
  expect(store.rows[0].status).toBe("pending");
});

test("dispatch sends, skips phoneless users and retries transient failures", async () => {
  const store = memoryStore(
    [
      { id: "1", user_id: "a", body: "b", attempts: 0, status: "pending" },
      { id: "2", user_id: "b", body: "b", attempts: 0, status: "pending" },
      { id: "3", user_id: "c", body: "b", attempts: 0, status: "pending" },
      { id: "4", user_id: "c", body: "b", attempts: 2, status: "pending" },
    ],
    { a: "01712345678", b: null, c: "01812345678" },
  );
  const config = readSmsConfig({ SMS_PROVIDER: "smsnetbd", SMS_API_KEY: "k" });
  const res = await dispatchSmsOutbox(config, store, async (to) =>
    to === "8801712345678"
      ? { ok: true, providerRef: "r" }
      : { ok: false, retry: true, error: "net" },
  );
  expect(store.rows.map((r) => r.status)).toEqual(["sent", "skipped", "pending", "failed"]);
  expect(res).toEqual({ disabled: false, sent: 1, failed: 1, skipped: 1 });
});
