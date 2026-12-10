import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Pencil, Phone, Search, X, ImagePlus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useUser } from "@/contexts/user-context";
import { getOnlinePayAvailable } from "@/lib/store-pay.functions";
import { uploadOptimizedImage } from "@/lib/upload-image";
import { ProductThumb } from "@/components/store/product-thumb";
import { AdminAgents, AdminKits, AdminOffer, AdminReports } from "@/components/store/admin-extras";
import {
  ORDER_STATUS_LABEL,
  PAYMENT_LABEL,
  PAYMENT_STATUS_LABEL,
  PRODUCT_COLUMNS,
  storeDb,
  taka,
  useStoreSettings,
  type DeliveryZone,
  type OrderStatus,
  type PaymentStatus,
  type StoreOrder,
  type StoreProduct,
  type StoreSettings,
} from "@/lib/store";
import {
  BLOCKED_TAGS,
  STORE_CATEGORIES,
  STORE_SURFACES,
  STORE_TAGS,
  tagLabel,
  type StoreCategory,
  type StoreSurface,
} from "@/lib/store-tags";
import { toBn } from "@/lib/bn";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/store")({ component: AdminStorePage });

type Tab = "orders" | "products" | "kits" | "agents" | "offer" | "reports" | "settings";

function AdminStorePage() {
  const [tab, setTab] = useState<Tab>("orders");
  return (
    <div className="space-y-4">
      <div className="flex gap-1 overflow-x-auto rounded-xl bg-white p-1 ring-1 ring-gray-200">
        {(
          [
            ["orders", "অর্ডার"],
            ["products", "পণ্য"],
            ["kits", "কিট"],
            ["agents", "এজেন্ট"],
            ["offer", "অফার পাঠান"],
            ["reports", "রিপোর্ট"],
            ["settings", "সেটিংস ও ডেলিভারি"],
          ] as [Tab, string][]
        ).map(([k, l]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={cn(
              "min-h-10 flex-1 whitespace-nowrap rounded-lg px-3 text-sm font-bold",
              tab === k ? "bg-purple-600 text-white" : "text-gray-600 hover:bg-gray-50",
            )}
          >
            {l}
          </button>
        ))}
      </div>
      {tab === "orders" && <OrdersTab />}
      {tab === "products" && <ProductsTab />}
      {tab === "kits" && <AdminKits />}
      {tab === "agents" && <AdminAgents />}
      {tab === "offer" && <AdminOffer />}
      {tab === "reports" && <AdminReports />}
      {tab === "settings" && <SettingsTab />}
    </div>
  );
}

// ── Orders ───────────────────────────────────────────────────────────────────
function OrdersTab() {
  const [filter, setFilter] = useState<OrderStatus | "open" | "all">("open");
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["admin", "store", "orders"],
    queryFn: async () => {
      const { data, error } = await storeDb
        .from("store_orders")
        .select("*, store_order_items(name, pack_size, unit_price, qty, line_total)")
        .order("created_at", { ascending: false })
        .limit(300);
      if (error) throw error;
      return (data ?? []) as StoreOrder[];
    },
  });
  const shown = orders.filter((o) =>
    filter === "all"
      ? true
      : filter === "open"
        ? ["pending", "confirmed", "shipped"].includes(o.status)
        : o.status === filter,
  );
  const stats = useMemo(() => {
    const month = new Date();
    const inMonth = orders.filter((o) => {
      const d = new Date(o.created_at);
      return (
        d.getMonth() === month.getMonth() &&
        d.getFullYear() === month.getFullYear() &&
        o.status !== "cancelled"
      );
    });
    const bySource = new Map<string, number>();
    for (const o of inMonth)
      bySource.set(o.source ?? "store", (bySource.get(o.source ?? "store") ?? 0) + 1);
    return {
      pending: orders.filter((o) => o.status === "pending").length,
      trx: orders.filter((o) => o.payment_status === "submitted" && o.status !== "cancelled")
        .length,
      monthOrders: inMonth.length,
      monthSales: inMonth.filter((o) => o.status === "delivered").reduce((s, o) => s + o.total, 0),
      bySource: [...bySource.entries()].sort((a, b) => b[1] - a[1]),
    };
  }, [orders]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="নতুন অর্ডার" value={toBn(stats.pending)} />
        <Stat label="TrxID যাচাই বাকি" value={toBn(stats.trx)} />
        <Stat label="এই মাসে অর্ডার" value={toBn(stats.monthOrders)} />
        <Stat label="এই মাসে বিক্রি (পৌঁছানো)" value={taka(stats.monthSales)} />
      </div>
      {stats.bySource.length > 0 && (
        <p className="text-xs text-gray-500">
          এই মাসে কোথা থেকে অর্ডার এল:{" "}
          {stats.bySource.map(([s, n]) => `${SOURCE_LABEL[s] ?? s} ${toBn(n)}`).join(" · ")}
        </p>
      )}
      <div className="flex flex-wrap gap-1.5">
        {(
          ["open", "pending", "confirmed", "shipped", "delivered", "cancelled", "all"] as const
        ).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={cn(
              "min-h-9 rounded-full px-3 text-xs font-bold ring-1",
              filter === f
                ? "bg-purple-600 text-white ring-purple-600"
                : "bg-white text-gray-700 ring-gray-200",
            )}
          >
            {f === "open" ? "চলমান" : f === "all" ? "সব" : ORDER_STATUS_LABEL[f]}
          </button>
        ))}
      </div>
      {isLoading ? (
        <p className="text-sm text-gray-500">লোড হচ্ছে…</p>
      ) : shown.length === 0 ? (
        <p className="rounded-xl bg-white p-6 text-center text-sm text-gray-400 ring-1 ring-gray-200">
          কোনো অর্ডার নেই
        </p>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {shown.map((o) => (
            <OrderCard key={o.id} o={o} />
          ))}
        </div>
      )}
    </div>
  );
}

const SOURCE_LABEL: Record<string, string> = {
  store: "সরাসরি স্টোর",
  reorder: "আবার অর্ডার",
  kit: "মৌসুমের কিট",
  ...STORE_SURFACES,
};

function OrderCard({ o }: { o: StoreOrder }) {
  const qc = useQueryClient();
  const [status, setStatus] = useState<OrderStatus>(o.status);
  const [pay, setPay] = useState<PaymentStatus>(o.payment_status);
  const [tracking, setTracking] = useState(o.tracking ?? "");
  const [note, setNote] = useState(o.admin_note ?? "");
  const dirty =
    status !== o.status ||
    pay !== o.payment_status ||
    tracking !== (o.tracking ?? "") ||
    note !== (o.admin_note ?? "");
  const save = useMutation({
    mutationFn: async () => {
      const { error } = await storeDb.rpc("admin_update_store_order", {
        p_order: o.id,
        p_status: status,
        p_payment_status: pay,
        p_tracking: tracking,
        p_note: note,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("অর্ডার আপডেট হয়েছে, কৃষক নোটিফিকেশন পাবেন");
      qc.invalidateQueries({ queryKey: ["admin", "store"] });
      qc.invalidateQueries({ queryKey: ["store", "products"] });
    },
    onError: (e: Error) =>
      toast.error(
        /out of stock: (.+)/.test(e.message)
          ? `স্টক নেই: ${/out of stock: (.+)/.exec(e.message)![1]}`
          : e.message,
      ),
  });
  const closed = o.status === "delivered" || o.status === "cancelled";

  return (
    <article className="space-y-2 rounded-xl bg-white p-4 text-sm ring-1 ring-gray-200">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-bold">
            #{toBn(o.order_no)} · {o.customer_name}
          </h3>
          <p className="text-xs text-gray-500">
            {new Date(o.created_at).toLocaleString("bn-BD", {
              day: "numeric",
              month: "short",
              hour: "numeric",
              minute: "2-digit",
            })}
            {o.source ? ` · ${SOURCE_LABEL[o.source] ?? o.source}` : ""}
          </p>
        </div>
        <b className="whitespace-nowrap">{taka(o.total)}</b>
      </div>
      <p>
        <a
          href={`tel:${o.phone}`}
          className="inline-flex items-center gap-1 font-bold text-purple-700"
        >
          <Phone className="h-3.5 w-3.5" /> {o.phone}
        </a>
        <br />
        {o.address}, {o.upazila ? `${o.upazila}, ` : ""}
        {o.district}
        {o.note && <span className="block text-xs text-gray-500">নোট: {o.note}</span>}
      </p>
      <ul className="rounded-lg bg-gray-50 p-2 text-xs">
        {o.store_order_items?.map((it, i) => (
          <li key={i} className="flex justify-between gap-2">
            <span>
              {it.name} ({it.pack_size}) × {toBn(it.qty)}
            </span>
            <span>{taka(it.line_total)}</span>
          </li>
        ))}
        {(o.discount ?? 0) > 0 && (
          <li className="flex justify-between gap-2 text-emerald-700">
            <span>ছাড় ({o.discount_note?.includes("kit") ? "কিট" : "Pro"})</span>
            <span>-{taka(o.discount ?? 0)}</span>
          </li>
        )}
        <li className="flex justify-between gap-2 text-gray-500">
          <span>ডেলিভারি</span>
          <span>{taka(o.delivery_fee)}</span>
        </li>
      </ul>
      <p className="text-xs">
        <b>{PAYMENT_LABEL[o.payment_method]}</b>
        {o.trx_id && (
          <>
            {" "}
            · TrxID <code className="rounded bg-yellow-50 px-1 font-bold">{o.trx_id}</code>
            {o.payer_phone ? ` · পাঠানো ${o.payer_phone} থেকে` : ""}
          </>
        )}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs">
          অবস্থা
          <select
            value={status}
            disabled={closed}
            onChange={(e) => setStatus(e.target.value as OrderStatus)}
            className="mt-0.5 h-10 w-full rounded-lg border border-gray-300 bg-white px-2 text-sm"
          >
            {(Object.keys(ORDER_STATUS_LABEL) as OrderStatus[]).map((s) => (
              <option key={s} value={s}>
                {ORDER_STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs">
          টাকা
          <select
            value={pay}
            onChange={(e) => setPay(e.target.value as PaymentStatus)}
            className="mt-0.5 h-10 w-full rounded-lg border border-gray-300 bg-white px-2 text-sm"
          >
            {(Object.keys(PAYMENT_STATUS_LABEL) as PaymentStatus[]).map((s) => (
              <option key={s} value={s}>
                {PAYMENT_STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <Input
        value={tracking}
        onChange={(e) => setTracking(e.target.value)}
        placeholder="কুরিয়ার ও ট্র্যাকিং নম্বর"
      />
      <Input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="নিজের নোট (কৃষক দেখবেন না)"
      />
      <div className="flex justify-end">
        <Button size="sm" disabled={!dirty || save.isPending} onClick={() => save.mutate()}>
          সেভ করুন
        </Button>
      </div>
    </article>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white p-3 ring-1 ring-gray-200">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-xl font-bold">{value}</p>
    </div>
  );
}

// ── Products ─────────────────────────────────────────────────────────────────
type Draft = Omit<StoreProduct, "id"> & { id?: string };
const EMPTY_DRAFT: Draft = {
  name: "",
  brand: null,
  category: "fungicide",
  pack_size: "",
  pack_grams: null,
  price: 0,
  mrp: null,
  stock: 0,
  image_url: null,
  description: "",
  ingredient_ids: [],
  ingredient_label: null,
  crops: [],
  dae_reg_no: null,
  phi_days: null,
  is_active: true,
  pin: 0,
  reorder_days: null,
  low_stock_at: 5,
};

function ProductsTab() {
  const [editing, setEditing] = useState<Draft | null>(null);
  const [q, setQ] = useState("");
  const { data: products = [] } = useQuery({
    queryKey: ["admin", "store", "products"],
    queryFn: async () => {
      const { data, error } = await storeDb
        .from("store_products")
        .select(PRODUCT_COLUMNS)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as StoreProduct[];
    },
  });
  const shown = products.filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="পণ্য খুঁজুন"
            className="pl-9"
          />
        </div>
        <Button onClick={() => setEditing({ ...EMPTY_DRAFT })}>
          <Plus className="h-4 w-4" /> নতুন পণ্য
        </Button>
      </div>
      <p className="text-xs text-gray-500">
        প্রতিটা পণ্যে উপাদান বেছে দিন। অ্যাপ যেখানে এই উপাদানের পরামর্শ দেয়, সেখানে পণ্যটি দেখাবে। এক
        প্যাকের ওজন (গ্রাম) দিলে সার ক্যালকুলেটর নিজেই প্যাক গুনে দেবে।
      </p>
      <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-gray-200">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-xs text-gray-600">
            <tr>
              <th className="px-3 py-2 text-left">পণ্য</th>
              <th className="px-3 py-2 text-left">উপাদান</th>
              <th className="px-3 py-2 text-right">দাম</th>
              <th className="px-3 py-2 text-right">স্টক</th>
              <th className="px-3 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((p) => (
              <tr
                key={p.id}
                className={cn("border-t border-gray-100", !p.is_active && "opacity-50")}
              >
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <ProductThumb
                      src={p.image_url}
                      category={p.category}
                      alt=""
                      className="h-10 w-10 shrink-0 rounded-lg"
                    />
                    <span>
                      <b className="block">{p.name}</b>
                      <span className="text-xs text-gray-500">
                        {p.pack_size} · {STORE_CATEGORIES[p.category]}
                        {p.pin ? " · পিন" : ""}
                        {!p.is_active ? " · বন্ধ" : ""}
                      </span>
                    </span>
                  </div>
                </td>
                <td className="px-3 py-2 text-xs">
                  {p.ingredient_ids.map(tagLabel).join(" + ") || (
                    <span className="text-red-600">নেই</span>
                  )}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right">{taka(p.price)}</td>
                <td
                  className={cn("px-3 py-2 text-right", p.stock === 0 && "font-bold text-red-600")}
                >
                  {toBn(p.stock)}
                </td>
                <td className="px-3 py-2 text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditing({ ...p })}
                    aria-label={`${p.name} বদলান`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                </td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-gray-400">
                  এখনো কোনো পণ্য নেই। "নতুন পণ্য" চাপুন।
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {editing && <ProductDialog draft={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function ProductDialog({ draft, onClose }: { draft: Draft; onClose: () => void }) {
  const { user } = useUser();
  const qc = useQueryClient();
  const [d, setD] = useState<Draft>(draft);
  const { data: storeSettings } = useStoreSettings();
  const hasExtras = storeSettings?.pro_discount_pct !== undefined;
  const [tagQ, setTagQ] = useState("");
  const [uploading, setUploading] = useState(false);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const num = (v: string) =>
    v.trim() === "" ? null : Number(v.replace(/[০-৯]/g, (c) => String("০১২৩৪৫৬৭৮৯".indexOf(c))));

  const tagOptions = STORE_TAGS.filter(
    (t) =>
      !BLOCKED_TAGS.has(t.id) &&
      !d.ingredient_ids.includes(t.id) &&
      (!tagQ || t.aliases.some((a) => a.toLowerCase().includes(tagQ.toLowerCase()))),
  ).slice(0, 12);

  const save = useMutation({
    mutationFn: async () => {
      if (d.name.trim().length < 2) throw new Error("নাম লিখুন");
      if (!d.pack_size.trim()) throw new Error("প্যাক সাইজ লিখুন (যেমন ৫০০ গ্রাম)");
      if (!(d.price > 0)) throw new Error("দাম লিখুন");
      if (d.mrp !== null && d.mrp < d.price) throw new Error("MRP দামের চেয়ে কম হতে পারে না");
      const row = {
        name: d.name.trim(),
        brand: d.brand?.trim() || null,
        category: d.category,
        pack_size: d.pack_size.trim(),
        pack_grams: d.pack_grams || null,
        price: Math.round(d.price),
        mrp: d.mrp ? Math.round(d.mrp) : null,
        stock: Math.max(0, Math.round(d.stock || 0)),
        image_url: d.image_url,
        description: d.description.trim(),
        ingredient_ids: d.ingredient_ids,
        ingredient_label: d.ingredient_label?.trim() || null,
        crops: d.crops,
        dae_reg_no: d.dae_reg_no?.trim() || null,
        phi_days: d.phi_days ?? null,
        is_active: d.is_active,
        pin: d.pin || 0,
        // drizzle 0037 columns: only sent once it is applied, so saving keeps working before
        ...(hasExtras
          ? {
              reorder_days: d.reorder_days || null,
              low_stock_at: Math.max(0, d.low_stock_at ?? 5),
            }
          : {}),
      };
      const { error } = d.id
        ? await storeDb.from("store_products").update(row).eq("id", d.id)
        : await storeDb.from("store_products").insert(row);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("পণ্য সেভ হয়েছে");
      qc.invalidateQueries({ queryKey: ["admin", "store", "products"] });
      qc.invalidateQueries({ queryKey: ["store"] });
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const upload = async (file: File | undefined) => {
    if (!file || !user) return;
    setUploading(true);
    try {
      const url = await uploadOptimizedImage({
        file,
        userId: user.id,
        bucket: "feed-images",
        prefix: "store",
        type: "post",
      });
      set("image_url", url);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{d.id ? "পণ্য বদলান" : "নতুন পণ্য"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm">
          <div className="flex items-center gap-3">
            <ProductThumb
              src={d.image_url}
              category={d.category}
              alt=""
              className="h-20 w-20 shrink-0 rounded-xl ring-1 ring-gray-200"
            />
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-3 font-bold text-purple-700 ring-1 ring-purple-200">
              <ImagePlus className="h-4 w-4" /> {uploading ? "আপলোড হচ্ছে…" : "ছবি দিন"}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => upload(e.target.files?.[0])}
              />
            </label>
            {d.image_url && (
              <button
                type="button"
                className="text-xs text-gray-500"
                onClick={() => set("image_url", null)}
              >
                <Trash2 className="inline h-3.5 w-3.5" /> সরান
              </button>
            )}
          </div>
          <F label="নাম *">
            <Input
              value={d.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="যেমন ম্যানকোজেব ৮০ WP"
            />
          </F>
          <div className="grid grid-cols-2 gap-2">
            <F label="ক্যাটাগরি">
              <select
                value={d.category}
                onChange={(e) => set("category", e.target.value as StoreCategory)}
                className="h-10 w-full rounded-md border border-input bg-background px-2"
              >
                {(Object.keys(STORE_CATEGORIES) as StoreCategory[]).map((c) => (
                  <option key={c} value={c}>
                    {STORE_CATEGORIES[c]}
                  </option>
                ))}
              </select>
            </F>
            <F label="ব্র্যান্ড / কোম্পানি">
              <Input value={d.brand ?? ""} onChange={(e) => set("brand", e.target.value)} />
            </F>
            <F label="প্যাক সাইজ *">
              <Input
                value={d.pack_size}
                onChange={(e) => set("pack_size", e.target.value)}
                placeholder="৫০০ গ্রাম"
              />
            </F>
            <F label="এক প্যাকে কত গ্রাম/মিলি">
              <Input
                inputMode="decimal"
                value={d.pack_grams ?? ""}
                onChange={(e) => set("pack_grams", num(e.target.value))}
                placeholder="500"
              />
            </F>
            <F label="দাম (৳) *">
              <Input
                inputMode="numeric"
                value={d.price || ""}
                onChange={(e) => set("price", num(e.target.value) ?? 0)}
              />
            </F>
            <F label="MRP (৳)">
              <Input
                inputMode="numeric"
                value={d.mrp ?? ""}
                onChange={(e) => set("mrp", num(e.target.value))}
              />
            </F>
            <F label="স্টক (কয়টা)">
              <Input
                inputMode="numeric"
                value={d.stock || ""}
                onChange={(e) => set("stock", num(e.target.value) ?? 0)}
              />
            </F>
            <F label="পিন (বড় সংখ্যা আগে)">
              <Input
                inputMode="numeric"
                value={d.pin || ""}
                onChange={(e) => set("pin", num(e.target.value) ?? 0)}
              />
            </F>
          </div>

          <F label="উপাদান (এটাই পরামর্শের সাথে মেলে) *">
            <div className="flex flex-wrap gap-1.5">
              {d.ingredient_ids.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-1 text-xs font-bold text-orange-800"
                >
                  {tagLabel(t)}
                  <button
                    type="button"
                    aria-label={`${tagLabel(t)} সরান`}
                    onClick={() =>
                      set(
                        "ingredient_ids",
                        d.ingredient_ids.filter((x) => x !== t),
                      )
                    }
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            {d.ingredient_ids.length < 6 && (
              <>
                <Input
                  className="mt-1.5"
                  value={tagQ}
                  onChange={(e) => setTagQ(e.target.value)}
                  placeholder="উপাদান খুঁজুন: ম্যানকো, বোরন, জিংক…"
                />
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {tagOptions.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        set("ingredient_ids", [...d.ingredient_ids, t.id]);
                        setTagQ("");
                      }}
                      className="min-h-8 rounded-full bg-gray-100 px-2.5 text-xs hover:bg-gray-200"
                    >
                      + {t.label}
                    </button>
                  ))}
                </div>
              </>
            )}
            <p className="mt-1 text-xs text-gray-500">
              মিশ্রণ হলে দুটোই দিন (যেমন মেটালাক্সিল + ম্যানকোজেব)।
            </p>
          </F>
          <F label="উপাদানের লেখা (যেমন ম্যানকোজেব ৮০% WP)">
            <Input
              value={d.ingredient_label ?? ""}
              onChange={(e) => set("ingredient_label", e.target.value)}
            />
          </F>
          <div className="grid grid-cols-2 gap-2">
            <F label="DAE নিবন্ধন নম্বর">
              <Input
                value={d.dae_reg_no ?? ""}
                onChange={(e) => set("dae_reg_no", e.target.value)}
              />
            </F>
            <F label="ফসল তোলার কত দিন আগে বন্ধ">
              <Input
                inputMode="numeric"
                value={d.phi_days ?? ""}
                onChange={(e) => set("phi_days", num(e.target.value))}
              />
            </F>
          </div>
          {hasExtras && (
            <div className="grid grid-cols-2 gap-2">
              <F label="কত দিন পর আবার লাগে (রিমাইন্ডার)">
                <Input
                  inputMode="numeric"
                  placeholder="যেমন ৩০, খালি = বন্ধ"
                  value={d.reorder_days ?? ""}
                  onChange={(e) => set("reorder_days", num(e.target.value))}
                />
              </F>
              <F label="স্টক কতয় নামলে সতর্কতা">
                <Input
                  inputMode="numeric"
                  value={d.low_stock_at ?? 5}
                  onChange={(e) => set("low_stock_at", num(e.target.value) ?? 0)}
                />
              </F>
            </div>
          )}
          <F label="বিবরণ">
            <textarea
              value={d.description}
              onChange={(e) => set("description", e.target.value)}
              rows={3}
              className="w-full rounded-md border border-input bg-background p-2 text-base"
            />
          </F>
          <label className="flex items-center justify-between gap-3 rounded-lg bg-gray-50 p-3">
            <span>দোকানে দেখাও (চালু)</span>
            <Switch checked={d.is_active} onCheckedChange={(v) => set("is_active", v)} />
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            বাতিল
          </Button>
          <Button disabled={save.isPending || uploading} onClick={() => save.mutate()}>
            সেভ করুন
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-xs font-bold text-gray-600">{label}</p>
      {children}
    </div>
  );
}

// ── Settings & delivery ──────────────────────────────────────────────────────
function SettingsTab() {
  const qc = useQueryClient();
  const { data: settings } = useQuery({
    queryKey: ["admin", "store", "settings"],
    queryFn: async () => {
      const { data, error } = await storeDb.from("store_settings").select("*").eq("id", 1).single();
      if (error) throw error;
      return data as StoreSettings;
    },
  });
  const { data: zones = [] } = useQuery({
    queryKey: ["admin", "store", "zones"],
    queryFn: async () => {
      const { data } = await storeDb.from("store_delivery_zones").select("*").order("district");
      return (data ?? []) as DeliveryZone[];
    },
  });
  const [s, setS] = useState<StoreSettings | null>(null);
  useEffect(() => {
    if (settings) setS(settings);
  }, [settings]);
  const [zd, setZd] = useState("");
  const [zf, setZf] = useState("");
  const [zdays, setZdays] = useState("");

  const save = useMutation({
    mutationFn: async () => {
      if (!s) return;
      const phone = (v: string | null) => (v && v.trim() ? v.trim() : null);
      const { error } = await storeDb
        .from("store_settings")
        .update({
          is_open: s.is_open,
          default_delivery_fee: Math.round(s.default_delivery_fee || 0),
          free_delivery_over: s.free_delivery_over || null,
          cod_enabled: s.cod_enabled,
          bkash_number: phone(s.bkash_number),
          nagad_number: phone(s.nagad_number),
          support_phone: phone(s.support_phone),
          surfaces: s.surfaces ?? {},
          ...(s.online_pay_enabled !== undefined
            ? { online_pay_enabled: s.online_pay_enabled }
            : {}),
          ...(s.pro_discount_pct !== undefined
            ? {
                pro_discount_pct: Math.min(30, Math.max(0, Math.round(s.pro_discount_pct || 0))),
                pro_free_delivery: !!s.pro_free_delivery,
              }
            : {}),
        })
        .eq("id", 1);
      if (error)
        throw new Error(
          /check/.test(error.message) ? "মোবাইল নম্বর 01XXXXXXXXX আকারে দিন" : error.message,
        );
    },
    onSuccess: () => {
      toast.success("সেটিংস সেভ হয়েছে");
      qc.invalidateQueries({ queryKey: ["admin", "store"] });
      qc.invalidateQueries({ queryKey: ["store"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const zone = useMutation({
    mutationFn: async (op: { add?: DeliveryZone; remove?: string }) => {
      const { error } = op.add
        ? await storeDb.from("store_delivery_zones").upsert(op.add)
        : await storeDb.from("store_delivery_zones").delete().eq("district", op.remove!);
      if (error) throw error;
    },
    onSuccess: () => {
      setZd("");
      setZf("");
      setZdays("");
      qc.invalidateQueries({ queryKey: ["admin", "store", "zones"] });
      qc.invalidateQueries({ queryKey: ["store", "zones"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!s) return <p className="text-sm text-gray-500">লোড হচ্ছে…</p>;
  const up = <K extends keyof StoreSettings>(k: K, v: StoreSettings[K]) => setS({ ...s, [k]: v });

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="space-y-3 rounded-xl bg-white p-4 ring-1 ring-gray-200">
        <h3 className="font-bold">দোকান ও টাকা নেওয়া</h3>
        <Toggle label="অর্ডার নেওয়া চালু" checked={s.is_open} onChange={(v) => up("is_open", v)} />
        <Toggle
          label="পণ্য হাতে পেয়ে টাকা (COD)"
          checked={s.cod_enabled}
          onChange={(v) => up("cod_enabled", v)}
        />
        <F label="বিকাশ নম্বর (খালি রাখলে বিকাশ বন্ধ)">
          <Input
            value={s.bkash_number ?? ""}
            onChange={(e) => up("bkash_number", e.target.value)}
            inputMode="tel"
            placeholder="01XXXXXXXXX"
          />
        </F>
        <F label="নগদ নম্বর (খালি রাখলে নগদ বন্ধ)">
          <Input
            value={s.nagad_number ?? ""}
            onChange={(e) => up("nagad_number", e.target.value)}
            inputMode="tel"
            placeholder="01XXXXXXXXX"
          />
        </F>
        <F label="সাপোর্ট নম্বর">
          <Input
            value={s.support_phone ?? ""}
            onChange={(e) => up("support_phone", e.target.value)}
            inputMode="tel"
          />
        </F>
        <div className="grid grid-cols-2 gap-2">
          <F label="সাধারণ ডেলিভারি চার্জ (৳)">
            <Input
              inputMode="numeric"
              value={s.default_delivery_fee}
              onChange={(e) => up("default_delivery_fee", Number(e.target.value) || 0)}
            />
          </F>
          <F label="কত টাকার বেশি হলে ফ্রি">
            <Input
              inputMode="numeric"
              value={s.free_delivery_over ?? ""}
              onChange={(e) => up("free_delivery_over", Number(e.target.value) || null)}
            />
          </F>
        </div>
      </section>

      {s.online_pay_enabled !== undefined && <OnlinePayToggle s={s} up={up} />}

      {s.pro_discount_pct !== undefined && (
        <section className="space-y-3 rounded-xl bg-white p-4 ring-1 ring-gray-200">
          <h3 className="font-bold">Pro সদস্যদের সুবিধা</h3>
          <p className="text-xs text-gray-500">
            কিটের ছাড় আর Pro ছাড়ের মধ্যে যেটা বেশি, সেটাই পাবে (দুটো একসাথে নয়)।
          </p>
          <F label="Pro ছাড় (%) · ০ থেকে ৩০">
            <Input
              inputMode="numeric"
              value={s.pro_discount_pct ?? 0}
              onChange={(e) => up("pro_discount_pct", Number(e.target.value) || 0)}
            />
          </F>
          <Toggle
            label="Pro সদস্যদের ডেলিভারি ফ্রি"
            checked={!!s.pro_free_delivery}
            onChange={(v) => up("pro_free_delivery", v)}
          />
        </section>
      )}

      <section className="space-y-3 rounded-xl bg-white p-4 ring-1 ring-gray-200">
        <h3 className="font-bold">কোথায় পণ্য দেখাবে</h3>
        <p className="text-xs text-gray-500">
          বন্ধ করলে সেই জায়গায় "আমাদের স্টোরে পাওয়া যায়" কার্ড আসবে না। পরামর্শ বদলায় না।
        </p>
        {(Object.keys(STORE_SURFACES) as StoreSurface[]).map((k) => (
          <Toggle
            key={k}
            label={STORE_SURFACES[k]}
            checked={s.surfaces?.[k] !== false}
            onChange={(v) => up("surfaces", { ...(s.surfaces ?? {}), [k]: v })}
          />
        ))}
      </section>

      <div className="lg:col-span-2 flex justify-end">
        <Button disabled={save.isPending} onClick={() => save.mutate()}>
          সেটিংস সেভ করুন
        </Button>
      </div>

      <section className="space-y-3 rounded-xl bg-white p-4 ring-1 ring-gray-200 lg:col-span-2">
        <h3 className="font-bold">জেলাভিত্তিক ডেলিভারি চার্জ</h3>
        <p className="text-xs text-gray-500">তালিকায় না থাকা জেলায় সাধারণ চার্জ লাগবে।</p>
        <div className="flex flex-wrap gap-2">
          <Input
            className="w-36"
            value={zd}
            onChange={(e) => setZd(e.target.value)}
            placeholder="জেলা (যেমন যশোর)"
          />
          <Input
            className="w-28"
            inputMode="numeric"
            value={zf}
            onChange={(e) => setZf(e.target.value)}
            placeholder="চার্জ ৳"
          />
          <Input
            className="w-36"
            value={zdays}
            onChange={(e) => setZdays(e.target.value)}
            placeholder="সময় (২-৩ দিন)"
          />
          <Button
            variant="outline"
            disabled={!zd.trim() || zf === ""}
            onClick={() =>
              zone.mutate({
                add: {
                  district: zd.trim(),
                  fee: Number(zf) || 0,
                  days: zdays.trim() || null,
                  cod_enabled: true,
                  is_active: true,
                },
              })
            }
          >
            <Plus className="h-4 w-4" /> যোগ
          </Button>
        </div>
        <ul className="divide-y divide-gray-100 text-sm">
          {zones.map((z) => (
            <li key={z.district} className="flex items-center justify-between gap-2 py-2">
              <span>
                <b>{z.district}</b> · {taka(z.fee)}
                {z.days ? ` · ${z.days}` : ""}
                {!z.cod_enabled ? " · COD নেই" : ""}
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">COD</span>
                <Switch
                  checked={z.cod_enabled}
                  onCheckedChange={(v) => zone.mutate({ add: { ...z, cod_enabled: v } })}
                />
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`${z.district} সরান`}
                  onClick={() => zone.mutate({ remove: z.district })}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function OnlinePayToggle({
  s,
  up,
}: {
  s: StoreSettings;
  up: <K extends keyof StoreSettings>(k: K, v: StoreSettings[K]) => void;
}) {
  const { data } = useQuery({
    queryKey: ["store", "gateway"],
    queryFn: () => getOnlinePayAvailable(),
  });
  return (
    <section className="space-y-3 rounded-xl bg-white p-4 ring-1 ring-gray-200">
      <h3 className="font-bold">অনলাইন পেমেন্ট (SSLCommerz)</h3>
      <p className="text-xs text-gray-500">
        ট্রেড লাইসেন্স দিয়ে SSLCommerz মার্চেন্ট অ্যাকাউন্ট খোলার পর সার্ভারে SSLCOMMERZ_STORE_ID ও
        SSLCOMMERZ_STORE_PASSWORD বসাতে হবে (আসল লেনদেনের জন্য SSLCOMMERZ_LIVE=true)। তারপর এখানে চালু
        করলে কৃষক কার্ড, বিকাশ, নগদ, রকেট দিয়ে টাকা দিতে পারবে। টাকা যাচাই হয় স্বয়ংক্রিয়ভাবে।
      </p>
      <p
        className={cn(
          "text-xs font-bold",
          data?.configured ? "text-emerald-700" : "text-amber-700",
        )}
      >
        সার্ভার: {data?.configured ? "SSLCommerz যুক্ত আছে" : "এখনো যুক্ত হয়নি"}
      </p>
      <Toggle
        label="অনলাইন পেমেন্ট চালু"
        checked={!!s.online_pay_enabled}
        onChange={(v) => up("online_pay_enabled", v)}
      />
    </section>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 items-center justify-between gap-3 border-b border-gray-100 last:border-0">
      <span>{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );
}
