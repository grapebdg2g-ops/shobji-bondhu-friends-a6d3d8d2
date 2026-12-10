import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { gatewayHost, gatewayUrl, initForm, readGatewayConfig } from "@/lib/sslcommerz";

/** Whether the server has gateway credentials. Never returns the credentials. */
export const getOnlinePayAvailable = createServerFn({ method: "GET" }).handler(async () => {
  return { configured: readGatewayConfig(process.env) !== null };
});

/** Start (or retry) an online payment for the caller's own awaiting order. */
export const startOnlinePayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ orderId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const cfg = readGatewayConfig(process.env);
    if (!cfg) return { ok: false as const, error: "off" };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as unknown as {
      rpc: (
        fn: string,
        args: Record<string, unknown>,
      ) => Promise<{ data: unknown; error: { message: string } | null }>;
    };

    const begun = await admin.rpc("store_gateway_begin", {
      p_order: data.orderId,
      p_user: context.userId,
    });
    if (begun.error) return { ok: false as const, error: begun.error.message };
    const o = begun.data as {
      tran_id: string;
      order_no: number;
      total: number;
      customer_name: string;
      phone: string;
      district: string;
      address: string;
    };
    const tranId = o.tran_id;

    const origin = new URL(getRequest().url).origin;
    const form = initForm(
      cfg,
      {
        orderNo: o.order_no,
        total: o.total,
        customerName: o.customer_name,
        phone: o.phone,
        district: o.district,
        address: o.address,
      },
      tranId,
      origin,
    );
    try {
      const res = await fetch(`${gatewayHost(cfg)}/gwprocess/v4/api.php`, {
        method: "POST",
        body: new URLSearchParams(form),
        signal: AbortSignal.timeout(20_000),
      });
      const url = gatewayUrl(await res.json());
      if (!url) return { ok: false as const, error: "gateway" };
      return { ok: true as const, url };
    } catch {
      return { ok: false as const, error: "gateway" };
    }
  });
