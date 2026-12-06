import { getAllCrops } from "@/data/master-crop-data";
import { cn } from "@/lib/utils";

/**
 * Crop icon shown as a small white tile, so real photos (white background) and the
 * emoji fallback look like one consistent set on any card or header colour.
 * Resolves both persisted Bengali labels and master IDs.
 */
export function CropIcon({
  crop,
  fallback = "🌱",
  className,
}: {
  crop: string;
  fallback?: string;
  className?: string;
}) {
  const entry = getAllCrops().find((item) => item.id === crop || item.name === crop);
  return (
    <span
      className={cn(
        "inline-flex h-[1.25em] w-[1.25em] shrink-0 items-center justify-center overflow-hidden rounded-[28%] bg-white align-middle shadow-[0_1px_2px_rgba(0,0,0,0.08)] ring-1 ring-black/5",
        className,
      )}
      aria-hidden="true"
    >
      {entry?.iconImage ? (
        <img
          src={entry.iconImage}
          alt=""
          width={128}
          height={128}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-contain p-[6%]"
        />
      ) : (
        <span className="text-[0.8em] leading-none">{entry?.icon ?? fallback}</span>
      )}
    </span>
  );
}
