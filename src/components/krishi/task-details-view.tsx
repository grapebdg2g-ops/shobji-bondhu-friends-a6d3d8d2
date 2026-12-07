import { Link } from "@tanstack/react-router";
import { AlertTriangle, BookOpen, ListChecks, Scale, ShieldCheck } from "lucide-react";
import { getAllCrops } from "@/data/master-crop-data";
import { getStageProtection } from "@/data/stage-protection";
import { taskDetails } from "@/data/task-details";

const BN = "০১২৩৪৫৬৭৮৯";
const bn = (n: number) => String(n).replace(/\d/g, (d) => BN[+d]);

/** Plan task sheet body: the step-by-step explanation for a first-time farmer. */
export default function TaskDetailsView({
  cropType,
  stageId,
  title,
}: {
  cropType: string;
  stageId: string;
  title: string;
}) {
  const d = taskDetails(cropType, stageId, title);
  if (!d) return null;
  const cropId = getAllCrops().find((c) => c.name === cropType)?.id;
  const showProtection = d.protectionLink && cropId && getStageProtection(cropType);

  return (
    <div className="space-y-4">
      {d.why && (
        <div className="rounded-xl bg-emerald-50 ring-1 ring-emerald-100 p-3">
          <p className="text-xs font-bold text-emerald-800 mb-1">কেন করবেন</p>
          <p className="text-sm text-emerald-900 leading-relaxed">{d.why}</p>
        </div>
      )}

      <div>
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-foreground mb-2">
          <ListChecks className="h-4 w-4 text-primary" /> কীভাবে করবেন
        </h3>
        <ol className="space-y-2">
          {d.steps.map((s, i) => (
            <li key={i} className="flex gap-2.5 text-sm text-gray-700 leading-relaxed">
              <span className="shrink-0 h-6 w-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center">
                {bn(i + 1)}
              </span>
              <span className="pt-0.5">{s}</span>
            </li>
          ))}
        </ol>
      </div>

      {d.amounts && d.amounts.length > 0 && (
        <div className="rounded-xl bg-sky-50 ring-1 ring-sky-100 p-3">
          <h3 className="flex items-center gap-1.5 text-xs font-bold text-sky-800 mb-1.5">
            <Scale className="h-4 w-4" /> পরিমাণ
          </h3>
          <ul className="space-y-1.5">
            {d.amounts.map((a, i) => (
              <li key={i} className="text-sm text-sky-900 leading-relaxed">
                • {a}
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-sky-700 mt-2">১ বিঘা = ৩৩ শতক ধরে হিসাব।</p>
        </div>
      )}

      {d.caution && d.caution.length > 0 && (
        <div className="rounded-xl bg-amber-50 ring-1 ring-amber-200 p-3">
          <h3 className="flex items-center gap-1.5 text-xs font-bold text-amber-800 mb-1.5">
            <AlertTriangle className="h-4 w-4" /> সাবধান
          </h3>
          <ul className="space-y-1.5">
            {d.caution.map((c, i) => (
              <li key={i} className="text-sm text-amber-900 leading-relaxed">
                • {c}
              </li>
            ))}
          </ul>
        </div>
      )}

      {showProtection && (
        <Link
          to="/crop-protection/$crop"
          params={{ crop: cropId }}
          className="min-h-11 flex items-center gap-2 rounded-xl bg-primary/10 px-3 py-2 text-sm font-semibold text-primary"
        >
          <ShieldCheck className="h-4 w-4" /> ফসল সুরক্ষা গাইড: কোন ওষুধ, কত মাত্রা →
        </Link>
      )}

      <div className="text-[11px] text-gray-500 space-y-0.5">
        <p className="flex items-center gap-1 font-semibold">
          <BookOpen className="h-3.5 w-3.5" /> সূত্র
        </p>
        {d.sources.map((s) => (
          <a
            key={s.url}
            href={s.url}
            target="_blank"
            rel="noreferrer"
            className="block underline underline-offset-2"
          >
            {s.label}
          </a>
        ))}
      </div>
    </div>
  );
}
