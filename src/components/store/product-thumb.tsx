import { FlaskConical, Bug, Sparkles, Sprout, Leaf, Wheat, SprayCan, Package } from "lucide-react";
import type { StoreCategory } from "@/lib/store-tags";
import { cn } from "@/lib/utils";

export const CATEGORY_STYLE: Record<
  StoreCategory,
  { bg: string; fg: string; Icon: typeof Package }
> = {
  fungicide: { bg: "bg-emerald-50", fg: "text-emerald-700", Icon: FlaskConical },
  insecticide: { bg: "bg-orange-50", fg: "text-orange-700", Icon: Bug },
  micronutrient: { bg: "bg-violet-50", fg: "text-violet-700", Icon: Sparkles },
  fertilizer: { bg: "bg-amber-50", fg: "text-amber-700", Icon: Wheat },
  organic: { bg: "bg-lime-50", fg: "text-lime-700", Icon: Leaf },
  seed: { bg: "bg-sky-50", fg: "text-sky-700", Icon: Sprout },
  tool: { bg: "bg-stone-100", fg: "text-stone-700", Icon: SprayCan },
  other: { bg: "bg-gray-100", fg: "text-gray-600", Icon: Package },
};

/** Product photo, or a category-coloured placeholder when there is none. */
export function ProductThumb({
  src,
  category,
  alt,
  className,
}: {
  src: string | null;
  category: StoreCategory;
  alt: string;
  className?: string;
}) {
  const s = CATEGORY_STYLE[category] ?? CATEGORY_STYLE.other;
  if (src)
    return (
      <img src={src} alt={alt} loading="lazy" className={cn("object-cover bg-white", className)} />
    );
  return (
    <div className={cn("flex items-center justify-center", s.bg, s.fg, className)} aria-hidden>
      <s.Icon className="h-1/2 w-1/2 max-h-10 max-w-10" strokeWidth={1.6} />
    </div>
  );
}
