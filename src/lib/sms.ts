// SMS provider switch. Pure (no env access) so it can be unit tested; the
// server reads process.env and passes it in.
//
// SMS_PROVIDER values:
//   off (default)  nothing is sent, queued rows wait and later expire
//   log            dry run: rows are marked skipped, message logged (no cost)
//   smsnetbd       Alpha SMS / sms.net.bd  (needs SMS_API_KEY, optional SMS_SENDER_ID)
//
// Any other value is treated as off, so a typo never sends paid SMS.

import { normalizeBdPhone } from "./bd-phone";

export type SmsProvider = "off" | "log" | "smsnetbd";

export type SmsConfig = {
  provider: SmsProvider;
  apiKey: string;
  senderId: string;
};

export type SmsResult =
  { ok: true; providerRef: string | null } | { ok: false; retry: boolean; error: string };

export function readSmsConfig(env: Record<string, string | undefined>): SmsConfig {
  const raw = (env.SMS_PROVIDER ?? "off").trim().toLowerCase();
  const apiKey = (env.SMS_API_KEY ?? "").trim();
  const senderId = (env.SMS_SENDER_ID ?? "").trim();
  let provider: SmsProvider = raw === "log" || raw === "smsnetbd" ? raw : "off";
  // A real provider without a key is off, never a half-configured sender.
  if (provider === "smsnetbd" && !apiKey) provider = "off";
  return { provider, apiKey, senderId };
}

/** True when SMS can actually reach farmers' phones (not off, not dry run). */
export function smsDeliversToPhones(config: SmsConfig): boolean {
  return config.provider === "smsnetbd";
}

/** sms.net.bd wants 8801XXXXXXXXX without the plus sign. */
export function toProviderNumber(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const normalized = normalizeBdPhone(phone);
  return normalized ? normalized.slice(1) : null;
}

type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

// Error codes from https://sms.net.bd/api. Account / balance / sender problems
// will keep failing, so they are not retried row by row.
const SMSNETBD_PERMANENT = new Set([400, 403, 404, 405, 410, 411, 413, 414, 415, 416, 417, 420]);

export async function sendSms(
  config: SmsConfig,
  to: string,
  body: string,
  fetchImpl: FetchLike = fetch,
): Promise<SmsResult> {
  if (config.provider === "off") return { ok: false, retry: true, error: "SMS disabled" };
  if (config.provider === "log") {
    console.log(`[sms:dry-run] to=${to.slice(0, 6)}… body=${body}`);
    return { ok: true, providerRef: "dry-run" };
  }

  const form = new URLSearchParams({ api_key: config.apiKey, msg: body, to });
  if (config.senderId) form.set("sender_id", config.senderId);
  let res: Response;
  try {
    res = await fetchImpl("https://api.sms.net.bd/sendsms", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: form.toString(),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return { ok: false, retry: true, error: "network" };
  }
  let json: { error?: number; msg?: string; data?: { request_id?: number | string } } = {};
  try {
    json = await res.json();
  } catch {
    return { ok: false, retry: true, error: `http ${res.status}` };
  }
  if (json.error === 0) {
    const ref = json.data?.request_id;
    return { ok: true, providerRef: ref == null ? null : String(ref) };
  }
  const code = Number(json.error);
  return {
    ok: false,
    retry: !SMSNETBD_PERMANENT.has(code),
    error: `smsnetbd ${code}: ${String(json.msg ?? "").slice(0, 120)}`,
  };
}
