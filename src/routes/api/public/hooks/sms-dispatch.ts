import { createFileRoute } from "@tanstack/react-router";
import { isAuthorizedCronRequest, unauthorizedCronResponse } from "@/lib/cron-auth.server";
import { readSmsConfig } from "@/lib/sms";
import { dispatchSmsOutbox, SMS_MAX_ATTEMPTS, type OutboxRow } from "@/lib/sms-dispatch";

// Woken by the sms_outbox insert trigger (public.invoke_cron_hook('sms-dispatch')).
// Sends nothing unless SMS_PROVIDER is set on the server; see src/lib/sms.ts.
export const Route = createFileRoute("/api/public/hooks/sms-dispatch")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!isAuthorizedCronRequest(request)) return unauthorizedCronResponse();
        const config = readSmsConfig(process.env);
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        try {
          const result = await dispatchSmsOutbox(config, {
            expireStale: async () => {
              const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
              await supabaseAdmin
                .from("sms_outbox")
                .update({ status: "skipped", error: "expired" })
                .eq("status", "pending")
                .lt("created_at", dayAgo);
            },
            loadPending: async (limit) => {
              const { data, error } = await supabaseAdmin
                .from("sms_outbox")
                .select("id, user_id, body, attempts")
                .eq("status", "pending")
                .lt("attempts", SMS_MAX_ATTEMPTS)
                .order("created_at", { ascending: true })
                .limit(limit);
              if (error) throw new Error("Outbox lookup failed");
              return (data ?? []) as OutboxRow[];
            },
            loadPhones: async (userIds) => {
              const { data, error } = await supabaseAdmin
                .from("profiles")
                .select("id, phone")
                .in("id", userIds);
              if (error) throw new Error("Phone lookup failed");
              return new Map((data ?? []).map((p) => [p.id, p.phone]));
            },
            claim: async (row) => {
              const { data, error } = await supabaseAdmin
                .from("sms_outbox")
                .update({ attempts: row.attempts + 1 })
                .eq("id", row.id)
                .eq("status", "pending")
                .eq("attempts", row.attempts)
                .select("id");
              return !error && (data?.length ?? 0) === 1;
            },
            finish: async (id, patch) => {
              await supabaseAdmin
                .from("sms_outbox")
                .update({
                  ...patch,
                  sent_at: patch.status === "sent" ? new Date().toISOString() : null,
                })
                .eq("id", id);
            },
          });
          return Response.json({ ok: true, provider: config.provider, ...result });
        } catch {
          return Response.json(
            { ok: false, error: "SMS dispatch failed; pending rows retained" },
            { status: 500 },
          );
        }
      },
    },
  },
});
