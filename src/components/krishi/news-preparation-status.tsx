import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

export function NewsPreparationStatus() {
  const qc = useQueryClient();
  const { data: state, error } = useQuery({
    queryKey: ["admin", "news-preparation"],
    queryFn: async () => {
      const result = await supabase.from("krishok_barta_job_state")
        .select("paused,pause_reason,last_error,updated_at,lease_until").eq("id", true).maybeSingle();
      if (result.error) throw result.error;
      return result.data;
    },
  });
  const resume = useMutation({
    mutationFn: async () => {
      const result = await supabase.rpc("resume_krishok_barta_preparation");
      if (result.error) throw result.error;
    },
    onSuccess: () => {
      toast.success("পরবর্তী সংবাদ প্রস্তুতি চালু হয়েছে");
      void qc.invalidateQueries({ queryKey: ["admin", "news-preparation"] });
    },
    onError: () => toast.error("সংবাদ প্রস্তুতি চালু করা যায়নি"),
  });
  if (error) return <p className="text-sm text-destructive">সংবাদ প্রস্তুতির অবস্থা দেখা যায়নি</p>;
  if (!state) return null;
  return (
    <section className="border-y border-border py-3 space-y-2">
      <h2 className="text-sm font-semibold text-foreground">কৃষক বার্তা — {state.paused ? "প্রস্তুতি বন্ধ" : state.lease_until ? "প্রস্তুতি চলছে" : "সময়সূচি অনুযায়ী প্রস্তুতি"}</h2>
      {state.pause_reason && <p className="text-sm text-destructive">{state.pause_reason}</p>}
      {state.paused && (
        <Button variant="outline" onClick={() => resume.mutate()} disabled={resume.isPending}>
          <RefreshCw /> পুনরায় চালু
        </Button>
      )}
    </section>
  );
}