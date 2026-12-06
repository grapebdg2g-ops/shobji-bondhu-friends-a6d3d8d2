import { sendSms, toProviderNumber, type SmsConfig, type SmsResult } from "./sms";

export const SMS_BATCH = 50;
export const SMS_MAX_ATTEMPTS = 3;

export type OutboxRow = { id: string; user_id: string; body: string; attempts: number };

export type SmsStore = {
  /** Expire rows older than a day so a provider switched on later never sends stale prices. */
  expireStale: () => Promise<void>;
  loadPending: (limit: number) => Promise<OutboxRow[]>;
  loadPhones: (userIds: string[]) => Promise<Map<string, string | null>>;
  /** Atomically bump attempts if the row is still pending at `attempts`; false if another run took it. */
  claim: (row: OutboxRow) => Promise<boolean>;
  finish: (
    id: string,
    patch: {
      status: "sent" | "failed" | "skipped" | "pending";
      provider: string;
      provider_ref?: string | null;
      error?: string | null;
    },
  ) => Promise<void>;
};

export async function dispatchSmsOutbox(
  config: SmsConfig,
  store: SmsStore,
  send: (to: string, body: string) => Promise<SmsResult> = (to, body) => sendSms(config, to, body),
) {
  await store.expireStale();
  if (config.provider === "off") return { disabled: true, sent: 0, failed: 0, skipped: 0 };

  const rows = await store.loadPending(SMS_BATCH);
  const phones = rows.length
    ? await store.loadPhones([...new Set(rows.map((r) => r.user_id))])
    : new Map();
  let sent = 0,
    failed = 0,
    skipped = 0;

  for (const row of rows) {
    if (!(await store.claim(row))) continue;
    const to = toProviderNumber(phones.get(row.user_id));
    if (!to) {
      skipped++;
      await store.finish(row.id, {
        status: "skipped",
        provider: config.provider,
        error: "no valid phone",
      });
      continue;
    }
    const result = await send(to, row.body);
    if (result.ok) {
      if (config.provider === "log") skipped++;
      else sent++;
      await store.finish(row.id, {
        status: config.provider === "log" ? "skipped" : "sent",
        provider: config.provider,
        provider_ref: result.providerRef,
        error: config.provider === "log" ? "dry run" : null,
      });
    } else {
      const giveUp = !result.retry || row.attempts + 1 >= SMS_MAX_ATTEMPTS;
      if (giveUp) failed++;
      await store.finish(row.id, {
        status: giveUp ? "failed" : "pending",
        provider: config.provider,
        error: result.error,
      });
    }
  }
  return { disabled: false, sent, failed, skipped };
}
