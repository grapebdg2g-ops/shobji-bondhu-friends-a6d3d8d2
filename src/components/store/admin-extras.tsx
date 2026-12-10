// Admin store tabs added with drizzle 0037: season kits, store offers, and
// sales reports with low-stock list. Each tab says so plainly when the
// migration hasn't been applied yet instead of failing silently.
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Download, Pencil, Plus, Send, Trash2 } from "lucide-react";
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
import {
  bundlePrice,
  storeDb,
  taka,
  useStoreBundles,
  useStoreSettings,
  type StoreBundle,
  type StoreOrder,
  type StoreProduct,
} from "@/lib/store";
import { STORE_SURFACES } from "@/lib/store-tags";
import { DISTRICTS } from "@/lib/bd-data";
import { PROFILE_CROP_LABELS } from "@/lib/crop-options";
import { toBn } from "@/lib/bn";
import { cn } from "@/lib/utils";

const SELECT = "h-10 w-full rounded-lg border border-gray-300 bg-white px-2 text-sm";

function useAllProducts() {
  return useQuery({
    queryKey: ["admin", "store", "products"],
    queryFn: async () => {
      const { data, error } = await storeDb
        .from("store_products")
        .select("*")
        .order("name")
        .limit(1000);
      if (error) throw error;
      return (data ?? []) as StoreProduct[];
    },
  });
}

/** 0037 adds pro_discount_pct to settings; use it as the "migration applied" signal. */
function useHasExtras() {
  const { data, isLoading } = useStoreSettings();
  return { ready: !isLoading, has: data?.pro_discount_pct !== undefined };
}

function NeedsMigration() {
  return (
    <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
      এই অংশ চালু করতে Lovable-এ ডাটাবেস মাইগ্রেশন 0037_store_extras প্রয়োগ করতে হবে।
    </p>
  );
}

// ── Kits ─────────────────────────────────────────────────────────────────────
type KitDraft = Omit<StoreBundle, "id" | "store_bundle_items"> & {
  id?: string;
  items: { product_id: string; qty: number }[];
};
const EMPTY_KIT: KitDraft = {
  name: "",
  description: "",
  crop: null,
  image_url: null,
  discount_pct: 10,
  is_active: true,
  pin: 0,
  items: [],
};

export function AdminKits() {
  const extras = useHasExtras();
  const { data: kits = [] } = useStoreBundles(true);
  const { data: products = [] } = useAllProducts();
  const [editing, setEditing] = useState<KitDraft | null>(null);
  if (extras.ready && !extras.has) return <NeedsMigration />;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-gray-600">
          কয়েকটি পণ্য একসাথে কম দামে। পুরো কিট কিনলে তবেই ছাড় পাবে।
        </p>
        <Button onClick={() => setEditing({ ...EMPTY_KIT })}>
          <Plus className="h-4 w-4" /> নতুন কিট
        </Button>
      </div>
      {kits.length === 0 ? (
        <p className="rounded-xl bg-white p-6 text-center text-sm text-gray-500 ring-1 ring-gray-200">
          এখনো কোনো কিট নেই। যেমন: "টমেটো রোগ প্রতিরোধ কিট" (ম্যানকোজেব + বোরন + জিংক)।
        </p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {kits.map((k) => {
            const price = bundlePrice(k, products);
            return (
              <li key={k.id} className="rounded-xl bg-white p-4 ring-1 ring-gray-200">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold">
                      {k.name}{" "}
                      {!k.is_active && <span className="text-xs text-gray-500">(বন্ধ)</span>}
                    </p>
                    <p className="text-xs text-gray-500">
                      {k.crop ? `${k.crop} · ` : ""}
                      {toBn(k.discount_pct)}% ছাড় · {toBn(k.store_bundle_items.length)}টি পণ্য
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setEditing({
                        id: k.id,
                        name: k.name,
                        description: k.description,
                        crop: k.crop,
                        image_url: k.image_url,
                        discount_pct: k.discount_pct,
                        is_active: k.is_active,
                        pin: k.pin,
                        items: k.store_bundle_items.map((i) => ({ ...i })),
                      })
                    }
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                </div>
                <ul className="mt-2 text-sm">
                  {k.store_bundle_items.map((i) => (
                    <li key={i.product_id}>
                      {products.find((p) => p.id === i.product_id)?.name ?? "মুছে ফেলা পণ্য"} ×{" "}
                      {toBn(i.qty)}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-sm">
                  {price ? (
                    <>
                      কিটের দাম <b>{taka(price.total)}</b>{" "}
                      <s className="text-gray-400">{taka(price.full)}</s>
                    </>
                  ) : (
                    <span className="font-bold text-red-600">একটি পণ্য স্টকে নেই বা বন্ধ</span>
                  )}
                </p>
              </li>
            );
          })}
        </ul>
      )}
      {editing && (
        <KitDialog draft={editing} products={products} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}

function KitDialog({
  draft,
  products,
  onClose,
}: {
  draft: KitDraft;
  products: StoreProduct[];
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [d, setD] = useState<KitDraft>(draft);
  const [pick, setPick] = useState("");
  const set = <K extends keyof KitDraft>(k: K, v: KitDraft[K]) => setD((x) => ({ ...x, [k]: v }));
  const preview = bundlePrice(
    { ...d, id: d.id ?? "", store_bundle_items: d.items } as StoreBundle,
    products,
  );

  const save = useMutation({
    mutationFn: async () => {
      if (d.name.trim().length < 2) throw new Error("কিটের নাম লিখুন");
      if (d.items.length < 2) throw new Error("অন্তত ২টি পণ্য দিন");
      const row = {
        name: d.name.trim(),
        description: d.description.trim(),
        crop: d.crop || null,
        image_url: d.image_url,
        discount_pct: Math.min(50, Math.max(0, Math.round(d.discount_pct || 0))),
        is_active: d.is_active,
        pin: d.pin || 0,
      };
      let id = d.id;
      if (id) {
        const { error } = await storeDb.from("store_bundles").update(row).eq("id", id);
        if (error) throw error;
        const del = await storeDb.from("store_bundle_items").delete().eq("bundle_id", id);
        if (del.error) throw del.error;
      } else {
        const { data, error } = await storeDb
          .from("store_bundles")
          .insert(row)
          .select("id")
          .single();
        if (error) throw error;
        id = (data as { id: string }).id;
      }
      const { error } = await storeDb
        .from("store_bundle_items")
        .insert(d.items.map((i) => ({ bundle_id: id, product_id: i.product_id, qty: i.qty })));
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("কিট সেভ হয়েছে");
      qc.invalidateQueries({ queryKey: ["store", "bundles"] });
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async () => {
      const { error } = await storeDb.from("store_bundles").delete().eq("id", d.id!);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("কিট মুছে ফেলা হয়েছে");
      qc.invalidateQueries({ queryKey: ["store", "bundles"] });
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{d.id ? "কিট বদলান" : "নতুন কিট"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <L label="কিটের নাম">
            <Input value={d.name} onChange={(e) => set("name", e.target.value)} />
          </L>
          <div className="grid grid-cols-2 gap-2">
            <L label="ফসল (ঐচ্ছিক)">
              <select
                className={SELECT}
                value={d.crop ?? ""}
                onChange={(e) => set("crop", e.target.value || null)}
              >
                <option value="">সব ফসল</option>
                {PROFILE_CROP_LABELS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </L>
            <L label="ছাড় (%) · ০ থেকে ৫০">
              <Input
                inputMode="numeric"
                value={d.discount_pct}
                onChange={(e) => set("discount_pct", Number(e.target.value) || 0)}
              />
            </L>
          </div>
          <L label="ছোট বিবরণ">
            <textarea
              value={d.description}
              onChange={(e) => set("description", e.target.value)}
              rows={2}
              className="w-full rounded-md border border-input bg-background p-2 text-base"
            />
          </L>
          <L label="কিটের পণ্য">
            <ul className="space-y-1.5">
              {d.items.map((it, idx) => (
                <li key={it.product_id} className="flex items-center gap-2 text-sm">
                  <span className="min-w-0 flex-1 truncate">
                    {products.find((p) => p.id === it.product_id)?.name ?? "?"}
                  </span>
                  <Input
                    className="w-16"
                    inputMode="numeric"
                    aria-label="পরিমাণ"
                    value={it.qty}
                    onChange={(e) => {
                      const qty = Math.min(20, Math.max(1, Number(e.target.value) || 1));
                      set(
                        "items",
                        d.items.map((x, j) => (j === idx ? { ...x, qty } : x)),
                      );
                    }}
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label="সরান"
                    onClick={() =>
                      set(
                        "items",
                        d.items.filter((_, j) => j !== idx),
                      )
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex gap-2">
              <select className={SELECT} value={pick} onChange={(e) => setPick(e.target.value)}>
                <option value="">পণ্য বাছুন</option>
                {products
                  .filter((p) => !d.items.some((i) => i.product_id === p.id))
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} · {p.pack_size} · {taka(p.price)}
                    </option>
                  ))}
              </select>
              <Button
                variant="outline"
                disabled={!pick}
                onClick={() => {
                  set("items", [...d.items, { product_id: pick, qty: 1 }]);
                  setPick("");
                }}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </L>
          {preview && (
            <p className="rounded-lg bg-emerald-50 p-2 text-sm">
              কিটের দাম <b>{taka(preview.total)}</b> (আলাদা কিনলে {taka(preview.full)}, ছাড়{" "}
              {taka(preview.off)})
            </p>
          )}
          <label className="flex items-center justify-between gap-3 rounded-lg bg-gray-50 p-3">
            <span>দোকানে দেখাও (চালু)</span>
            <Switch checked={d.is_active} onCheckedChange={(v) => set("is_active", v)} />
          </label>
        </div>
        <DialogFooter className="gap-2">
          {d.id && (
            <Button
              variant="ghost"
              className="text-red-600"
              disabled={remove.isPending}
              onClick={() => remove.mutate()}
            >
              মুছুন
            </Button>
          )}
          <Button variant="outline" onClick={onClose}>
            বাতিল
          </Button>
          <Button disabled={save.isPending} onClick={() => save.mutate()}>
            সেভ করুন
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function L({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-xs font-bold text-gray-600">{label}</p>
      {children}
    </div>
  );
}

// ── Offer notification ───────────────────────────────────────────────────────
export function AdminOffer() {
  const extras = useHasExtras();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [district, setDistrict] = useState("");
  const [crop, setCrop] = useState("");
  const [armed, setArmed] = useState(false);
  const send = useMutation({
    mutationFn: async () => {
      const { data, error } = await storeDb.rpc("admin_send_store_offer", {
        p_title: title.trim(),
        p_body: body.trim(),
        p_district: district || null,
        p_crop: crop || null,
      });
      if (error) {
        if (/already sent/.test(error.message))
          throw new Error("আজ একটি অফার পাঠানো হয়েছে। ২০ ঘণ্টা পর আবার পাঠাতে পারবেন।");
        if (/bad text/.test(error.message))
          throw new Error("শিরোনাম ৩–৮০ আর লেখা ৩–৩০০ অক্ষরের মধ্যে দিন");
        throw error;
      }
      return data as number;
    },
    onSuccess: (n) => {
      toast.success(`${toBn(n)} জন কৃষকের কাছে অফার পাঠানো হয়েছে`);
      setTitle("");
      setBody("");
      setArmed(false);
    },
    onError: (e: Error) => {
      toast.error(e.message);
      setArmed(false);
    },
  });
  if (extras.ready && !extras.has) return <NeedsMigration />;
  const ok = title.trim().length >= 3 && body.trim().length >= 3;
  return (
    <section className="max-w-xl space-y-3 rounded-xl bg-white p-4 ring-1 ring-gray-200">
      <h3 className="font-bold">কৃষকদের অফার পাঠান</h3>
      <p className="text-xs text-gray-500">
        অ্যাপে নোটিফিকেশন আর ফোনে পুশ যাবে, চাপলে স্টোর খুলবে। কৃষকদের বিরক্ত না করতে দিনে একটির বেশি
        পাঠানো যায় না।
      </p>
      <L label="শিরোনাম (৮০ অক্ষর পর্যন্ত)">
        <Input
          value={title}
          maxLength={80}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="যেমন: বোরো মৌসুমের কিটে ১০% ছাড়"
        />
      </L>
      <L label="লেখা (৩০০ অক্ষর পর্যন্ত)">
        <textarea
          value={body}
          maxLength={300}
          onChange={(e) => setBody(e.target.value)}
          rows={3}
          className="w-full rounded-md border border-input bg-background p-2 text-base"
        />
      </L>
      <div className="grid grid-cols-2 gap-2">
        <L label="জেলা">
          <select className={SELECT} value={district} onChange={(e) => setDistrict(e.target.value)}>
            <option value="">সব জেলা</option>
            {DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </L>
        <L label="ফসল">
          <select className={SELECT} value={crop} onChange={(e) => setCrop(e.target.value)}>
            <option value="">সব ফসল</option>
            {PROFILE_CROP_LABELS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </L>
      </div>
      {ok && (
        <div className="rounded-lg bg-gray-50 p-3 text-sm">
          <p className="text-xs text-gray-500">কৃষক যা দেখবে:</p>
          <p className="font-bold">{title}</p>
          <p>{body}</p>
        </div>
      )}
      {!armed ? (
        <Button disabled={!ok} onClick={() => setArmed(true)}>
          <Send className="h-4 w-4" /> পাঠান
        </Button>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold text-red-700">
            {district || "সব জেলা"} · {crop || "সব ফসল"}: সত্যিই পাঠাবেন? ফেরত আনা যাবে না।
          </span>
          <Button disabled={send.isPending} onClick={() => send.mutate()}>
            হ্যাঁ, পাঠান
          </Button>
          <Button variant="outline" onClick={() => setArmed(false)}>
            না
          </Button>
        </div>
      )}
    </section>
  );
}

// ── Reports ──────────────────────────────────────────────────────────────────
type ReportOrder = StoreOrder & {
  store_order_items: { name: string; product_id: string | null; qty: number; line_total: number }[];
};

const PERIODS = [
  [30, "৩০ দিন"],
  [90, "৯০ দিন"],
  [365, "১ বছর"],
] as const;

const SOURCE_LABEL: Record<string, string> = {
  store: "সরাসরি স্টোর",
  reorder: "আবার অর্ডার",
  kit: "মৌসুমের কিট",
  ...STORE_SURFACES,
};

export function AdminReports() {
  const [days, setDays] = useState<number>(30);
  const { data: products = [] } = useAllProducts();
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["admin", "store", "report", days],
    queryFn: async () => {
      const since = new Date(Date.now() - days * 86_400_000).toISOString();
      const { data, error } = await storeDb
        .from("store_orders")
        .select("*, store_order_items(name, product_id, qty, line_total)")
        .gte("created_at", since)
        .neq("status", "cancelled")
        .order("created_at", { ascending: false })
        .limit(5000);
      if (error) throw error;
      return (data ?? []) as ReportOrder[];
    },
  });

  const r = useMemo(() => {
    const done = orders.filter((o) => o.status === "delivered");
    const sum = (list: ReportOrder[]) => list.reduce((s, o) => s + o.total, 0);
    const byProduct = new Map<string, { name: string; qty: number; amount: number }>();
    const byDistrict = new Map<string, { n: number; amount: number }>();
    const bySource = new Map<string, { n: number; amount: number }>();
    const byMonth = new Map<string, { n: number; amount: number }>();
    const add = (m: Map<string, { n: number; amount: number }>, k: string, amount: number) => {
      const v = m.get(k) ?? { n: 0, amount: 0 };
      v.n += 1;
      v.amount += amount;
      m.set(k, v);
    };
    for (const o of orders) {
      for (const it of o.store_order_items) {
        const k = it.product_id ?? it.name;
        const v = byProduct.get(k) ?? { name: it.name, qty: 0, amount: 0 };
        v.qty += it.qty;
        v.amount += it.line_total;
        byProduct.set(k, v);
      }
      add(byDistrict, o.district, o.total);
      add(bySource, o.source ?? "store", o.total);
      add(byMonth, o.created_at.slice(0, 7), o.total);
    }
    const sorted = <T extends { amount: number }>(m: Map<string, T>) =>
      [...m.entries()].sort((a, b) => b[1].amount - a[1].amount);
    return {
      count: orders.length,
      amount: sum(orders),
      delivered: sum(done),
      discount: orders.reduce((s, o) => s + (o.discount ?? 0), 0),
      pending: orders.filter((o) => o.status === "pending").length,
      products: sorted(byProduct).slice(0, 15),
      districts: sorted(byDistrict).slice(0, 10),
      sources: sorted(bySource),
      months: [...byMonth.entries()].sort((a, b) => b[0].localeCompare(a[0])),
    };
  }, [orders]);

  const low = products
    .filter((p) => p.is_active && p.stock <= (p.low_stock_at ?? 5))
    .sort((a, b) => a.stock - b.stock);

  const csv = () => {
    const rows = [
      [
        "order_no",
        "date",
        "status",
        "payment",
        "district",
        "source",
        "subtotal",
        "discount",
        "delivery",
        "total",
      ],
      ...orders.map((o) => [
        o.order_no,
        o.created_at.slice(0, 10),
        o.status,
        o.payment_method,
        o.district,
        o.source ?? "store",
        o.subtotal,
        o.discount ?? 0,
        o.delivery_fee,
        o.total,
      ]),
    ];
    const text = rows
      .map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob(["﻿" + text], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `store-orders-${days}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {PERIODS.map(([d, l]) => (
          <button
            key={d}
            type="button"
            onClick={() => setDays(d)}
            className={cn(
              "min-h-9 rounded-full px-3 text-sm font-bold ring-1",
              days === d ? "bg-purple-600 text-white ring-purple-600" : "bg-white ring-gray-200",
            )}
          >
            {l}
          </button>
        ))}
        <Button
          variant="outline"
          size="sm"
          className="ml-auto"
          disabled={!orders.length}
          onClick={csv}
        >
          <Download className="h-4 w-4" /> CSV
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
        <Kpi label="অর্ডার (বাতিল বাদে)" value={toBn(r.count)} />
        <Kpi label="মোট বিক্রি" value={taka(r.amount)} />
        <Kpi label="পৌঁছানো অর্ডারের টাকা" value={taka(r.delivered)} />
        <Kpi label="মোট ছাড় দেওয়া" value={taka(r.discount)} />
        <Kpi label="নিশ্চিত হয়নি" value={toBn(r.pending)} />
      </div>

      <section className="rounded-xl bg-white p-4 ring-1 ring-gray-200">
        <h3 className="font-bold">
          স্টক কম{" "}
          <span className="text-sm font-normal text-gray-500">({toBn(low.length)}টি পণ্য)</span>
        </h3>
        {low.length === 0 ? (
          <p className="mt-1 text-sm text-gray-500">সব পণ্যের স্টক ঠিক আছে।</p>
        ) : (
          <ul className="mt-2 divide-y divide-gray-100 text-sm">
            {low.map((p) => (
              <li key={p.id} className="flex justify-between gap-2 py-1.5">
                <span>
                  {p.name} · {p.pack_size}
                </span>
                <b className={p.stock === 0 ? "text-red-600" : "text-amber-700"}>
                  {p.stock === 0 ? "শেষ" : `${toBn(p.stock)}টি`}
                </b>
              </li>
            ))}
          </ul>
        )}
      </section>

      {isLoading ? (
        <p className="text-sm text-gray-500">লোড হচ্ছে...</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Table
            title="সবচেয়ে বেশি বিক্রি হওয়া পণ্য"
            head={["পণ্য", "পরিমাণ", "টাকা"]}
            rows={r.products.map(([, v]) => [v.name, toBn(v.qty), taka(v.amount)])}
            keys={r.products.map(([k]) => k)}
          />
          <Table
            title="জেলাভিত্তিক"
            head={["জেলা", "অর্ডার", "টাকা"]}
            rows={r.districts.map(([k, v]) => [k, toBn(v.n), taka(v.amount)])}
            keys={r.districts.map(([k]) => k)}
          />
          <Table
            title="কোথা থেকে অর্ডার এসেছে"
            head={["জায়গা", "অর্ডার", "টাকা"]}
            rows={r.sources.map(([k, v]) => [SOURCE_LABEL[k] ?? k, toBn(v.n), taka(v.amount)])}
            keys={r.sources.map(([k]) => k)}
          />
          <Table
            title="মাসভিত্তিক"
            head={["মাস", "অর্ডার", "টাকা"]}
            rows={r.months.map(([k, v]) => [
              new Date(k + "-01").toLocaleDateString("bn-BD", { month: "long", year: "numeric" }),
              toBn(v.n),
              taka(v.amount),
            ])}
            keys={r.months.map(([k]) => k)}
          />
        </div>
      )}
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white p-3 ring-1 ring-gray-200">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-0.5 text-lg font-bold">{value}</p>
    </div>
  );
}

function Table({
  title,
  head,
  rows,
  keys,
}: {
  title: string;
  head: string[];
  rows: string[][];
  keys: string[];
}) {
  return (
    <section className="rounded-xl bg-white p-4 ring-1 ring-gray-200">
      <h3 className="font-bold">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-1 text-sm text-gray-500">এই সময়ে কোনো অর্ডার নেই।</p>
      ) : (
        <table className="mt-2 w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-gray-500">
              {head.map((h, i) => (
                <th key={h} className={cn("pb-1 font-bold", i > 0 && "text-right")}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((row, ri) => (
              <tr key={keys[ri]}>
                {row.map((c, i) => (
                  <td key={i} className={cn("py-1.5", i > 0 && "text-right whitespace-nowrap")}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
