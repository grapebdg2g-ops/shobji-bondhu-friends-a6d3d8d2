import { Link } from "@tanstack/react-router";
import { LogIn } from "lucide-react";

/** Shown in place of member-only lists so guests don't see a misleading empty state. */
export function GuestPrompt({ text }: { text: string }) {
  return (
    <div className="rounded-2xl bg-card p-6 text-center ring-1 ring-border">
      <p className="text-sm text-muted-foreground">{text}</p>
      <Link
        to="/login"
        className="mt-3 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground"
      >
        <LogIn className="h-4 w-4" /> লগইন করুন
      </Link>
    </div>
  );
}
