import { createFileRoute } from "@tanstack/react-router";
import { checkValidation, readGatewayConfig, validationUrl } from "@/lib/sslcommerz";

// SSLCommerz posts here: the farmer's browser returns to success/fail/cancel,
// and the gateway's server calls ipn. A payment counts only after we validate
// its val_id with SSLCommerz ourselves; the posted fields alone are never trusted.
export const Route = createFileRoute("/api/public/store-pay/$kind")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const kind = params.kind;
        const back = (q: string) =>
          new Response(null, {
            status: 303,
            headers: { Location: `/store/orders?pay=${q}` },
          });
        if (!["success", "fail", "cancel", "ipn"].includes(kind))
          return new Response("not found", { status: 404 });
        if (kind === "fail") return back("fail");
        if (kind === "cancel") return back("cancel");

        const cfg = readGatewayConfig(process.env);
        if (!cfg) return kind === "ipn" ? new Response("off", { status: 503 }) : back("fail");

        let valId = "";
        let tranId = "";
        try {
          const form = await request.formData();
          valId = String(form.get("val_id") ?? "");
          tranId = String(form.get("tran_id") ?? "");
        } catch {
          /* fall through */
        }
        if (!valId || !/^KB\d+-[0-9A-Z]{6}$/.test(tranId))
          return kind === "ipn" ? new Response("bad request", { status: 400 }) : back("fail");

        let ok = false;
        try {
          const res = await fetch(validationUrl(cfg, valId), {
            signal: AbortSignal.timeout(20_000),
          });
          const v = checkValidation(await res.json(), tranId);
          if (v) {
            const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
            const { error } = await (
              supabaseAdmin as unknown as {
                rpc: (f: string, a: Record<string, unknown>) => Promise<{ error: unknown }>;
              }
            ).rpc("store_gateway_paid", {
              p_tran_id: v.tranId,
              p_val_id: v.valId,
              p_amount: v.amount,
              p_card: v.card,
            });
            ok = !error;
          }
        } catch {
          ok = false;
        }
        if (kind === "ipn")
          return new Response(ok ? "ok" : "not verified", { status: ok ? 200 : 400 });
        return back(ok ? "ok" : "fail");
      },
    },
  },
});
