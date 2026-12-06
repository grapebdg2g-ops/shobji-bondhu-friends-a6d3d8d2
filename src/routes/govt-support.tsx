import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, ChevronDown, ChevronUp, ExternalLink, Landmark, Phone } from "lucide-react";
import {
  GOVT_SUPPORT_CHECKED,
  SUPPORT_CATEGORIES,
  SUPPORT_PROGRAMS,
  type SupportProgram,
} from "@/data/govt-support";
import { formatBnDate } from "@/lib/bn-date";

export const Route = createFileRoute("/govt-support")({
  head: () => ({
    meta: [
      { title: "সরকারি সহায়তা ও ভর্তুকি — কৃষক বন্ধু" },
      {
        name: "description",
        content: "কৃষক কার্ড, প্রণোদনা, সার ও যন্ত্রপাতি ভর্তুকি, কৃষি ঋণ ও শস্য বিমা কীভাবে পাবেন।",
      },
    ],
  }),
  component: GovtSupportPage,
});

type Cat = SupportProgram["category"] | "all";

function GovtSupportPage() {
  const [cat, setCat] = useState<Cat>("all");
  const [open, setOpen] = useState<string | null>(SUPPORT_PROGRAMS[0]?.id ?? null);
  const cats = ["all", ...new Set(SUPPORT_PROGRAMS.map((p) => p.category))] as Cat[];
  const list =
    cat === "all" ? SUPPORT_PROGRAMS : SUPPORT_PROGRAMS.filter((p) => p.category === cat);

  return (
    <main className="min-h-screen bg-[#F0FFF4] pb-24 md:max-w-[640px] md:mx-auto">
      <header
        className="px-5 pt-8 pb-5 rounded-b-3xl text-white"
        style={{ background: "var(--gradient-brand)" }}
      >
        <Link
          to="/dashboard"
          aria-label="ফিরে যান"
          className="h-11 w-11 rounded-full bg-white/15 inline-flex items-center justify-center mb-3"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-2xl font-bold inline-flex items-center gap-2">
          <Landmark className="h-6 w-6" /> সরকারি সহায়তা ও ভর্তুকি
        </h1>
        <p className="text-sm text-white/80 mt-1">
          কোন সুবিধা আছে, কারা পাবেন, কোথায় যেতে হবে। সংক্ষেপে এক জায়গায়।
        </p>
      </header>

      <div className="px-5 mt-4 flex gap-2 overflow-x-auto pb-1">
        {cats.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            aria-pressed={cat === c}
            className={`shrink-0 min-h-10 px-3.5 py-1.5 rounded-full text-[13px] font-bold ring-1 ${
              cat === c
                ? "bg-emerald-600 text-white ring-emerald-600"
                : "bg-white text-gray-700 ring-emerald-100"
            }`}
          >
            {c === "all" ? "সব" : SUPPORT_CATEGORIES[c]}
          </button>
        ))}
      </div>

      <section className="px-5 mt-3 space-y-3">
        {list.map((p) => {
          const isOpen = open === p.id;
          return (
            <article key={p.id} className="bg-white rounded-2xl shadow-sm ring-1 ring-emerald-100">
              <button
                onClick={() => setOpen(isOpen ? null : p.id)}
                aria-expanded={isOpen}
                className="w-full p-4 text-left flex items-start gap-3"
              >
                <div className="flex-1">
                  <span className="text-[11px] font-bold text-emerald-700">
                    {SUPPORT_CATEGORIES[p.category]}
                  </span>
                  <h2 className="font-bold text-gray-900">{p.title}</h2>
                  <p className="text-[13px] text-gray-600 mt-1">{p.summary}</p>
                </div>
                {isOpen ? (
                  <ChevronUp className="h-5 w-5 text-gray-400 shrink-0" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-gray-400 shrink-0" />
                )}
              </button>
              {isOpen && (
                <div className="px-4 pb-4 space-y-3 text-sm text-gray-800">
                  <div>
                    <p className="font-bold text-gray-900">কারা পাবেন</p>
                    <p>{p.who}</p>
                  </div>
                  <div>
                    <p className="font-bold text-gray-900">কীভাবে পাবেন</p>
                    <ol className="list-decimal pl-5 space-y-1">
                      {p.how.map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ol>
                  </div>
                  <p>
                    <span className="font-bold text-gray-900">কোথায় যাবেন: </span>
                    {p.where}
                  </p>
                  {p.category === "helpline" && (
                    <a
                      href="tel:16123"
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-4 py-2 text-white font-bold"
                    >
                      <Phone className="h-4 w-4" /> ১৬১২৩ এ কল করুন
                    </a>
                  )}
                  {p.source && (
                    <a
                      href={p.source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[12px] text-sky-700"
                    >
                      সূত্র: {p.source.label} <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </section>

      <section className="px-5 mt-4 space-y-2">
        <Link
          to="/ask-officer"
          className="block w-full text-center py-2.5 rounded-full bg-white text-emerald-700 text-sm font-bold ring-1 ring-emerald-200"
        >
          প্রশ্ন আছে? কৃষি কর্মকর্তাকে জিজ্ঞেস করুন
        </Link>
        <p className="text-[12px] text-gray-500 text-center">
          সুবিধার পরিমাণ ও সময় প্রতি মৌসুমে বদলায়। চূড়ান্ত তথ্যের জন্য উপজেলা কৃষি অফিসে যোগাযোগ করুন। তালিকা
          সর্বশেষ দেখা হয়েছে {formatBnDate(GOVT_SUPPORT_CHECKED)}।
        </p>
      </section>
    </main>
  );
}
