import { summarize, type FinanceEntry } from "@/lib/crop-finance";
import { fmtBdt, toBn } from "@/lib/bn";
import { formatBnDate } from "@/lib/bn-date";

export const SHOTOK_PER_BIGHA = 33;

export type ReportPlan = {
  crop_type: string;
  variety: string | null;
  planting_date: string;
  land_shotok: number | null;
  yield_kg: number | null;
  is_gap: boolean;
  is_active: boolean;
};
export type ReportSpray = {
  product: string;
  dose: string | null;
  sprayed_on: string;
  phi_days: number;
};
export type ReportDiary = { entry_date: string; status: string; notes: string };

export type SeasonReport = ReturnType<typeof buildSeasonReport>;

export function buildSeasonReport(input: {
  plan: ReportPlan;
  finances: Pick<FinanceEntry, "entry_type" | "amount" | "is_settled" | "title">[];
  sprays: ReportSpray[];
  diary: ReportDiary[];
  tasksDone: number;
  farmerName: string | null;
  district: string | null;
  now?: Date;
}) {
  const { plan, finances, sprays, diary, tasksDone } = input;
  const now = input.now ?? new Date();
  const money = summarize(finances);
  const start = new Date(`${plan.planting_date}T00:00:00`);
  const days = Math.max(0, Math.floor((now.getTime() - start.getTime()) / 86_400_000));

  const cats = new Map<string, number>();
  for (const r of finances) {
    if (r.entry_type !== "expense" && r.entry_type !== "credit_purchase") continue;
    const k = r.title.replace(/\s*\(বাকি\)$/, "").trim() || "অন্যান্য";
    cats.set(k, (cats.get(k) ?? 0) + (Number(r.amount) || 0));
  }
  const costByCategory = [...cats.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name, amount]) => ({
      name,
      amount,
      share: money.totalCost > 0 ? amount / money.totalCost : 0,
    }));

  const shotok = plan.land_shotok && plan.land_shotok > 0 ? plan.land_shotok : null;
  const kg = plan.yield_kg && plan.yield_kg > 0 ? plan.yield_kg : null;
  const perShotok = (v: number) => (shotok ? v / shotok : null);
  const metrics = {
    yieldPerShotok: kg !== null ? perShotok(kg) : null,
    yieldPerBigha: kg !== null && shotok ? (kg / shotok) * SHOTOK_PER_BIGHA : null,
    costPerShotok: perShotok(money.totalCost),
    profitPerShotok: perShotok(money.profit),
    costPerKg: kg ? money.totalCost / kg : null,
    incomePerKg: kg ? money.totalIncome / kg : null,
  };

  const statusCount = diary.reduce<Record<string, number>>((acc, d) => {
    acc[d.status] = (acc[d.status] ?? 0) + 1;
    return acc;
  }, {});

  const lessons: string[] = [];
  if (finances.length === 0)
    lessons.push("এই মৌসুমে আয়-ব্যয় লেখা হয়নি। পরের মৌসুমে প্রতিটি খরচ লিখলে আসল লাভ বোঝা যাবে।");
  else if (money.profit < 0)
    lessons.push(
      `এই মৌসুমে ${fmtBdt(Math.abs(money.profit))} ক্ষতি হয়েছে। সবচেয়ে বড় খরচের খাত আগে কমানোর চেষ্টা করুন।`,
    );
  else if (money.totalCost > 0)
    lessons.push(
      `খরচের প্রতি ১০০ টাকায় ${toBn(Math.round((money.profit / money.totalCost) * 100))} টাকা লাভ হয়েছে।`,
    );
  const top = costByCategory[0];
  if (top && top.share >= 0.4)
    lessons.push(
      `মোট খরচের ${toBn(Math.round(top.share * 100))}% গেছে "${top.name}" খাতে। এখানে সাশ্রয়ের সুযোগ আছে কিনা দেখুন।`,
    );
  if (money.payable > 0) lessons.push(`দোকানে এখনো ${fmtBdt(money.payable)} বাকি আছে।`);
  if (money.receivable > 0)
    lessons.push(`পাইকারের কাছে এখনো ${fmtBdt(money.receivable)} পাওনা আছে।`);
  if (sprays.length >= 6)
    lessons.push(
      `${toBn(sprays.length)} বার স্প্রে হয়েছে। পরের মৌসুমে আইপিএম (ফেরোমন ফাঁদ, হলুদ আঠালো ফাঁদ) দিয়ে স্প্রে কমানো যায়।`,
    );
  if (!kg) lessons.push("মোট ফলন (কেজি) লিখলে শতক ও বিঘা প্রতি ফলন হিসাব করা যাবে।");
  if ((statusCount["সমস্যা"] ?? 0) > 0)
    lessons.push(
      `ডায়েরিতে ${toBn(statusCount["সমস্যা"])} দিন সমস্যা লেখা আছে। পরের মৌসুমে ওই সময়ে আগে থেকে ব্যবস্থা নিন।`,
    );

  return {
    plan,
    farmerName: input.farmerName,
    district: input.district,
    generatedAt: now,
    days,
    money,
    costByCategory,
    metrics,
    sprays: [...sprays].sort((a, b) => a.sprayed_on.localeCompare(b.sprayed_on)),
    diary: [...diary].sort((a, b) => a.entry_date.localeCompare(b.entry_date)),
    diaryStatus: statusCount,
    tasksDone,
    lessons,
  };
}

const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
const bdt = (v: number | null) => (v === null ? "—" : `${v < 0 ? "-" : ""}${fmtBdt(Math.abs(v))}`);
const num = (v: number | null, digits = 1) => (v === null ? "—" : toBn(Number(v.toFixed(digits))));

/** Self-contained printable HTML; the browser's "Save as PDF" shapes Bangla text correctly. */
export function seasonReportHtml(r: SeasonReport): string {
  const p = r.plan;
  const row = (k: string, v: string) => `<tr><td>${k}</td><td class="r">${v}</td></tr>`;
  const cats = r.costByCategory.length
    ? `<table><tr><th>খাত</th><th class="r">টাকা</th><th class="r">অংশ</th></tr>${r.costByCategory
        .map(
          (c) =>
            `<tr><td>${esc(c.name)}</td><td class="r">${fmtBdt(c.amount)}</td><td class="r">${toBn(Math.round(c.share * 100))}%</td></tr>`,
        )
        .join("")}</table>`
    : "<p>কোনো খরচ লেখা হয়নি।</p>";
  const sprays = r.sprays.length
    ? `<table><tr><th>তারিখ</th><th>ওষুধ</th><th>মাত্রা</th><th class="r">PHI (দিন)</th></tr>${r.sprays
        .map(
          (s) =>
            `<tr><td>${formatBnDate(s.sprayed_on)}</td><td>${esc(s.product)}</td><td>${esc(s.dose ?? "—")}</td><td class="r">${toBn(s.phi_days)}</td></tr>`,
        )
        .join("")}</table>`
    : "<p>কোনো স্প্রে লেখা হয়নি।</p>";
  const diary = r.diary.length
    ? `<table><tr><th>তারিখ</th><th>অবস্থা</th><th>নোট</th></tr>${r.diary
        .map(
          (d) =>
            `<tr><td>${formatBnDate(d.entry_date)}</td><td>${esc(d.status)}</td><td>${esc(d.notes)}</td></tr>`,
        )
        .join("")}</table>`
    : "<p>ডায়েরিতে কিছু লেখা হয়নি।</p>";
  const lessons = r.lessons.length
    ? `<ul>${r.lessons.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>`
    : "";

  return `<!DOCTYPE html><html lang="bn"><head><meta charset="utf-8"><title>${esc(p.crop_type)} মৌসুম রিপোর্ট</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;700&display=swap" rel="stylesheet">
<style>
body{font-family:'Noto Sans Bengali',sans-serif;color:#111;margin:0;padding:24px;font-size:13px}
h1{margin:0;color:#1B4332;font-size:22px}h2{color:#2D6A4F;font-size:15px;border-bottom:2px solid #2D6A4F;padding-bottom:2px;margin:18px 0 6px}
table{width:100%;border-collapse:collapse;margin-bottom:8px}td,th{border:1px solid #bbb;padding:5px 6px;text-align:left;vertical-align:top}th{background:#ecf8f0}
.r{text-align:right}.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.muted{color:#555}.big{font-size:18px;font-weight:700}
@page{size:A4;margin:14mm}@media print{body{padding:0}h2{break-after:avoid}tr{break-inside:avoid}}
</style></head><body>
<h1>কৃষক বন্ধু — মৌসুম শেষের রিপোর্ট</h1>
<p class="muted">${r.farmerName ? `কৃষক: <b>${esc(r.farmerName)}</b> · ` : ""}${r.district ? `${esc(r.district)} · ` : ""}রিপোর্টের তারিখ: ${formatBnDate(r.generatedAt)}</p>
<h2>ফসলের তথ্য</h2>
<table>${row("ফসল", esc(p.crop_type) + (p.variety ? ` (${esc(p.variety)})` : ""))}${row("রোপণ/বপনের তারিখ", formatBnDate(p.planting_date))}${row("চাষের সময়কাল", `${toBn(r.days)} দিন`)}${row("জমি", p.land_shotok ? `${toBn(p.land_shotok)} শতক` : "—")}${row("মোট ফলন", p.yield_kg ? `${toBn(p.yield_kg)} কেজি` : "—")}${row("GAP পদ্ধতি", p.is_gap ? "হ্যাঁ" : "না")}${row("সম্পন্ন কাজ (চেকলিস্ট)", `${toBn(r.tasksDone)}টি`)}</table>
<h2>আয়-ব্যয়ের সারসংক্ষেপ</h2>
<div class="grid"><table>${row("মোট খরচ", bdt(r.money.totalCost))}${row("মোট আয়", bdt(r.money.totalIncome))}${row(`নীট ${r.money.profit >= 0 ? "লাভ" : "ক্ষতি"}`, `<span class="big">${fmtBdt(Math.abs(r.money.profit))}</span>`)}${row("দোকানে বাকি", bdt(r.money.payable))}${row("বাজারে পাওনা", bdt(r.money.receivable))}</table>
<table>${row("শতক প্রতি ফলন", r.metrics.yieldPerShotok === null ? "—" : `${num(r.metrics.yieldPerShotok)} কেজি`)}${row("বিঘা প্রতি ফলন", r.metrics.yieldPerBigha === null ? "—" : `${num(r.metrics.yieldPerBigha, 0)} কেজি`)}${row("শতক প্রতি খরচ", bdt(r.metrics.costPerShotok))}${row("শতক প্রতি লাভ/ক্ষতি", bdt(r.metrics.profitPerShotok))}${row("কেজি প্রতি উৎপাদন খরচ", bdt(r.metrics.costPerKg))}${row("কেজি প্রতি গড় বিক্রয় মূল্য", bdt(r.metrics.incomePerKg))}</table></div>
<h2>কোন খাতে কত খরচ</h2>${cats}
<h2>স্প্রে রেকর্ড</h2>${sprays}
<h2>ফসল ডায়েরি</h2>${diary}
${lessons ? `<h2>পরের মৌসুমের জন্য শিক্ষা</h2>${lessons}` : ""}
<p style="margin-top:40px" class="muted">কৃষকের স্বাক্ষর: ____________________ &nbsp;&nbsp; কৃষি কর্মকর্তার মন্তব্য/স্বাক্ষর: ____________________</p>
</body></html>`;
}
