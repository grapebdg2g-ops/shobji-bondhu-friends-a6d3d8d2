import { CropIcon } from "@/components/krishi/crop-icon";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Search, TrendingUp, BookOpenCheck, ChevronRight, Sprout } from "lucide-react";
import { getAllCrops, type Category, type RiskLevel } from "@/data/master-crop-data";
import { toBn } from "@/lib/bn";
import { CropAdvisoryWidget } from "@/components/krishi/crop-advisory-widget";
import { useUser } from "@/contexts/user-context";
import { BackButton } from "@/components/krishi/back-button";

export const Route = createFileRoute("/vegetable-guide/")({
  component: VegetableGuidePage,
  head: () => ({
    meta: [
      { title: "সবজি চাষের গাইড — কৃষক বন্ধু" },
      { property: "og:title", content: "সবজি চাষের গাইড — কৃষক বন্ধু" },
      {
        property: "og:description",
        content: "৩১টি ফসলের পূর্ণাঙ্গ চাষ পদ্ধতি, লাভ, ঝুঁকি ও জাত-পরিচিতি।",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "description", content: "৩১টি ফসলের পূর্ণাঙ্গ চাষ পদ্ধতি, লাভ, ঝুঁকি ও জাত-পরিচিতি।" },
    ],
  }),
});

type Filter = "all" | "now" | Category;
const FILTERS: { id: Filter; label: string }[] = [
  { id: "now", label: "এখন বোনার সময়" },
  { id: "all", label: "সবগুলো" },
  { id: "সবজি", label: "সবজি" },
  { id: "ধান্য", label: "ধান্য" },
  { id: "মসলা", label: "মসলা" },
  { id: "তেল", label: "তেল" },
  { id: "কন্দাল", label: "কন্দাল" },
];

const RISK_STYLE: Record<RiskLevel, { bg: string; text: string; icon: string }> = {
  কম: { bg: "bg-emerald-50", text: "text-emerald-700", icon: "bg-emerald-500" },
  মাঝারি: { bg: "bg-amber-50", text: "text-amber-700", icon: "bg-amber-500" },
  বেশি: { bg: "bg-red-50", text: "text-red-700", icon: "bg-red-500" },
};

function fmtTk(n: number) {
  // Convert to thousands (হাজার) for compactness
  const k = Math.round(n / 1000);
  return `৳${toBn(k)} হাজার`;
}

function seasonText(seasons: string[], plantingMonths: number[]) {
  const monthsBn = [
    "জানু",
    "ফেব্রু",
    "মার্চ",
    "এপ্রি",
    "মে",
    "জুন",
    "জুলা",
    "আগ",
    "সেপ্ট",
    "অক্টো",
    "নভে",
    "ডিসে",
  ];
  if (plantingMonths.length === 0) return seasons.join(", ");
  const first = monthsBn[plantingMonths[0] - 1];
  const last = monthsBn[plantingMonths[plantingMonths.length - 1] - 1];
  return `${seasons.join("/")} (${first}${first !== last ? `-${last}` : ""})`;
}

function VegetableGuidePage() {
  const { user } = useUser();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("সবজি");
  // The month comes from the phone's clock after mount so server and client render the same HTML.
  const [month, setMonth] = useState<number | null>(null);
  useEffect(() => setMonth(new Date().getMonth() + 1), []);

  const plantNow = (months: number[]) => month !== null && months.includes(month);

  const filtered = useMemo(() => {
    const s = q.trim();
    return getAllCrops().filter((c) => {
      const matchQ = !s || c.name.includes(s) || c.nameEn.toLowerCase().includes(s.toLowerCase());
      const matchF =
        filter === "all" ||
        (filter === "now" ? month !== null && c.plantingMonths.includes(month) : c.category === filter);
      return matchQ && matchF;
    });
  }, [q, filter, month]);

  return (
    <main className="min-h-screen bg-background pb-28">
      <header
        className="rounded-b-3xl px-4 pb-5 pt-6 text-white sm:px-6"
        style={{ background: "var(--gradient-brand)" }}
      >
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <BackButton to={user ? "/dashboard" : "/"} />
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold leading-tight">সবজি চাষের গাইড</h1>
            <p className="text-xs text-white/80">
              {toBn(getAllCrops().length)}টি ফসলের চাষ পদ্ধতি, লাভ ও ঝুঁকি
            </p>
          </div>
        </div>
        <div className="mx-auto mt-4 max-w-3xl" data-guest-allow>
          <div className="flex h-12 items-center gap-2 rounded-2xl bg-white px-4 shadow-lg shadow-black/10">
            <Search className="h-5 w-5 shrink-0 text-gray-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ফসল খুঁজুন..."
              aria-label="ফসল খুঁজুন"
              className="min-w-0 flex-1 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-500"
            />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl">
        <CropAdvisoryWidget />

        <div className="mt-4 px-4 sm:px-6">
          <Link
            to="/crop-guide"
            className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-white p-4 transition active:scale-[0.99]"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <BookOpenCheck className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-gray-900">ফসল পরামর্শ</span>
              <span className="mt-0.5 block text-xs text-gray-500">
                রোপণ থেকে বিক্রি পর্যন্ত সম্পূর্ণ গাইড
              </span>
            </span>
            <span className="flex items-center text-sm font-semibold text-emerald-600">
              দেখুন <ChevronRight className="h-4 w-4" />
            </span>
          </Link>
        </div>

        <div className="mt-4 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar sm:px-6" data-guest-allow>
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
                filter === f.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-gray-200 bg-white text-gray-700"
              }`}
            >
              {f.id === "now" && <Sprout className="h-4 w-4" />}
              {f.label}
            </button>
          ))}
        </div>

        <section className="mt-4 grid grid-cols-1 gap-3 px-4 sm:px-6 md:grid-cols-2">
          {filtered.map((c) => {
            const risk = RISK_STYLE[c.riskLevel];
            const highProfit = c.roi >= 150;
            const now = plantNow(c.plantingMonths);
            return (
              <Link
                key={c.id}
                to="/vegetable-guide/$slug"
                params={{ slug: c.id }}
                className="flex min-w-0 items-center gap-3 rounded-2xl border border-border/70 bg-card p-3 shadow-[var(--shadow-card)] transition hover:border-primary/30 active:scale-[0.98]"
              >
                <span className="shrink-0 text-4xl">
                  <CropIcon crop={c.id} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <h3 className="truncate text-base font-bold text-gray-900">{c.name}</h3>
                    {now && (
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                        এখন বোনার সময়
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-gray-600">
                    {seasonText(c.seasons, c.plantingMonths)} · ফলন {toBn(c.yieldMin)}–{toBn(c.yieldMax)} মণ/বিঘা
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold">
                    <span className="flex items-center gap-1 text-emerald-700">
                      <TrendingUp className="h-3.5 w-3.5" />
                      লাভ {fmtTk(c.profitMin)}–{fmtTk(c.profitMax)}
                      {highProfit && (
                        <span className="ml-1 rounded-full bg-amber-100 px-1.5 py-0.5 text-amber-800">
                          বেশি লাভ
                        </span>
                      )}
                    </span>
                    <span className={`flex items-center gap-1 ${risk.text}`}>
                      <span className={`h-2 w-2 rounded-full ${risk.icon}`} /> ঝুঁকি {c.riskLevel}
                    </span>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-gray-400" />
              </Link>
            );
          })}
          {filtered.length === 0 && (
            <div className="py-12 text-center text-sm text-gray-500 md:col-span-2">
              {filter === "now" ? "এই মাসে বোনার মতো কোনো ফসল পাওয়া যায়নি" : "কোন ফসল পাওয়া যায়নি"}
            </div>
          )}
        </section>

      </div>
    </main>
  );
}
