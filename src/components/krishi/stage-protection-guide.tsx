import { useState } from "react";
import { Check, ChevronDown, ChevronUp, ExternalLink, ShieldAlert } from "lucide-react";
import {
  TRIGGER_LABEL,
  threatById,
  type CropProtection,
  type StageProtection,
  type Threat,
} from "@/data/stage-protection";
import type { FarmingStage } from "@/data/farming-guide";
import { toBn } from "@/lib/bn";
import { addDays, formatBnDate } from "@/lib/bn-date";
import { StoreIngredientLink } from "@/components/store/store-suggestions";

const TRIGGER_STYLE: Record<Threat["trigger"], string> = {
  preventive: "bg-sky-100 text-sky-800",
  weather: "bg-indigo-100 text-indigo-800",
  "on-sight": "bg-amber-100 text-amber-800",
  threshold: "bg-orange-100 text-orange-800",
};

export function ThreatCard({
  threat,
  defaultOpen = false,
}: {
  threat: Threat;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <li className="rounded-xl bg-muted/50 ring-1 ring-border/60">
      <button
        data-guest-allow
        onClick={() => setOpen((o) => !o)}
        className="w-full min-h-11 p-3 flex items-center gap-3 text-left"
        aria-expanded={open}
      >
        <span className="text-xl" aria-hidden>
          {threat.kind === "pest" ? "🐛" : "🍂"}
        </span>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm text-foreground">{threat.name}</p>
          <span
            className={`inline-block mt-1 rounded-full px-2 py-0.5 text-[12px] font-semibold ${TRIGGER_STYLE[threat.trigger]}`}
          >
            {threat.kind === "pest" ? "পোকা" : "রোগ"} · {TRIGGER_LABEL[threat.trigger]}
          </span>
        </div>
        {open ? (
          <ChevronUp className="h-5 w-5 text-muted-foreground shrink-0" />
        ) : (
          <ChevronDown className="h-5 w-5 text-muted-foreground shrink-0" />
        )}
      </button>
      {open && (
        <div className="px-3 pb-3 space-y-3 text-sm">
          <p className="text-foreground/90">
            <span className="font-semibold">চেনার উপায়: </span>
            {threat.sign}
          </p>
          {threat.threshold && (
            <p className="rounded-lg bg-orange-50 text-orange-900 px-3 py-2">
              <span className="font-semibold">কখন রাসায়নিক: </span>
              {threat.threshold}
            </p>
          )}
          <div>
            <p className="font-semibold text-foreground mb-1">🌿 আগে যা করবেন (রাসায়নিক ছাড়া)</p>
            <ul className="list-disc pl-5 space-y-1 text-foreground/90">
              {threat.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
          {threat.sprays.length > 0 && (
            <div>
              <p className="font-semibold text-foreground mb-1">🧪 স্প্রে / প্রয়োগ (যেকোনো একটি)</p>
              <ul className="space-y-2">
                {threat.sprays.map((s) => (
                  <li
                    key={`${s.ingredient}-${s.dose}`}
                    className="rounded-lg bg-card ring-1 ring-border px-3 py-2"
                  >
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold text-foreground">
                      <span>
                        {s.ingredient}
                        {s.formulation ? ` ${s.formulation}` : ""}
                      </span>
                      <StoreIngredientLink text={s.ingredient} surface="protection" />
                    </p>
                    <p className="text-[15px] font-bold text-primary mt-0.5">{s.dose}</p>
                    {s.interval && <p className="text-foreground/80">⏱ {s.interval}</p>}
                    {s.note && <p className="text-foreground/80">ℹ️ {s.note}</p>}
                    <a
                      href={s.source.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="mt-1 inline-flex items-center gap-1 text-[12px] text-muted-foreground underline"
                    >
                      সূত্র: {s.source.label} <ExternalLink className="h-3 w-3" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {threat.noSprayNote && (
            <p className="rounded-lg bg-muted px-3 py-2 text-foreground/90">{threat.noSprayNote}</p>
          )}
          {threat.harvestGapDays ? (
            <p className="rounded-lg bg-red-50 text-red-800 px-3 py-2 font-semibold">
              ⛔ রাসায়নিক স্প্রের পর অন্তত {toBn(threat.harvestGapDays)} দিন ফসল তুলবেন না, খাবেন না,
              বিক্রি করবেন না।
            </p>
          ) : (
            threat.sprays.length > 0 && (
              <p className="text-[13px] text-muted-foreground">
                ফসল তোলার আগে কত দিন বিরতি দিতে হবে, প্যাকেটের লেবেলে (PHI) দেখে নিন।
              </p>
            )
          )}
          <p className="text-[12px] text-muted-foreground">
            প্যাকেটের লেবেলে মাত্রা আলাদা লেখা থাকলে লেবেল মানুন।
          </p>
        </div>
      )}
    </li>
  );
}

export function StageCard({
  crop,
  stage,
  guide,
  plantingDate,
  current,
  past,
  defaultOpen,
}: {
  crop: CropProtection;
  stage: FarmingStage;
  guide: StageProtection;
  plantingDate?: string;
  current?: boolean;
  past?: boolean;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(!!defaultOpen);
  const threats = guide.watch.map((id) => threatById(crop, id)).filter((t): t is Threat => !!t);
  const range = plantingDate
    ? `${formatBnDate(addDays(plantingDate, stage.startDay))} – ${formatBnDate(addDays(plantingDate, stage.endDay))}`
    : stage.dayRange;
  return (
    <section
      className={`bg-card rounded-2xl shadow-sm overflow-hidden ${
        current ? "ring-2 ring-primary" : "ring-1 ring-border"
      } ${past ? "opacity-75" : ""}`}
    >
      {guide.photo ? (
        <figure className="relative">
          <img
            src={guide.photo.src}
            alt={`${crop.cropName} — ${stage.name}`}
            loading="lazy"
            className="w-full h-40 object-cover"
          />
          <figcaption className="absolute bottom-0 right-0 bg-black/50 text-white text-xs px-2 py-0.5">
            ছবি: {guide.photo.credit} · {guide.photo.license}
          </figcaption>
        </figure>
      ) : null}
      <button
        data-guest-allow
        onClick={() => setOpen((o) => !o)}
        className="w-full min-h-11 p-4 flex items-start gap-3 text-left"
        aria-expanded={open}
      >
        {!guide.photo && (
          <span
            aria-hidden
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-2xl"
          >
            {stage.icon}
          </span>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-bold text-foreground text-base">{stage.name}</h3>
            {current && (
              <span className="rounded-full bg-primary/15 text-primary px-2 py-0.5 text-[12px] font-bold">
                এখন এই পর্যায়
              </span>
            )}
          </div>
          <p className="text-[13px] text-muted-foreground">{range}</p>
          <p className="text-sm text-foreground/90 mt-1">{guide.summary}</p>
          <p className="text-[13px] text-muted-foreground mt-1">
            {threats.length > 0
              ? `${toBn(threats.length)}টি রোগ-পোকার দিকে নজর রাখুন`
              : "এই পর্যায়ে স্প্রে নয়"}
          </p>
        </div>
        {open ? (
          <ChevronUp className="h-5 w-5 text-muted-foreground shrink-0 mt-1" />
        ) : (
          <ChevronDown className="h-5 w-5 text-muted-foreground shrink-0 mt-1" />
        )}
      </button>
      {open && (
        <div className="px-4 pb-4 space-y-3">
          {guide.care.length > 0 && (
            <ul className="space-y-1 text-sm text-foreground/90">
              {guide.care.map((c) => (
                <li key={c} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> {c}
                </li>
              ))}
            </ul>
          )}
          {threats.length > 0 && (
            <ul className="space-y-2">
              {threats.map((t) => (
                <ThreatCard key={t.id} threat={t} />
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

export function TriggerLegend() {
  return (
    <div className="rounded-xl bg-muted/60 p-3 text-[13px] text-foreground/90 space-y-1">
      <p className="font-semibold flex items-center gap-1">
        <ShieldAlert className="h-4 w-4" /> স্প্রে কখন করবেন
      </p>
      <p>
        <b>নিয়মিত প্রতিরোধ</b> — এই পর্যায়ে আগেভাগে দিতে হয়। <b>আবহাওয়া দেখে</b> — রোগের অনুকূল আবহাওয়া
        এলে শুরু করুন। <b>দেখা দিলে</b> — জমিতে সমস্যা দেখলে তবেই। <b>সীমা ছাড়ালে</b> — লেখা সংখ্যার বেশি
        পোকা/ক্ষতি হলে তবেই রাসায়নিক।
      </p>
    </div>
  );
}
