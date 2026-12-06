import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildSeasonReport, seasonReportHtml } from "./season-report";

const plan = {
  crop_type: "টমেটো",
  variety: "বারি টমেটো-১৪",
  planting_date: "2026-08-01",
  land_shotok: 33,
  yield_kg: 3300,
  is_gap: false,
  is_active: false,
};
const finances = [
  { entry_type: "expense" as const, title: "সার", amount: 6000, is_settled: false },
  { entry_type: "credit_purchase" as const, title: "সার (বাকি)", amount: 2000, is_settled: false },
  { entry_type: "expense" as const, title: "শ্রমিক", amount: 4000, is_settled: false },
  { entry_type: "income" as const, title: "বিক্রি", amount: 30000, is_settled: false },
];

describe("season report", () => {
  const r = buildSeasonReport({
    plan,
    finances,
    sprays: [{ product: "<script>", dose: null, sprayed_on: "2026-09-10", phi_days: 7 }],
    diary: [{ entry_date: "2026-09-01", status: "সমস্যা", notes: "পাতা কোঁকড়ানো" }],
    tasksDone: 12,
    farmerName: "রহিম",
    district: "বগুড়া",
    now: new Date("2026-11-30T12:00:00"),
  });
  it("totals cost, income and profit", () => {
    assert.equal(r.money.totalCost, 12000);
    assert.equal(r.money.totalIncome, 30000);
    assert.equal(r.money.profit, 18000);
    assert.equal(r.money.payable, 2000);
  });
  it("merges credit purchases into their category", () => {
    assert.deepEqual(
      r.costByCategory.map((c) => [c.name, c.amount]),
      [
        ["সার", 8000],
        ["শ্রমিক", 4000],
      ],
    );
  });
  it("computes per-shotok and per-bigha yield", () => {
    assert.equal(r.metrics.yieldPerShotok, 100);
    assert.equal(r.metrics.yieldPerBigha, 3300);
    assert.equal(r.metrics.costPerKg, 12000 / 3300);
  });
  it("counts season days and writes lessons", () => {
    assert.equal(r.days, 121);
    assert.ok(r.lessons.some((l) => l.includes("সার")));
    assert.ok(r.lessons.some((l) => l.includes("বাকি")));
  });
  it("escapes farmer text in the printable HTML", () => {
    const html = seasonReportHtml(r);
    assert.ok(!html.includes("<script>"));
    assert.ok(html.includes("&lt;script&gt;"));
    assert.ok(html.includes("মৌসুম শেষের রিপোর্ট"));
  });
  it("handles a plan with no data", () => {
    const empty = buildSeasonReport({
      plan: { ...plan, land_shotok: null, yield_kg: null },
      finances: [],
      sprays: [],
      diary: [],
      tasksDone: 0,
      farmerName: null,
      district: null,
    });
    assert.equal(empty.metrics.yieldPerShotok, null);
    assert.equal(empty.metrics.costPerKg, null);
    assert.ok(empty.lessons.length >= 2);
    assert.ok(seasonReportHtml(empty).includes("কোনো খরচ লেখা হয়নি"));
  });
});
