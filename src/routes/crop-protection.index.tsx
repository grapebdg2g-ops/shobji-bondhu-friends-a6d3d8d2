import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Search } from "lucide-react";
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
  const [q, setQ] = useState("");
  const all = getAllCrops().filter((c) => STAGE_PROTECTION[c.name]);
  const term = q.trim();
  const crops = term
    ? all.filter((c) => c.name.includes(term) || c.nameEn.toLowerCase().includes(term.toLowerCase()))
    : all;
  return (
    <main className="min-h-screen bg-background pb-28">
      <header
        className="rounded-b-3xl px-4 pb-5 pt-6 text-white sm:px-6"
        style={{ background: "var(--gradient-brand)" }}
      >
        <div className="mx-auto max-w-3xl">
          <div className="flex items-center gap-3">
            <BackButton to="/dashboard" />
            <div className="min-w-0 flex-1">
              <h1 className="text-xl font-bold leading-tight">রোগ-পোকা ও স্প্রে শিডিউল</h1>
              <p className="text-xs text-white/80">
                {toBn(all.length)}টি ফসল, প্রতিটি পর্যায়ে কী দেখবেন — সরকারি সূত্রসহ
              </p>
            </div>
          </div>
          <label className="mt-4 flex h-12 items-center gap-2 rounded-2xl bg-white px-4 shadow-lg shadow-black/10" data-guest-allow>
            <Search className="h-5 w-5 shrink-0 text-gray-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ফসল খুঁজুন..."
              aria-label="ফসল খুঁজুন"
              className="min-w-0 flex-1 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-500"
            />
          </label>
        </div>
      </header>
      <ul className="mx-auto mt-4 grid max-w-3xl grid-cols-1 gap-2 px-4 sm:px-6 md:grid-cols-2">
        {crops.map((c) => (
          <li key={c.id} className="min-w-0">
            <Link
              to="/crop-protection/$crop"
              params={{ crop: c.id }}
              className="flex min-h-14 items-center gap-3 rounded-2xl bg-card p-3 shadow-[var(--shadow-card)] ring-1 ring-border/70 transition hover:ring-primary/30"
            >
              <span className="text-3xl">
                <CropIcon crop={c.id} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-foreground">{c.name}</span>
                <span className="block text-sm text-muted-foreground">
                  {toBn(STAGE_PROTECTION[c.name].stages.length)}টি পর্যায় ·{" "}
                  {toBn(new Set(STAGE_PROTECTION[c.name].stages.flatMap((s) => s.watch)).size)}টি
                  রোগ-পোকা
                </span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        ))}
        {crops.length === 0 && (
          <li className="py-10 text-center text-sm text-muted-foreground md:col-span-2">
            এই নামে কোনো ফসল পাওয়া যায়নি
          </li>
        )}
      </ul>
    </main>
  );
}
