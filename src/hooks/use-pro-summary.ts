// Live Pro subscription numbers for the admin overview and analytics cards.
// Same rules as the admin Pro page: active = status active and not expired;
// revenue = succeeded, non-refund transactions in the current month.
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useProSummary() {
  return useQuery({
    queryKey: ["admin", "pro", "summary"],
    refetchInterval: 60_000,
    queryFn: async () => {
      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      const [active, txs] = await Promise.all([
        supabase
          .from("pro_subscriptions")
          .select("id", { count: "exact", head: true })
          .eq("status", "active")
          .or(`expires_at.is.null,expires_at.gt.${now.toISOString()}`),
        supabase
          .from("revenue_transactions")
          .select("amount, type")
          .eq("status", "succeeded")
          .gte("created_at", monthStart)
          .limit(5000),
      ]);
      const monthRevenue = (txs.data ?? [])
        .filter((t) => t.type !== "refund")
        .reduce((sum, t) => sum + Number(t.amount), 0);
      return { activePro: active.count ?? 0, monthRevenue };
    },
  });
}
