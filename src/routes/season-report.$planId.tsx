import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, FileDown, Lightbulb } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/contexts/user-context";
import { CropIcon } from "@/components/krishi/crop-icon";
import { fmtBdt, toBn } from "@/lib/bn";
import { formatBnDate } from "@/lib/bn-date";
import { type FinanceEntry } from "@/lib/crop-finance";
import {
  buildSeasonReport,
  seasonReportHtml,
  type ReportDiary,
  type ReportPlan,
  type ReportSpray,
} from "@/lib/season-report";

export const Route = createFileRoute("/season-report/$planId")({
  head: () => ({ meta: [{ title: "মৌসুম শেষের রিপোর্ট — কৃষক বন্ধু" }] }),
  component: SeasonReportPage,
  errorComponent: () => (
    <div className="p-6 text-center">রিপোর্ট তৈরি করা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।</div>
  ),
});

/** Print through a hidden iframe so popup blockers never stop the PDF. */
function printHtml(html: string) {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  const win = frame.contentWindow;
  if (!doc || !win) {
    frame.remove();
    return false;
  }
  doc.open();
  doc.write(html);
  doc.close();
  const go = async () => {
    try {
      await Promise.race([doc.fonts?.ready, new Promise((r) => setTimeout(r, 2500))]);
    } catch {
      /* fonts API missing: print with fallback font */
    }
    win.focus();
    win.print();
    setTimeout(() => frame.remove(), 60_000);
  };
  if (doc.readyState === "complete") void go();
  else frame.addEventListener("load", () => void go(), { once: true });
  return true;
}

function SeasonReportPage() {
  const { planId } = Route.useParams();
  const { user } = useUser();
  const [printing, setPrinting] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["season-report", planId],
    enabled: !!user,
    queryFn: async () => {
      const [plan, fin, sprays, diary, tasks] = await Promise.all([
        supabase
          .from("user_crop_plans")
          .select("crop_type,variety,planting_date,land_shotok,yield_kg,is_gap,is_active")
          .eq("id", planId)
          .maybeSingle(),
        supabase
          .from("crop_plan_finances")
          .select("entry_type,title,amount,is_settled")
          .eq("plan_id", planId),
        supabase
          .from("spray_logs")
          .select("product,dose,sprayed_on,phi_days")
          .eq("plan_id", planId),
        supabase.from("crop_diary_entries").select("entry_date,status,notes").eq("plan_id", planId),
        supabase
          .from("crop_task_completions")
          .select("id", { count: "exact", head: true })
          .eq("plan_id", planId),
      ]);
      if (plan.error) throw plan.error;
      return {
        plan: plan.data as ReportPlan | null,
        finances: (fin.data ?? []) as Pick<
          FinanceEntry,
          "entry_type" | "title" | "amount" | "is_settled"
        >[],
        sprays: (sprays.data ?? []) as ReportSpray[],
        diary: (diary.data ?? []) as ReportDiary[],
        tasksDone: tasks.count ?? 0,
      };
    },
  });

  const report = useMemo(
    () =>
      data?.plan
        ? buildSeasonReport({
            plan: data.plan,
            finances: data.finances,
            sprays: data.sprays,
            diary: data.diary,
            tasksDone: data.tasksDone,
            farmerName: user?.name ?? null,
            district: user?.district ?? null,
          })
        : null,
    [data, user?.name, user?.district],
  );

  function download() {
    if (!report) return;
    setPrinting(true);
    const ok = printHtml(seasonReportHtml(report));
    if (!ok) toast.error("প্রিন্ট শুরু করা যায়নি");
    else toast.message('প্রিন্ট উইন্ডোতে "Save as PDF" বেছে নিন');
    setTimeout(() => setPrinting(false), 1500);
  }

  if (isLoading || !user)
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">লোড হচ্ছে…</div>
    );
  if (!report) return <div className="p-6 text-center">পরিকল্পনা পাওয়া যায়নি</div>;

  const m = report.money;
  return (
    <main className="min-h-screen bg-[#F0FFF4] pb-24 md:max-w-[640px] md:mx-auto">
      <header
        className="px-5 pt-8 pb-5 rounded-b-3xl text-white"
        style={{ background: "var(--gradient-brand)" }}
      >
        <Link
          to="/crop-guide/plan/$planId"
          params={{ planId }}
          aria-label="ফিরে যান"
          className="h-11 w-11 rounded-full bg-white/15 inline-flex items-center justify-center mb-3"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-2xl font-bold inline-flex items-center gap-2">
          <CropIcon crop={report.plan.crop_type} /> {report.plan.crop_type} — মৌসুম রিপোর্ট
        </h1>
        <p className="text-sm text-white/80 mt-1">
          {formatBnDate(report.plan.planting_date)} থেকে {toBn(report.days)} দিন
          {report.plan.land_shotok ? ` · ${toBn(report.plan.land_shotok)} শতক` : ""}
        </p>
        <button
          onClick={download}
          disabled={printing}
          className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-full bg-white py-2.5 text-sm font-extrabold text-[#1B4332] disabled:opacity-70"
        >
          <FileDown className="h-4 w-4" /> PDF ডাউনলোড / প্রিন্ট
        </button>
      </header>

      <section className="px-5 mt-4 grid grid-cols-2 gap-3">
        <Tile label="মোট খরচ" value={fmtBdt(m.totalCost)} />
        <Tile label="মোট আয়" value={fmtBdt(m.totalIncome)} />
        <Tile
          label={`নীট ${m.profit >= 0 ? "লাভ" : "ক্ষতি"}`}
          value={fmtBdt(Math.abs(m.profit))}
          tone={m.profit >= 0 ? "good" : "bad"}
        />
        <Tile
          label="বিঘা প্রতি ফলন"
          value={
            report.metrics.yieldPerBigha === null
              ? "—"
              : `${toBn(Math.round(report.metrics.yieldPerBigha))} কেজি`
          }
        />
        <Tile label="স্প্রে" value={`${toBn(report.sprays.length)} বার`} />
        <Tile label="সম্পন্ন কাজ" value={`${toBn(report.tasksDone)}টি`} />
      </section>

      {report.costByCategory.length > 0 && (
        <section className="px-5 mt-4">
          <div className="bg-white rounded-2xl p-4 shadow-sm ring-1 ring-emerald-100">
            <p className="font-bold text-gray-900 mb-3">কোন খাতে কত খরচ</p>
            {report.costByCategory.map((c) => (
              <div key={c.name} className="mb-2">
                <div className="flex justify-between text-[13px] text-gray-700">
                  <span className="truncate">{c.name}</span>
                  <span className="font-bold">
                    {fmtBdt(c.amount)} ({toBn(Math.round(c.share * 100))}%)
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-gray-100 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500"
                    style={{ width: `${Math.round(c.share * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {report.lessons.length > 0 && (
        <section className="px-5 mt-4">
          <div className="bg-amber-50 rounded-2xl p-4 ring-1 ring-amber-200">
            <p className="font-bold text-amber-900 inline-flex items-center gap-1 mb-2">
              <Lightbulb className="h-4 w-4" /> পরের মৌসুমের জন্য শিক্ষা
            </p>
            <ul className="list-disc pl-5 space-y-1 text-sm text-amber-900">
              {report.lessons.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <p className="px-5 mt-4 text-[12px] text-gray-500 text-center">
        PDF-এ স্প্রে রেকর্ড, ডায়েরির নোট ও স্বাক্ষরের জায়গাসহ পুরো রিপোর্ট থাকবে। ব্যাংক ঋণ বা কৃষি অফিসে
        দেখাতে কাজে লাগবে।
      </p>
    </main>
  );
}

function Tile({ label, value, tone }: { label: string; value: string; tone?: "good" | "bad" }) {
  return (
    <div className="bg-white rounded-2xl p-3 shadow-sm ring-1 ring-emerald-100">
      <p className="text-[12px] text-gray-500">{label}</p>
      <p
        className={`text-lg font-bold ${tone === "good" ? "text-emerald-700" : tone === "bad" ? "text-rose-600" : "text-gray-900"}`}
      >
        {value}
      </p>
    </div>
  );
}
