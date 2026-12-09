import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { BookOpen, HardHat, TriangleAlert } from "lucide-react";
import { BackButton } from "@/components/krishi/back-button";
import { CropIcon } from "@/components/krishi/crop-icon";
import { getCrop, type CropData } from "@/data/master-crop-data";
import { FARMING_STAGES } from "@/data/farming-guide";
import {
  GENERAL_SAFETY,
  SOURCE_DECISIONS,
  getStageProtection,
  type CropProtection,
} from "@/data/stage-protection";
import { StageCard, TriggerLegend } from "@/components/krishi/stage-protection-guide";

export const Route = createFileRoute("/crop-protection/$crop")({
  component: CropProtectionPage,
  loader: ({ params }) => {
    const crop = getCrop(params.crop);
    const prot = crop ? getStageProtection(crop.name) : null;
    if (!crop || !prot) throw notFound();
    return { crop, prot };
  },
  head: ({ loaderData }) => {
    const title = `${loaderData?.crop.name ?? "ফসল"}: পর্যায়ভিত্তিক রোগ-পোকা ও স্প্রে শিডিউল — কৃষক বন্ধু`;
    const desc = `${loaderData?.crop.name ?? ""} চাষের প্রতিটি পর্যায়ে কোন রোগ-পোকা আসে, চেনার উপায় ও ব্রি/বারি/DAE সূত্রসহ স্প্রে মাত্রা।`;
    return {
      meta: [
        { title },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { name: "description", content: desc },
      ],
    };
  },
  notFoundComponent: () => (
    <div className="min-h-screen flex items-center justify-center p-6 text-center">
      <div>
        <p className="text-foreground mb-3">এই ফসলের পর্যায়ভিত্তিক গাইড এখনও তৈরি হয়নি</p>
        <Link to="/crop-protection" className="text-primary font-semibold">
          ← সব ফসলের তালিকা
        </Link>
      </div>
    </div>
  ),
});

function CropProtectionPage() {
  const { crop, prot } = Route.useLoaderData() as { crop: CropData; prot: CropProtection };
  const guide = FARMING_STAGES[crop.name];
  return (
    <main className="min-h-screen bg-background pb-28">
      <header
        className="rounded-b-3xl px-4 pb-5 pt-6 text-white sm:px-6"
        style={{ background: "var(--gradient-brand)" }}
      >
        <div className="mx-auto max-w-3xl">
          <div className="flex items-center gap-3">
            <BackButton to="/crop-protection" />
            <span className="text-4xl">
              <CropIcon crop={crop.id} />
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="text-xl font-bold leading-tight">{crop.name}</h1>
              <p className="text-xs text-white/80">পর্যায়ভিত্তিক রোগ-পোকা ও স্প্রে শিডিউল</p>
            </div>
          </div>
          <p className="mt-3 text-xs text-white/80">সূত্র: {prot.basis}</p>
        </div>
      </header>

      <div className="mx-auto mt-4 max-w-3xl space-y-3 px-4 sm:px-6">
        <TriggerLegend />
        {prot.notes?.map((n) => (
          <p key={n} className="flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" /> {n}
          </p>
        ))}
        {guide.stages.map((stage, i) => {
          const sp = prot.stages.find((s) => s.stageId === stage.id);
          if (!sp) return null;
          return (
            <StageCard key={stage.id} crop={prot} stage={stage} guide={sp} defaultOpen={i === 0} />
          );
        })}

        <section className="rounded-2xl bg-card ring-1 ring-border p-4">
          <h2 className="mb-2 flex items-center gap-2 font-bold text-foreground">
            <HardHat className="h-5 w-5 text-primary" /> স্প্রের সময় নিরাপত্তা
          </h2>
          <ul className="list-disc pl-5 space-y-1 text-sm text-foreground/90">
            {GENERAL_SAFETY.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </section>
        <section className="rounded-2xl bg-card ring-1 ring-border p-4">
          <h2 className="mb-2 flex items-center gap-2 font-bold text-foreground">
            <BookOpen className="h-5 w-5 text-primary" /> সূত্র নিয়ে যা জানা দরকার
          </h2>
          <ul className="list-disc pl-5 space-y-1 text-[13px] text-foreground/80">
            {SOURCE_DECISIONS.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          <p className="mt-2 text-[13px] text-muted-foreground">
            সন্দেহ হলে উপজেলা কৃষি অফিস বা কৃষি কল সেন্টার ১৬১২৩-এ যোগাযোগ করুন।
          </p>
        </section>
      </div>
    </main>
  );
}
