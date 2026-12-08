import { Link, type LinkProps } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

type Variant = "onDark" | "onLight";

const BASE =
  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const VARIANTS: Record<Variant, string> = {
  onDark: "bg-white/15 text-white ring-1 ring-white/20 backdrop-blur hover:bg-white/25",
  onLight: "bg-muted text-foreground hover:bg-muted/80",
};

/**
 * The one back button for page headers: a 44px round target with a left arrow.
 * Use `onDark` on green hero headers and `onLight` on white app bars. Pass `to`
 * for a link or `onClick` for custom behaviour (e.g. stepping back in a wizard).
 */
export function BackButton({
  to,
  params,
  onClick,
  variant = "onDark",
  label = "ফিরে যান",
  className = "",
}: {
  to?: LinkProps["to"];
  params?: LinkProps["params"];
  onClick?: () => void;
  variant?: Variant;
  label?: string;
  className?: string;
}) {
  const cls = `${BASE} ${VARIANTS[variant]} ${className}`;
  if (to && !onClick) {
    return (
      <Link to={to} params={params} aria-label={label} className={cls}>
        <ArrowLeft className="h-5 w-5" />
      </Link>
    );
  }
  return (
    <button type="button" data-guest-allow onClick={onClick} aria-label={label} className={cls}>
      <ArrowLeft className="h-5 w-5" />
    </button>
  );
}
