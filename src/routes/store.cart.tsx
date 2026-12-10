import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Minus, Plus, Trash2, ShoppingCart, Copy } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/krishi/page-header";
import { GuestPrompt } from "@/components/krishi/guest-prompt";
import { DistrictUpazilaPicker } from "@/components/krishi/district-upazila-picker";
import { ProductThumb } from "@/components/store/product-thumb";
import { useUser } from "@/contexts/user-context";
import { normalizeBdPhone } from "@/lib/bd-phone";
import { getOnlinePayAvailable, startOnlinePayment } from "@/lib/store-pay.functions";
import { toBn } from "@/lib/bn";
import { cn } from "@/lib/utils";
import {
  PAYMENT_LABEL,
  cart,
  estimateDiscount,
  storeDb,
  taka,
  useCart,
  savedAgentCode,
  useIsPro,
  useMyAgent,
  useStoreBundles,
  useStoreProducts,
  useStoreSettings,
  type DeliveryZone,
  type PaymentMethod,
} from "@/lib/store";

export const Route = createFileRoute("/store/cart")({
  head: () => ({ meta: [{ title: "কার্ট ও অর্ডার — কৃষক বন্ধু স্টোর" }] }),
  component: CartPage,
});

const ERRORS: [RegExp, string][] = [
  [/product unavailable/, "একটি পণ্য আর পাওয়া যাচ্ছে না, কার্ট দেখে আবার চেষ্টা করুন"],
  [/store closed/, "স্টোর এখন সাময়িক বন্ধ"],
  [/trx required/, "TrxID দিন"],
  [/cod unavailable/, "আপনার জেলায় পণ্য হাতে পেয়ে টাকা দেওয়ার সুবিধা নেই"],
  [/too many pending/, "আপনার ৫টি অর্ডার এখনো নিশ্চিত হয়নি, একটু অপেক্ষা করুন"],
  [/store_orders_trx_unique|duplicate key/, "এই TrxID আগেই ব্যবহার হয়েছে"],
  [/store_orders_trx_id_check/, "TrxID ঠিকমতো লিখুন (শুধু ইংরেজি অক্ষর ও সংখ্যা)"],
  [/not allowed/, "অর্ডার করতে আবার লগইন করুন"],
  [/bad agent code/, "এজেন্ট কোডটি ঠিক নয়, আবার দেখুন বা খালি রাখুন"],
];
function friendly(msg: string) {
  const stock = /out of stock: (.+)/.exec(msg);
  if (stock) return `স্টকে যথেষ্ট নেই: ${stock[1]}`;
  return ERRORS.find(([re]) => re.test(msg))?.[1] ?? "অর্ডার হয়নি, আবার চেষ্টা করুন";
}

function localPhone(raw: string) {
  const n = normalizeBdPhone(raw);
  return n ? "0" + n.slice(4) : null;
}

function CartPage() {
  const { user } = useUser();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const items = useCart();
  const { data: products = [], isLoading } = useStoreProducts();
  const { data: settings } = useStoreSettings();
  const { data: bundles = [] } = useStoreBundles();
  const { data: isPro = false } = useIsPro(user?.id);
  const { data: agentInfo } = useMyAgent(user?.id);
  const myAgent = agentInfo?.dash?.agent.is_active ? agentInfo.dash.agent : null;
  const { data: gateway } = useQuery({
    queryKey: ["store", "gateway"],
    enabled: !!settings?.online_pay_enabled,
    staleTime: 10 * 60_000,
    queryFn: () => getOnlinePayAvailable(),
  });
  const onlineOk = !!settings?.online_pay_enabled && !!gateway?.configured;
  const { data: zones = [] } = useQuery({
    queryKey: ["store", "zones"],
    queryFn: async () => {
      const { data } = await storeDb.from("store_delivery_zones").select("*").eq("is_active", true);
      return (data ?? []) as DeliveryZone[];
    },
  });

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [district, setDistrict] = useState("");
  const [upazila, setUpazila] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("cod");
  const [trx, setTrx] = useState("");
  const [payer, setPayer] = useState("");
  const [busy, setBusy] = useState(false);
  const [agentCode, setAgentCode] = useState("");
  useEffect(() => {
    setAgentCode((v) => v || myAgent?.code || savedAgentCode());
  }, [myAgent?.code]);

  useEffect(() => {
    if (!user) return;
    setName((v) => v || user.name || "");
    setPhone((v) => v || (user.phone ? (localPhone(user.phone) ?? "") : ""));
    setDistrict((v) => v || user.district || "");
    setUpazila((v) => v || user.upazila || "");
  }, [user]);

  const lines = useMemo(
    () =>
      items
        .map((i) => ({ ...i, p: products.find((p) => p.id === i.productId) }))
        .filter((l): l is typeof l & { p: NonNullable<typeof l.p> } => !!l.p),
    [items, products],
  );
  const missing = !isLoading && items.length > lines.length;
  const subtotal = lines.reduce((s, l) => s + l.p.price * l.qty, 0);
  const zone = zones.find((z) => z.district === district);
  let fee = zone ? zone.fee : (settings?.default_delivery_fee ?? 0);
  if (settings?.free_delivery_over && subtotal >= settings.free_delivery_over) fee = 0;
  const proPct = isPro ? (settings?.pro_discount_pct ?? 0) : 0;
  const proDelivery = isPro && !!settings?.pro_free_delivery;
  if (proDelivery) fee = 0;
  const disc = estimateDiscount(
    lines.map((l) => ({ productId: l.p.id, qty: l.qty, bundleId: l.bundleId, price: l.p.price })),
    bundles,
    proPct,
  );
  const codOk = (settings?.cod_enabled ?? true) && (zone ? zone.cod_enabled : true);
  const bkash = settings?.bkash_number;
  const nagad = settings?.nagad_number;
  const methods = useMemo<PaymentMethod[]>(
    () => [
      ...(codOk ? (["cod"] as const) : []),
      ...(bkash ? (["bkash"] as const) : []),
      ...(nagad ? (["nagad"] as const) : []),
      ...(onlineOk ? (["online"] as const) : []),
    ],
    [codOk, bkash, nagad, onlineOk],
  );
  const payNumber =
    method === "bkash"
      ? settings?.bkash_number
      : method === "nagad"
        ? settings?.nagad_number
        : null;
  const total = subtotal - disc.off + fee;
  const overStock = lines.find((l) => l.qty > l.p.stock);

  useEffect(() => {
    if (methods.length && !methods.includes(method)) setMethod(methods[0]);
  }, [methods, method]);

  useEffect(() => {
    // Drop items that are no longer sold so the order can go through.
    if (missing)
      for (const i of items)
        if (!products.some((p) => p.id === i.productId)) cart.setQty(i.productId, 0);
  }, [missing, items, products]);

  const submit = async () => {
    const ph = localPhone(phone);
    if (name.trim().length < 2) return toast.error("নাম লিখুন");
    if (!ph) return toast.error("সঠিক মোবাইল নম্বর লিখুন");
    if (!district) return toast.error("জেলা বাছাই করুন");
    if (address.trim().length < 3) return toast.error("গ্রাম/বাজার সহ ঠিকানা লিখুন");
    if ((method === "bkash" || method === "nagad") && !/^[A-Za-z0-9]{6,20}$/.test(trx.trim()))
      return toast.error("TrxID ঠিকমতো লিখুন");
    if (overStock) return toast.error(`${overStock.p.name}: স্টকে ${toBn(overStock.p.stock)}টি আছে`);
    const code = agentInfo?.enabled ? agentCode.trim().toUpperCase() : "";
    if (code && !/^[A-Z0-9]{4,12}$/.test(code)) return toast.error("এজেন্ট কোডটি ঠিক নয়");
    setBusy(true);
    const { data, error } = await storeDb.rpc("place_store_order", {
      ...(code ? { p_agent_code: code } : {}),
      p_items: lines.map((l) => ({
        product_id: l.p.id,
        qty: l.qty,
        ...(l.bundleId ? { bundle_id: l.bundleId } : {}),
      })),
      p_name: name.trim(),
      p_phone: ph,
      p_district: district,
      p_upazila: upazila || null,
      p_address: address.trim(),
      p_note: note.trim() || null,
      p_payment_method: method,
      p_trx_id: method === "bkash" || method === "nagad" ? trx.trim().toUpperCase() : null,
      p_payer_phone: method === "bkash" || method === "nagad" ? (localPhone(payer) ?? null) : null,
      p_source: lines[0]?.source ?? "store",
    });
    setBusy(false);
    if (error) {
      toast.error(friendly(error.message));
      qc.invalidateQueries({ queryKey: ["store", "products"] });
      return;
    }
    const res = data as { id: string; order_no: number; total?: number };
    cart.clear();
    qc.invalidateQueries({ queryKey: ["store", "orders"] });
    if (method === "online") {
      setBusy(true);
      const pay = await startOnlinePayment({ data: { orderId: res.id } }).catch(() => null);
      if (pay?.ok) {
        window.location.href = pay.url;
        return;
      }
      setBusy(false);
      toast.error("পেমেন্ট পাতা খোলা যায়নি। আমার অর্ডার থেকে আবার চেষ্টা করুন।");
      navigate({ to: "/store/orders" });
      return;
    }
    toast.success(`অর্ডার #${toBn(res.order_no)} নেওয়া হয়েছে। আমরা ফোন করে নিশ্চিত করব।`);
    navigate({ to: "/store/orders" });
  };

  return (
    <main className="min-h-screen bg-background pb-28">
      <PageHeader
        title="কার্ট ও অর্ডার"
        subtitle="ঠিকানা দিন, টাকা দেওয়ার উপায় বাছুন"
        backTo="/store"
      />
      <div className="mx-auto max-w-3xl space-y-3 px-4 pt-4">
        {items.length === 0 ? (
          <div className="rounded-2xl bg-card p-8 text-center ring-1 ring-border">
            <ShoppingCart className="mx-auto h-10 w-10 text-muted-foreground/50" />
            <p className="mt-2 text-sm text-muted-foreground">কার্ট খালি।</p>
            <Link
              to="/store"
              className="mt-3 inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground"
            >
              স্টোরে যান
            </Link>
          </div>
        ) : (
          <>
            <section className="rounded-2xl bg-card p-3 ring-1 ring-border">
              <ul className="divide-y divide-border">
                {lines.map((l) => (
                  <li key={l.p.id} className="flex items-center gap-3 py-2.5">
                    <ProductThumb
                      src={l.p.image_url}
                      category={l.p.category}
                      alt=""
                      className="h-14 w-14 shrink-0 rounded-xl"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{l.p.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {l.p.pack_size} · {taka(l.p.price)}
                        {l.qty > l.p.stock && (
                          <span className="ml-1 font-bold text-red-600">
                            স্টকে {toBn(l.p.stock)}টি
                          </span>
                        )}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <div className="flex items-center rounded-lg ring-1 ring-border">
                          <button
                            type="button"
                            aria-label="কম"
                            className="flex h-9 w-9 items-center justify-center"
                            onClick={() => cart.setQty(l.p.id, l.qty - 1)}
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-7 text-center text-sm font-bold">{toBn(l.qty)}</span>
                          <button
                            type="button"
                            aria-label="বেশি"
                            className="flex h-9 w-9 items-center justify-center"
                            onClick={() => cart.setQty(l.p.id, l.qty + 1)}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          aria-label="সরান"
                          className="flex h-9 w-9 items-center justify-center text-muted-foreground"
                          onClick={() => cart.setQty(l.p.id, 0)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <b className="whitespace-nowrap text-sm">{taka(l.p.price * l.qty)}</b>
                  </li>
                ))}
              </ul>
            </section>

            {!user ? (
              <GuestPrompt text="অর্ডার করতে লগইন করুন। আপনার কার্ট এই ফোনে রাখা আছে।" />
            ) : (
              <>
                <section className="space-y-3 rounded-2xl bg-card p-4 ring-1 ring-border">
                  <h2 className="font-bold">কোথায় পাঠাব</h2>
                  <Field
                    id="o-name"
                    label="নাম"
                    value={name}
                    onChange={setName}
                    autoComplete="name"
                  />
                  <Field
                    id="o-phone"
                    label="মোবাইল নম্বর"
                    value={phone}
                    onChange={setPhone}
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="01XXXXXXXXX"
                  />
                  <DistrictUpazilaPicker
                    district={district}
                    upazila={upazila}
                    onDistrictChange={setDistrict}
                    onUpazilaChange={setUpazila}
                    layout="row"
                    required
                  />
                  <Field
                    id="o-addr"
                    label="গ্রাম, বাজার বা বাড়ির চিহ্ন"
                    value={address}
                    onChange={setAddress}
                  />
                  <Field
                    id="o-note"
                    label="কিছু বলার থাকলে (ঐচ্ছিক)"
                    value={note}
                    onChange={setNote}
                  />
                  {agentInfo?.enabled && (
                    <>
                      <Field
                        id="o-agent"
                        label="এজেন্ট/ডিলার কোড (থাকলে)"
                        value={agentCode}
                        onChange={(v) => setAgentCode(v.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                        maxLength={12}
                        autoCapitalize="characters"
                      />
                      {myAgent && agentCode === myAgent.code && (
                        <p className="rounded-xl bg-orange-50 p-2.5 text-xs text-orange-900">
                          আপনি এজেন্ট হিসেবে অর্ডার করছেন। কৃষকের নাম, নম্বর আর ঠিকানা দিন। পণ্য পৌঁছালে
                          আপনার {toBn(myAgent.commission_pct)}% কমিশন যোগ হবে।
                        </p>
                      )}
                    </>
                  )}
                </section>

                <section className="space-y-2 rounded-2xl bg-card p-4 ring-1 ring-border">
                  <h2 className="font-bold">কীভাবে টাকা দেবেন</h2>
                  {methods.length === 0 && (
                    <p className="text-sm text-muted-foreground">এই মুহূর্তে অর্ডার নেওয়া হচ্ছে না।</p>
                  )}
                  {methods.map((m) => (
                    <label
                      key={m}
                      className={cn(
                        "flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border-[1.5px] p-3",
                        method === m ? "border-primary bg-secondary" : "border-border",
                      )}
                    >
                      <input
                        type="radio"
                        name="pay"
                        className="h-4 w-4 accent-[var(--primary)]"
                        checked={method === m}
                        onChange={() => setMethod(m)}
                      />
                      <span
                        className="h-7 w-7 shrink-0 rounded-lg"
                        style={{
                          background:
                            m === "bkash"
                              ? "#e2136e"
                              : m === "nagad"
                                ? "#f6921e"
                                : m === "online"
                                  ? "#1d4ed8"
                                  : "var(--primary)",
                        }}
                        aria-hidden
                      />
                      <span>
                        <b className="block text-sm">{PAYMENT_LABEL[m]}</b>
                        <span className="text-xs text-muted-foreground">
                          {m === "cod"
                            ? "ক্যাশ অন ডেলিভারি"
                            : m === "online"
                              ? "কার্ড, বিকাশ, নগদ, রকেট (SSLCommerz)"
                              : "সেন্ড মানি করে TrxID দিন"}
                        </span>
                      </span>
                    </label>
                  ))}
                  {payNumber && (
                    <div className="space-y-2 rounded-xl bg-muted/60 p-3 text-sm">
                      <p>
                        ১. {PAYMENT_LABEL[method]} অ্যাপ থেকে <b>{taka(total)}</b> সেন্ড মানি করুন এই
                        নম্বরে:
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          navigator.clipboard?.writeText(payNumber).then(
                            () => toast.success("নম্বর কপি হয়েছে"),
                            () => {},
                          )
                        }
                        className="flex min-h-11 w-full items-center justify-between rounded-lg bg-card px-3 font-bold tracking-wide ring-1 ring-border"
                      >
                        {payNumber} <Copy className="h-4 w-4 text-muted-foreground" />
                      </button>
                      <p>২. মেসেজে আসা TrxID নিচে লিখুন।</p>
                      <Field
                        id="o-trx"
                        label="TrxID"
                        value={trx}
                        onChange={(v) => setTrx(v.toUpperCase())}
                        placeholder="যেমন 9KX4ABC12D"
                      />
                      <Field
                        id="o-payer"
                        label="যে নম্বর থেকে পাঠিয়েছেন (ঐচ্ছিক)"
                        value={payer}
                        onChange={setPayer}
                        inputMode="tel"
                      />
                    </div>
                  )}
                </section>

                <section className="rounded-2xl bg-card p-4 text-sm ring-1 ring-border">
                  <Row
                    k={`পণ্য (${toBn(lines.reduce((s, l) => s + l.qty, 0))}টি)`}
                    v={taka(subtotal)}
                  />
                  {disc.off > 0 && (
                    <Row
                      k={disc.kit ? "কিট ছাড়" : `Pro সদস্য ছাড় (${toBn(proPct)}%)`}
                      v={<span className="text-emerald-700">-{taka(disc.off)}</span>}
                    />
                  )}
                  <Row
                    k={`ডেলিভারি${district ? ` (${district})` : ""}${zone?.days ? ` · ${zone.days}` : ""}`}
                    v={fee === 0 ? (proDelivery ? "ফ্রি (Pro)" : "ফ্রি") : taka(fee)}
                  />
                  {settings?.free_delivery_over && fee > 0 && (
                    <p className="text-xs text-muted-foreground">
                      {taka(settings.free_delivery_over)} বা বেশি কিনলে ডেলিভারি ফ্রি
                    </p>
                  )}
                  <div className="mt-2 border-t border-border pt-2">
                    <Row k={<b>মোট</b>} v={<b className="text-base">{taka(total)}</b>} />
                  </div>
                </section>

                <button
                  type="button"
                  disabled={busy || !lines.length || !methods.length || settings?.is_open === false}
                  onClick={submit}
                  className="flex min-h-12 w-full items-center justify-center rounded-xl bg-orange-600 text-base font-bold text-white disabled:opacity-50"
                >
                  {busy ? "পাঠানো হচ্ছে..." : `অর্ডার করুন · ${taka(total)}`}
                </button>
                <p className="text-center text-xs text-muted-foreground">
                  অর্ডারের পর আমরা ফোন করে নিশ্চিত করব।
                </p>
              </>
            )}
          </>
        )}
      </div>
    </main>
  );
}

function Row({ k, v }: { k: React.ReactNode; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-0.5">
      <span>{k}</span>
      <span className="whitespace-nowrap">{v}</span>
    </div>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  ...rest
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "id">) {
  return (
    <label htmlFor={id} className="block">
      <span className="mb-1 block text-xs font-bold text-muted-foreground">{label}</span>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-11 w-full rounded-xl border border-input bg-background px-3 text-base outline-none focus:ring-2 focus:ring-primary"
        {...rest}
      />
    </label>
  );
}
