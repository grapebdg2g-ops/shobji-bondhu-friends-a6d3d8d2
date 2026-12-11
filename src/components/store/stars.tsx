import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

/** Read-only star row; `value` 0–5 (rounded to whole stars). */
export function Stars({ value, className }: { value: number; className?: string }) {
  const n = Math.round(value);
  return (
    <span className={cn("inline-flex items-center", className)} aria-label={`${n} তারা`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={cn(
            "h-3.5 w-3.5",
            i <= n ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40",
          )}
        />
      ))}
    </span>
  );
}
