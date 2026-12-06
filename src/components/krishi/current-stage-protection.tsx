import { Link } from "@tanstack/react-router";
import type { FarmingStage } from "@/data/farming-guide";
import { getCrop, getAllCrops } from "@/data/master-crop-data";
import { getStageProtection, stageProtectionFor } from "@/data/stage-protection";
import { StageCard } from "@/components/krishi/stage-protection-guide";

/** Plan page card: the sourced disease/pest guide for the plan's current stage. */
export default function CurrentStageProtection({
  cropType,
  stage,
  plantingDate,
}: {
  cropType: string;
  stage: FarmingStage;
  plantingDate: string;
}) {
  const prot = getStageProtection(cropType);
  const sp = prot ? stageProtectionFor(prot, stage.id) : undefined;
  const cropId = getAllCrops().find((c) => c.name === cropType)?.id;
  if (!prot || !sp || !cropId || !getCrop(cropId)) return null;
  return (
    <section className="px-5 mt-5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-foreground">🛡️ এই পর্যায়ের রোগ-পোকা</h2>
        <Link
          to="/crop-protection/$crop"
          params={{ crop: cropId }}
          className="min-h-11 inline-flex items-center text-sm font-semibold text-primary"
        >
          সব পর্যায় →
        </Link>
      </div>
      <StageCard
        crop={prot}
        stage={stage}
        guide={sp}
        plantingDate={plantingDate}
        current
        defaultOpen
      />
    </section>
  );
}
