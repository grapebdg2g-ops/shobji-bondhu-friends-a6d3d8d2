import type { ReactNode } from "react";
import type { LinkProps } from "@tanstack/react-router";
import { BackButton } from "./back-button";

/**
 * The shared green page header: back button, title, one-line subtitle, an
 * optional action on the right and optional content below (search, tabs).
 * Content is centred at max-w-3xl so every page lines up on desktop.
 */
export function PageHeader({
  title,
  subtitle,
  backTo,
  backParams,
  onBack,
  backLabel,
  icon,
  action,
  children,
  overlap = false,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  backTo?: LinkProps["to"];
  backParams?: LinkProps["params"];
  onBack?: () => void;
  backLabel?: string;
  /** Small visual before the title, such as a crop icon. */
  icon?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
  /** Extra bottom padding so the first card can overlap the header. */
  overlap?: boolean;
}) {
  return (
    <header
      className={`rounded-b-3xl px-4 pt-6 text-white sm:px-6 ${overlap ? "pb-12" : "pb-5"}`}
      style={{ background: "var(--gradient-brand)" }}
    >
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center gap-3">
          {(backTo || onBack) && (
            <BackButton to={backTo} params={backParams} onClick={onBack} label={backLabel} />
          )}
          {icon}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-bold leading-tight">{title}</h1>
            {subtitle && <p className="text-xs text-white/80">{subtitle}</p>}
          </div>
          {action}
        </div>
        {children && <div className="mt-4">{children}</div>}
      </div>
    </header>
  );
}
