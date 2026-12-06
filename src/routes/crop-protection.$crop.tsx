import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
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
  const navigate = useNavigate();
  const guide = FARMING_STAGES[crop.name];
  return (
    <main className="min-h-screen bg-background md:max-w-[640px] md:mx-auto pb-24">
      <header
        className="px-5 pt-8 pb-6 rounded-b-3xl text-white"
        style={{ background: "var(--gradient-brand)" }}
      >
        <button
          data-guest-allow
          onClick={() => navigate({ to: "/crop-protection" })}
          className="h-11 w-11 rounded-full bg-white/15 flex items-center justify-center"
          aria-label="ফিরে যান"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="mt-3 flex items-center gap-3">
          <div className="text-5xl">
            <CropIcon crop={crop.id} />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{crop.name}</h1>
            <p className="text-sm text-white/90">পর্যায়ভিত্তিক রোগ-পোকা ও স্প্রে শিডিউল</p>
          </div>
        </div>
        <p className="mt-3 text-[13px] text-white/85">সূত্র: {prot.basis}</p>
      </header>

      <div className="px-4 mt-4 space-y-3">
        <TriggerLegend />
        {prot.notes?.map((n) => (
          <p key={n} className="rounded-xl bg-amber-50 text-amber-900 px-3 py-2 text-sm">
            ⚠️ {n}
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
          <h2 className="font-bold text-foreground mb-2">🦺 স্প্রের সময় নিরাপত্তা</h2>
          <ul className="list-disc pl-5 space-y-1 text-sm text-foreground/90">
            {GENERAL_SAFETY.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </section>
        <section className="rounded-2xl bg-card ring-1 ring-border p-4">
          <h2 className="font-bold text-foreground mb-2">📚 সূত্র নিয়ে যা জানা দরকার</h2>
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
