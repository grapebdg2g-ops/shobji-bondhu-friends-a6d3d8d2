import { PageHeader } from "@/components/krishi/page-header";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DiseaseHistoryView } from "@/components/krishi/disease-history-view";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/profile/disease-history")({
  component: DiseaseHistoryPage,
  head: () => ({
    meta: [
      { title: "রোগ শনাক্তের ইতিহাস — কৃষক বন্ধু" },
      { name: "description", content: "আপনার পূর্ববর্তী রোগ বিশ্লেষণের ইতিহাস দেখুন।" },
    ],
  }),
});

function DiseaseHistoryPage() {
  const navigate = useNavigate();
  const [uid, setUid] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      const id = data.session?.user.id;
      if (!id) {
        navigate({ to: "/login" });
        return;
      }
      setUid(id);
    })();
  }, [navigate]);

  return (
    <main className="min-h-screen bg-background pb-28">
      <PageHeader
        title="রোগ শনাক্তের ইতিহাস"
        subtitle="পূর্ববর্তী বিশ্লেষণ দেখুন"
        backTo="/profile"
      />

      <div className="mx-auto max-w-3xl px-4 pt-4 sm:px-6">
        {uid ? (
          <DiseaseHistoryView userId={uid} />
        ) : (
          <Skeleton className="h-40 w-full rounded-2xl" />
        )}
      </div>
    </main>
  );
}
