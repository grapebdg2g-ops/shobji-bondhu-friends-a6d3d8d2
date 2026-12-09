// Insecticide / fungicide list for the /ai-bondhu/pesticide page, built from the
// sourced stage-wise protection guide (stage-protection.ts) so that the pesticide
// page and the crop-plan / vegetable-guide spray advice always say the same thing,
// for every crop in master-crop-data.ts. Do not add doses here: add or fix them in
// stage-protection*.ts (with a BRRI/BARI/DAE source) and they show up here.

import { getAllCrops } from "./master-crop-data";
import {
  STAGE_PROTECTION,
  type SourceRef,
  type SprayTrigger,
  type Threat,
} from "./stage-protection";
import { toBn } from "@/lib/bn";
import { photoForThreat, type PestPhoto } from "./pest-photos";

export interface GuideChemical {
  /** Active ingredient + formulation, e.g. "ইমিডাক্লোপ্রিড ২০০ এসএল". */
  name: string;
  dose: string;
  /** When/how to spray (interval and note from the source). */
  method: string;
  source: SourceRef;
}

export interface CropPestEntry {
  /** Stable id: threat id (shared rice threats appear once). */
  id: string;
  type: "insect" | "disease";
  name: string;
  /** Crops this entry applies to, in master-crop-data order. */
  cropList: string[];
  /** Same crops joined for display/search. */
  crops: string;
  symptoms: string;
  threshold?: string;
  trigger: SprayTrigger;
  /** Non-chemical (IPM) steps, tried first. */
  organic: string[];
  chemicals: GuideChemical[];
  /** Why there is no chemical, when the sources gave none. */
  noSprayNote?: string;
  /** Pre-harvest interval, only when a source states it. */
  phi?: string;
  sources: SourceRef[];
  /** Real photo of the pest/disease, when a licensed one was found. */
  photo?: PestPhoto;
}

function toChemical(spray: Threat["sprays"][number]): GuideChemical {
  const method = [spray.interval, spray.note].filter(Boolean).join("; ");
  return {
    name: [spray.ingredient, spray.formulation].filter(Boolean).join(" "),
    dose: spray.dose,
    method: method || "লেবেল অনুযায়ী স্প্রে করুন",
    source: spray.source,
  };
}

function buildIndex(): CropPestEntry[] {
  const cropOrder = getAllCrops().map((crop) => crop.name);
  const byKey = new Map<string, CropPestEntry>();

  for (const cropName of cropOrder) {
    const protection = STAGE_PROTECTION[cropName];
    if (!protection) continue;
    for (const threat of protection.threats) {
      // Rice seasons share one threat list: identical threats become one entry.
      const key = JSON.stringify(threat);
      const existing = byKey.get(key);
      if (existing) {
        existing.cropList.push(cropName);
        existing.crops = existing.cropList.join(", ");
        continue;
      }
      const id = [...byKey.values()].some((e) => e.id === threat.id)
        ? `${threat.id}-${cropName}`
        : threat.id;
      byKey.set(key, {
        id,
        type: threat.kind === "pest" ? "insect" : "disease",
        name: threat.name,
        cropList: [cropName],
        crops: cropName,
        symptoms: threat.sign,
        threshold: threat.threshold,
        trigger: threat.trigger,
        organic: threat.steps,
        chemicals: threat.sprays.map(toChemical),
        noSprayNote: threat.noSprayNote,
        phi: threat.harvestGapDays ? `${toBn(threat.harvestGapDays)} দিন` : undefined,
        sources: threat.sources,
        photo: photoForThreat(threat.id),
      });
    }
  }
  return [...byKey.values()];
}

export const CROP_PEST_INDEX: CropPestEntry[] = buildIndex();

/** Master crops that have at least one entry (should be all of them). */
export const CROPS_WITH_PEST_GUIDE = new Set(CROP_PEST_INDEX.flatMap((e) => e.cropList));
