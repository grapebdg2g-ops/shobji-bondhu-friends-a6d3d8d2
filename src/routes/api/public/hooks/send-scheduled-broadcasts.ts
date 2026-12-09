import { createFileRoute } from "@tanstack/react-router";
import { isAuthorizedCronRequest, unauthorizedCronResponse } from "@/lib/cron-auth.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

type Broadcast = {
  id: string;
  admin_id: string;
  title: string;
  body: string;
  link: string | null;
  icon: string | null;
  target_type: string;
  target_value: string | null;
};

async function resolveRecipients(b: Broadcast): Promise<string[]> {
  if (b.target_type === "pro") {
    const { data: subs } = await supabaseAdmin
      .from("pro_subscriptions")
      .select("user_id")
      .eq("status", "active");
    return (subs ?? []).map((s) => s.user_id as string);
  }
  // Page through profiles: the API caps a single select at 1000 rows.
  const ids: string[] = [];
  for (let from = 0; ; from += 1000) {
    let q = supabaseAdmin.from("profiles").select("id");
    if (b.target_type === "district" && b.target_value) q = q.eq("district", b.target_value);
    else if (b.target_type === "upazila" && b.target_value) q = q.eq("upazila", b.target_value);
    else if (b.target_type === "crop" && b.target_value) q = q.contains("crops", [b.target_value]);
    const { data, error } = await q.order("id").range(from, from + 999);
    if (error) throw new Error(error.message);
    ids.push(...(data ?? []).map((u) => u.id as string));
    if (!data || data.length < 1000) break;
  }
  return ids;
}

export const Route = createFileRoute("/api/public/hooks/send-scheduled-broadcasts")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!isAuthorizedCronRequest(request)) return unauthorizedCronResponse();
        const nowIso = new Date().toISOString();
        const { data: due, error } = await supabaseAdmin
          .from("notification_broadcasts")
          .select("id, admin_id, title, body, link, icon, target_type, target_value")
          .is("sent_at", null)
          .not("scheduled_at", "is", null)
          .lte("scheduled_at", nowIso)
          .limit(50);
        if (error) {
          return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { "content-type": "application/json" },
          });
        }
        const results: Array<{ id: string; sent: number }> = [];
        for (const b of (due ?? []) as Broadcast[]) {
          try {
            const ids = await resolveRecipients(b);
            const rows = ids.map((uid) => ({
              user_id: uid,
              type: "broadcast",
              title: b.title,
              body: b.body,
              ref_type: "broadcast",
              ref_id: b.id,
            }));
            let delivered = 0;
            for (let i = 0; i < rows.length; i += 500) {
              const slice = rows.slice(i, i + 500);
              if (!slice.length) continue;
              // Don't throw here: the broadcast is still marked sent below, so a retry on the
              // next run can't send the slices that already went out a second time.
              const { error: insErr } = await supabaseAdmin.from("notifications").insert(slice);
              if (insErr) console.error("broadcast slice failed", b.id, i, insErr.message);
              else delivered += slice.length;
            }
            await supabaseAdmin
              .from("notification_broadcasts")
              .update({
                sent_at: new Date().toISOString(),
                sent_count: delivered,
              })
              .eq("id", b.id);
            await supabaseAdmin.from("admin_actions").insert({
              admin_id: b.admin_id,
              action_type: "scheduled_broadcast_sent",
              target_id: b.id,
              details: { count: delivered, recipients: ids.length } as never,
            });
            results.push({ id: b.id, sent: delivered });
          } catch (e) {
            console.error("broadcast failed", b.id, e);
          }
        }
        return new Response(JSON.stringify({ processed: results.length, results }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      },
    },
  },
});
