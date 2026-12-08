import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { CropIcon } from "@/components/krishi/crop-icon";
import { getAllCrops } from "@/data/master-crop-data";
import { STAGE_PROTECTION } from "@/data/stage-protection";
import { toBn } from "@/lib/bn";
import { BackButton } from "@/components/krishi/back-button";

export const Route = createFileRoute("/crop-protection/")({
  component: CropProtectionIndex,
  head: () => ({
    meta: [
      { title: "পর্যায়ভিত্তিক রোগ-পোকা ও স্প্রে শিডিউল — কৃষক বন্ধু" },
      {
        name: "description",
        content: "প্রতিটি ফসলের পর্যায় অনুযায়ী রোগ-পোকা চেনা ও ব্রি/বারি/DAE সূত্রসহ স্প্রে মাত্রা।",
      },
    ],
  }),
});

function CropProtectionIndex() {
  const crops = getAllCrops().filter((c) => STAGE_PROTECTION[c.name]);
  return (
    <main className="min-h-screen bg-background md:max-w-[640px] md:mx-auto pb-24">
      <header
        className="px-5 pt-8 pb-6 rounded-b-3xl text-white"
        style={{ background: "var(--gradient-brand)" }}
      >
        <BackButton to="/dashboard" className="mb-4" />
        <h1 className="text-2xl font-bold">রোগ-পোকা ও স্প্রে শিডিউল</h1>
        <p className="text-sm text-white/90 mt-1">
          ফসলের প্রতিটি পর্যায়ে কী দেখবেন, কখন কোন ওষুধ — সরকারি সূত্রসহ। এখন {toBn(crops.length)}টি ফসল,
          আরও আসছে।
        </p>
      </header>
      <ul className="px-4 mt-4 space-y-2">
        {crops.map((c) => (
          <li key={c.id}>
            <Link
              to="/crop-protection/$crop"
              params={{ crop: c.id }}
              className="flex items-center gap-3 rounded-2xl bg-card ring-1 ring-border p-3 min-h-14"
            >
              <span className="text-3xl">
                <CropIcon crop={c.id} />
              </span>
              <span className="flex-1">
                <span className="block font-semibold text-foreground">{c.name}</span>
                <span className="block text-[13px] text-muted-foreground">
                  {toBn(STAGE_PROTECTION[c.name].stages.length)}টি পর্যায় ·{" "}
                  {toBn(new Set(STAGE_PROTECTION[c.name].stages.flatMap((s) => s.watch)).size)}টি
                  রোগ-পোকা
                </span>
              </span>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
