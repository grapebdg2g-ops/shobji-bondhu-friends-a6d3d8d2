import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/contexts/user-context";
import { FARMING_STAGES } from "@/data/farming-guide";
import { getStageProtection, stageProtectionFor, threatById } from "@/data/stage-protection";
import { stageAtDay } from "@/lib/crop-stage";
import { daysSince } from "@/lib/bn-date";
import { recommendationsFromText } from "@/lib/store-tags";
import { StoreSuggestions } from "./store-suggestions";

type Plan = { id: string; crop_type: string; planting_date: string };

/**
 * Dashboard "এখন যা লাগবে": for the farmer's active plans, the sprays of the
 * main threats in the current stage and the fertilizer tasks of that stage,
 * matched to store products. Renders nothing without plans or matches.
 */
export default function StoreNowCard() {
  const { user } = useUser();
  const { data } = useQuery({
    queryKey: ["store", "now", user?.id],
    enabled: !!user,
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const { data } = await supabase
        .from("user_crop_plans" as never)
        .select("id, crop_type, planting_date")
        .eq("user_id", user!.id)
        .eq("is_active", true)
        .limit(3);
      const plans = (data as Plan[] | null) ?? [];
      const lines: string[] = [];
      const crops: string[] = [];
      for (const p of plans) {
        const guide = FARMING_STAGES[p.crop_type];
        if (!guide) continue;
        const stage = stageAtDay(guide.stages, Math.max(0, daysSince(p.planting_date)));
        if (!stage) continue;
        crops.push(p.crop_type);
        for (const t of stage.tasks)
          if (t.type === "fertilizer") lines.push(`${t.title}। ${t.desc}`);
        const prot = getStageProtection(p.crop_type);
        const sp = prot ? stageProtectionFor(prot, stage.id) : undefined;
        for (const id of sp?.watch ?? []) {
          const threat = prot ? threatById(prot, id) : undefined;
          if (!threat || threat.secondary) continue;
          // One line per threat keeps "যেকোনো একটি" alternatives apart.
          for (const s of threat.sprays) lines.push(s.ingredient);
        }
      }
      return { recs: recommendationsFromText(lines).slice(0, 6), crops };
    },
  });
  if (!data?.recs.length) return null;
  return (
    <section className="px-5 mt-5">
      <h2 className="mb-2 text-lg font-bold text-foreground">
        এখন যা লাগবে: {data.crops.join(", ")}
      </h2>
      <StoreSuggestions recs={data.recs} surface="dashboard" />
    </section>
  );
}
