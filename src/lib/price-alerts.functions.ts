import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { readSmsConfig, smsDeliversToPhones } from "@/lib/sms";

/** Whether the SMS option should be offered. Reads only the provider switch, never the key. */
export const getPriceAlertSettings = createServerFn({ method: "GET" }).handler(async () => {
  const config = readSmsConfig(process.env);
  return { smsAvailable: smsDeliversToPhones(config) };
});

export const savePriceAlert = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z
      .object({
        product: z.string().trim().min(1).max(100),
        district: z.string().trim().min(1).max(100),
        mode: z.enum(["percent", "target"]),
        threshold: z.number().min(1).max(100).default(10),
        targetPrice: z.number().positive().max(1_000_000).nullable().default(null),
        unit: z.enum(["কেজি", "মণ", "পিস", "লিটার"]).default("কেজি"),
        direction: z.enum(["both", "up", "down"]).default("both"),
        sms: z.boolean().default(false),
      })
      .refine((d) => d.mode === "percent" || d.targetPrice != null, {
        message: "লক্ষ্য দাম লিখুন",
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const smsAvailable = smsDeliversToPhones(readSmsConfig(process.env));
    const { error } = await supabase.from("price_alerts").upsert(
      {
        user_id: userId,
        product_name: data.product,
        district: data.district,
        alert_threshold: data.threshold,
        target_price: data.mode === "target" ? data.targetPrice : null,
        unit: data.unit,
        direction: data.direction,
        sms_enabled: smsAvailable && data.sms,
        is_active: true,
        last_triggered: null,
      },
      { onConflict: "user_id,product_name,district" },
    );
    if (error) throw new Error(error.message);
    return { ok: true };
  });
