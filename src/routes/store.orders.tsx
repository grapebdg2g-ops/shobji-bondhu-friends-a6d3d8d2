import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { startOnlinePayment } from "@/lib/store-pay.functions";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PackageCheck, RotateCcw, Star, Truck } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/krishi/page-header";
import { GuestPrompt } from "@/components/krishi/guest-prompt";
import { LoadingSpinner } from "@/components/krishi/loading-spinner";
import { useUser } from "@/contexts/user-context";
import {
  ORDER_STATUS_LABEL,
  PAYMENT_LABEL,
  PAYMENT_STATUS_LABEL,
  cart,
  storeDb,
  taka,
  useStoreProducts,
  type OrderStatus,
  type StoreOrder,
} from "@/lib/store";
import { toBn } from "@/lib/bn";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/store/orders")({
  validateSearch: (s: Record<string, unknown>): { pay?: "ok" | "fail" | "cancel" } =>
    s.pay === "ok" || s.pay === "fail" || s.pay === "cancel" ? { pay: s.pay } : {},
  head: () => ({ meta: [{ title: "আমার অর্ডার — কৃষক বন্ধু স্টোর" }] }),
  component: OrdersPage,
});

const STEPS: OrderStatus[] = ["pending", "confirmed", "shipped", "delivered"];

function OrdersPage() {
  const { user } = useUser();
  const qc = useQueryClient();
  const { pay } = Route.useSearch();
  const navigate = useNavigate({ from: "/store/orders" });
  const [paying, setPaying] = useState<string | null>(null);
  useEffect(() => {
    if (!pay) return;
    if (pay === "ok") toast.success("টাকা পাওয়া গেছে। ধন্যবাদ!");
    else if (pay === "cancel") toast("পেমেন্ট বাতিল করেছেন। চাইলে আবার চেষ্টা করুন।");
    else toast.error("পেমেন্ট হয়নি। আবার চেষ্টা করুন বা অর্ডার বাতিল করুন।");
    qc.invalidateQueries({ queryKey: ["store", "orders"] });
    navigate({ search: {}, replace: true });
  }, [pay, qc, navigate]);
  const payNow = async (id: string) => {
    setPaying(id);
    const res = await startOnlinePayment({ data: { orderId: id } }).catch(() => null);
    if (res?.ok) {
      window.location.href = res.url;
      return;
    }
    setPaying(null);
    toast.error("পেমেন্ট পাতা খোলা যায়নি, একটু পরে চেষ্টা করুন");
  };
  const { data: products = [] } = useStoreProducts();
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["store", "orders", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await storeDb
        .from("store_orders")
        .select("*, store_order_items(name, pack_size, unit_price, qty, line_total, product_id)")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as (StoreOrder & {
        store_order_items: {
          name: string;
          pack_size: string;
          unit_price: number;
          qty: number;
          line_total: number;
          product_id: string | null;
        }[];
      })[];
    },
  });

  const cancel = async (id: string) => {
    const { error } = await storeDb.rpc("cancel_my_store_order", { p_order: id });
    if (error) toast.error("বাতিল করা যায়নি, অর্ডার হয়তো নিশ্চিত হয়ে গেছে");
    else {
      toast.success("অর্ডার বাতিল হয়েছে");
      qc.invalidateQueries({ queryKey: ["store", "orders"] });
    }
  };

  const reorder = (o: (typeof orders)[number]) => {
    let n = 0;
    for (const it of o.store_order_items)
      if (it.product_id && products.some((p) => p.id === it.product_id && p.stock > 0)) {
        cart.add(it.product_id, it.qty, "reorder");
        n++;
      }
    if (n) toast.success(`${toBn(n)}টি পণ্য কার্টে যোগ হয়েছে`);
    else toast.error("এই পণ্যগুলো এখন স্টকে নেই");
  };

  return (
    <main className="min-h-screen bg-background pb-28">
      <PageHeader
        title="আমার অর্ডার"
        backTo="/store"
        icon={<PackageCheck className="h-6 w-6 shrink-0" />}
      />
      <div className="mx-auto max-w-3xl space-y-3 px-4 pt-4">
        {!user ? (
          <GuestPrompt text="আপনার অর্ডার দেখতে লগইন করুন।" />
        ) : isLoading ? (
          <LoadingSpinner />
        ) : orders.length === 0 ? (
          <div className="rounded-2xl bg-card p-8 text-center ring-1 ring-border">
            <p className="text-sm text-muted-foreground">এখনো কোনো অর্ডার নেই।</p>
            <Link
              to="/store"
              className="mt-3 inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground"
            >
              স্টোরে যান
            </Link>
          </div>
        ) : (
          orders.map((o) => {
            const step = STEPS.indexOf(o.status);
            return (
              <article key={o.id} className="rounded-2xl bg-card p-4 ring-1 ring-border">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-bold">অর্ডার #{toBn(o.order_no)}</h2>
                    <p className="text-xs text-muted-foreground">
                      {new Date(o.created_at).toLocaleDateString("bn-BD", {
                        day: "numeric",
                        month: "long",
                      })}{" "}
                      · {PAYMENT_LABEL[o.payment_method]}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-bold",
                      o.status === "cancelled"
                        ? "bg-red-50 text-red-700"
                        : o.status === "delivered"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-orange-50 text-orange-800",
                    )}
                  >
                    {ORDER_STATUS_LABEL[o.status]}
                  </span>
                </div>

                {o.status !== "cancelled" && (
                  <ol className="mt-3 grid grid-cols-4 gap-1" aria-label="অর্ডারের ধাপ">
                    {STEPS.map((s, i) => (
                      <li key={s} className="text-center">
                        <span
                          className={cn(
                            "block h-1.5 rounded-full",
                            i <= step ? "bg-primary" : "bg-muted",
                          )}
                        />
                        <span
                          className={cn(
                            "mt-1 block text-[11px]",
                            i <= step ? "font-bold text-foreground" : "text-muted-foreground",
                          )}
                        >
                          {ORDER_STATUS_LABEL[s]}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}

                <ul className="mt-3 space-y-0.5 text-sm">
                  {o.store_order_items.map((it, i) => (
                    <li key={i} className="flex justify-between gap-2">
                      <span className="min-w-0 truncate">
                        {it.name} ({it.pack_size}) × {toBn(it.qty)}
                      </span>
                      <span className="whitespace-nowrap">{taka(it.line_total)}</span>
                    </li>
                  ))}
                  {(o.discount ?? 0) > 0 && (
                    <li className="flex justify-between gap-2 text-emerald-700">
                      <span>{o.discount_note?.includes("kit") ? "কিট ছাড়" : "Pro সদস্য ছাড়"}</span>
                      <span>-{taka(o.discount ?? 0)}</span>
                    </li>
                  )}
                  <li className="flex justify-between gap-2 text-muted-foreground">
                    <span>ডেলিভারি</span>
                    <span>{o.delivery_fee ? taka(o.delivery_fee) : "ফ্রি"}</span>
                  </li>
                  <li className="flex justify-between gap-2 border-t border-border pt-1 font-bold">
                    <span>মোট</span>
                    <span>{taka(o.total)}</span>
                  </li>
                </ul>

                {o.payment_method !== "cod" && (
                  <p
                    className={cn(
                      "mt-2 text-xs",
                      o.payment_status === "rejected"
                        ? "font-bold text-red-700"
                        : "text-muted-foreground",
                    )}
                  >
                    {o.trx_id ? `TrxID ${o.trx_id} · ` : ""}
                    {PAYMENT_STATUS_LABEL[o.payment_status]}
                  </p>
                )}
                {o.tracking && (
                  <p className="mt-2 flex items-center gap-1.5 text-sm">
                    <Truck className="h-4 w-4 text-primary" /> কুরিয়ার: {o.tracking}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap gap-2">
                  {o.status === "pending" &&
                    o.payment_method === "online" &&
                    o.payment_status === "awaiting" && (
                      <button
                        type="button"
                        disabled={paying === o.id}
                        onClick={() => payNow(o.id)}
                        className="min-h-10 rounded-full bg-orange-600 px-4 text-sm font-bold text-white disabled:opacity-60"
                      >
                        {paying === o.id ? "খুলছে..." : `এখন টাকা দিন · ${taka(o.total)}`}
                      </button>
                    )}
                  {o.status === "pending" && (
                    <button
                      type="button"
                      onClick={() => cancel(o.id)}
                      className="min-h-10 rounded-full px-4 text-sm font-bold text-red-700 ring-1 ring-red-200"
                    >
                      বাতিল করুন
                    </button>
                  )}
                  {o.status === "delivered" && o.store_order_items[0]?.product_id && (
                    <Link
                      to="/store/p/$productId"
                      params={{ productId: o.store_order_items[0].product_id }}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-sm font-bold text-amber-800 ring-1 ring-amber-200"
                    >
                      <Star className="h-4 w-4" /> রিভিউ দিন
                    </Link>
                  )}
                  {(o.status === "delivered" || o.status === "cancelled") && (
                    <button
                      type="button"
                      onClick={() => reorder(o)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-secondary px-4 text-sm font-bold text-primary"
                    >
                      <RotateCcw className="h-4 w-4" /> আবার অর্ডার
                    </button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>
    </main>
  );
}
