import { PageHeader } from "@/components/krishi/page-header";
import { CropIcon } from "@/components/krishi/crop-icon";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";
import { getCropsForMonth } from "@/data/master-crop-data";
import { toBn } from "@/lib/bn";

export const Route = createFileRoute("/ai-bondhu/calendar")({
  component: CalendarPage,
  head: () => ({
    meta: [
      { title: "চাষের ক্যালেন্ডার — কৃষক বন্ধু" },
      { property: "og:title", content: "চাষের ক্যালেন্ডার — কৃষক বন্ধু" },
      { property: "og:description", content: "ফসলের পরিচর্যা ও কৃষি পরিকল্পনা — কৃষক বন্ধু।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "description", content: "ফসলের পরিচর্যা ও কৃষি পরিকল্পনা — কৃষক বন্ধু।" },
    ],
  }),
});

const MONTHS = [
  "জানুয়ারি",
  "ফেব্রুয়ারি",
  "মার্চ",
  "এপ্রিল",
  "মে",
  "জুন",
  "জুলাই",
  "আগস্ট",
  "সেপ্টেম্বর",
  "অক্টোবর",
  "নভেম্বর",
  "ডিসেম্বর",
];

function CalendarPage() {
  const navigate = useNavigate();
  const [month, setMonth] = useState(new Date().getMonth());
  // master uses 1-indexed months
  const crops = useMemo(() => getCropsForMonth(month + 1), [month]);

  return (
    <main className="min-h-screen bg-background pb-28">
      <PageHeader
        overlap
        title="চাষের ক্যালেন্ডার"
        subtitle="মাস অনুযায়ী বপনের উপযুক্ত ফসল"
        onBack={() => navigate({ to: "/ai-bondhu" })}
      />

      <div className="mx-auto max-w-3xl px-4 sm:px-6 -mt-4">
        <div className="bg-white rounded-2xl p-3 shadow-sm flex gap-2 overflow-x-auto no-scrollbar">
          {MONTHS.map((m, i) => (
            <button
              key={i}
              onClick={() => setMonth(i)}
              className={`shrink-0 px-4 py-2 rounded-full text-sm font-semibold transition ${month === i ? "bg-[#2D6A4F] text-white" : "bg-gray-100 text-gray-700"}`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <section className="mx-auto max-w-3xl px-4 sm:px-6 mt-5 space-y-3">
        <h2 className="font-bold text-gray-900 px-1">{MONTHS[month]} মাসে যা লাগাবেন</h2>
        {crops.length === 0 ? (
          <p className="text-sm text-gray-500 px-1">এই মাসে কোনো সুপারিশ নেই।</p>
        ) : (
          crops.map((c) => (
            <Link
              key={c.id}
              to="/crop-guide/new/$crop"
              params={{ crop: c.name }}
              className="bg-white rounded-2xl p-4 border border-gray-100 flex items-center gap-3 active:scale-[0.99] transition"
            >
              <CropIcon crop={c.id} className="h-12 w-12 rounded-xl text-[2.4rem]" />
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-gray-900">{c.name}</h3>
                <p className="text-xs text-gray-500 mt-0.5 truncate">
                  {c.seasons.join("/")} • {toBn(c.totalDays)} দিন • ফলন {toBn(c.yieldMin)}-
                  {toBn(c.yieldMax)} মণ/বিঘা
                </p>
              </div>
              <ChevronRight className="h-5 w-5 text-gray-400" />
            </Link>
          ))
        )}
      </section>
    </main>
  );
}
