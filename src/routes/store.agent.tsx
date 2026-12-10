import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgePercent, Copy, Share2, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/krishi/page-header";
import { GuestPrompt } from "@/components/krishi/guest-prompt";
import { LoadingSpinner } from "@/components/krishi/loading-spinner";
import { useUser } from "@/contexts/user-context";
import { ORDER_STATUS_LABEL, taka, useMyAgent } from "@/lib/store";
import { toBn } from "@/lib/bn";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/store/agent")({
  head: () => ({ meta: [{ title: "এজেন্ট প্যানেল — কৃষক বন্ধু স্টোর" }] }),
  component: AgentPage,
});

const COMMISSION_LABEL = { pending: "পৌঁছালে যোগ হবে", earned: "যোগ হয়েছে", void: "বাতিল" };
const METHOD_LABEL: Record<string, string> = {
  bkash: "বিকাশ",
  nagad: "নগদ",
  cash: "হাতে হাতে",
  bank: "ব্যাংক",
};

function AgentPage() {
  const { user } = useUser();
  const { data, isLoading } = useMyAgent(user?.id);
  const dash = data?.dash;

  if (!user)
    return (
      <Shell>
        <GuestPrompt text="এজেন্ট প্যানেল দেখতে লগইন করুন।" />
      </Shell>
    );
  if (isLoading) return <LoadingSpinner className="py-20" />;
  if (!dash)
    return (
      <Shell>
        <div className="rounded-2xl bg-card p-6 text-center ring-1 ring-border">
          <BadgePercent className="mx-auto h-10 w-10 text-muted-foreground/50" />
          <p className="mt-2 text-sm text-muted-foreground">
            আপনি এখনো স্টোরের এজেন্ট নন। এলাকার কৃষকদের কাছে পণ্য পৌঁছে দিয়ে কমিশন পেতে চাইলে আমাদের সাথে
            যোগাযোগ করুন।
          </p>
        </div>
      </Shell>
    );

  const link =
    typeof window !== "undefined" ? `${window.location.origin}/store?ref=${dash.agent.code}` : "";
  const balance = dash.earned - dash.paid;
  const share = async () => {
    const text = `কৃষক বন্ধু স্টোর থেকে ঔষধ ও সার অর্ডার করুন। আমার কোড: ${dash.agent.code}\n${link}`;
    if (navigator.share) {
      await navigator.share({ text }).catch(() => {});
    } else {
      await navigator.clipboard?.writeText(text).then(
        () => toast.success("লিংক কপি হয়েছে"),
        () => {},
      );
    }
  };

  return (
    <Shell>
      {!dash.agent.is_active && (
        <p className="rounded-2xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
          আপনার এজেন্ট কোড এখন বন্ধ আছে। নতুন অর্ডারে কোড কাজ করবে না।
        </p>
      )}

      <section className="rounded-2xl bg-gradient-to-br from-orange-50 to-amber-50 p-4 ring-1 ring-orange-200">
        <p className="text-xs font-bold text-orange-900">আপনার কোড</p>
        <div className="mt-1 flex items-center justify-between gap-2">
          <b className="text-3xl tracking-widest text-foreground">{dash.agent.code}</b>
          <button
            type="button"
            onClick={() =>
              navigator.clipboard?.writeText(dash.agent.code).then(
                () => toast.success("কোড কপি হয়েছে"),
                () => {},
              )
            }
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white ring-1 ring-orange-200"
            aria-label="কোড কপি করুন"
          >
            <Copy className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-1 text-sm text-orange-950">
          প্রতি অর্ডারে পণ্যের দামের {toBn(Number(dash.agent.commission_pct))}% কমিশন (ডেলিভারি চার্জ
          বাদে)। পণ্য কৃষকের হাতে পৌঁছালে যোগ হয়।
        </p>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={share}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-orange-600 text-sm font-bold text-white"
          >
            <Share2 className="h-4 w-4" /> কৃষকদের লিংক পাঠান
          </button>
          <Link
            to="/store"
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-white text-sm font-bold text-orange-800 ring-1 ring-orange-200"
          >
            <ShoppingCart className="h-4 w-4" /> কৃষকের হয়ে অর্ডার
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-3 gap-2">
        <Stat label="অপেক্ষায়" value={taka(dash.pending)} />
        <Stat label="মোট আয়" value={taka(dash.earned)} />
        <Stat label="পাওনা" value={taka(balance)} strong />
      </section>

      <section className="rounded-2xl bg-card p-4 ring-1 ring-border">
        <h2 className="font-bold">অর্ডার ({toBn(dash.orders.length)})</h2>
        {dash.orders.length === 0 ? (
          <p className="mt-1 text-sm text-muted-foreground">
            এখনো আপনার কোডে কোনো অর্ডার আসেনি। লিংকটি কৃষকদের পাঠান।
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {dash.orders.map((o) => (
              <li key={o.order_no} className="flex items-start justify-between gap-2 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-bold">
                    #{toBn(o.order_no)} · {o.customer_name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {o.district} ·{" "}
                    {new Date(o.created_at).toLocaleDateString("bn-BD", {
                      day: "numeric",
                      month: "short",
                    })}{" "}
                    · {ORDER_STATUS_LABEL[o.status]}
                    {o.by_me ? " · আপনি অর্ডার করেছেন" : ""}
                  </p>
                </div>
                <div className="shrink-0 whitespace-nowrap text-right">
                  <b
                    className={cn(
                      "block text-sm",
                      o.commission_status === "void" && "text-muted-foreground line-through",
                    )}
                  >
                    {taka(o.commission)}
                  </b>
                  <span
                    className={cn(
                      "text-[11px]",
                      o.commission_status === "earned"
                        ? "text-emerald-700"
                        : "text-muted-foreground",
                    )}
                  >
                    {o.commission_status ? COMMISSION_LABEL[o.commission_status] : ""}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {dash.payouts.length > 0 && (
        <section className="rounded-2xl bg-card p-4 ring-1 ring-border">
          <h2 className="font-bold">যা পেয়েছেন</h2>
          <ul className="mt-2 divide-y divide-border text-sm">
            {dash.payouts.map((p, i) => (
              <li key={i} className="flex justify-between gap-2 py-2">
                <span>
                  {new Date(p.created_at).toLocaleDateString("bn-BD", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}{" "}
                  · {METHOD_LABEL[p.method] ?? p.method}
                  {p.reference ? ` · ${p.reference}` : ""}
                </span>
                <b>{taka(p.amount)}</b>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-background pb-28">
      <PageHeader title="এজেন্ট প্যানেল" subtitle="আপনার কোড, অর্ডার ও কমিশন" backTo="/store" />
      <div className="mx-auto max-w-3xl space-y-3 px-4 pt-4">{children}</div>
    </main>
  );
}

function Stat({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div
      className={cn(
        "rounded-2xl p-3 text-center ring-1",
        strong ? "bg-primary text-primary-foreground ring-primary" : "bg-card ring-border",
      )}
    >
      <p
        className={cn(
          "text-[11px]",
          strong ? "text-primary-foreground/80" : "text-muted-foreground",
        )}
      >
        {label}
      </p>
      <p className="mt-0.5 text-base font-black">{value}</p>
    </div>
  );
}
