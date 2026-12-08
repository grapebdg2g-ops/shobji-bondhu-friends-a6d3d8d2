import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Bell,
  BellOff,
  MessageSquare,
  Trash2,
  TrendingDown,
  TrendingUp,
  Target,
} from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/contexts/user-context";
import { DISTRICTS } from "@/lib/bd-data";
import { MASTER_CROP_LABELS, POPULAR_CROP_OPTIONS } from "@/lib/crop-options";
import { getPriceAlertSettings, savePriceAlert } from "@/lib/price-alerts.functions";
import { BengaliButton } from "@/components/krishi/bengali-button";
import { EmptyState } from "@/components/krishi/empty-state";
import { LoadingSpinner } from "@/components/krishi/loading-spinner";

export const Route = createFileRoute("/price-alerts")({
  validateSearch: z.object({ product: z.string().optional(), district: z.string().optional() }),
  component: PriceAlertsPage,
  head: () => ({ meta: [{ title: "দামের অ্যালার্ট — কৃষক বন্ধু" }] }),
});

type Alert = {
  id: string;
  product_name: string;
  district: string;
  alert_threshold: number;
  target_price: number | null;
  unit: string;
  direction: "both" | "up" | "down";
  sms_enabled: boolean;
  is_active: boolean;
  last_triggered: string | null;
  last_price: number | null;
};

const UNITS = ["কেজি", "মণ", "পিস", "লিটার"] as const;
const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
const toBn = (n: number | string) => String(n).replace(/\d/g, (d) => BN_DIGITS[+d]);
const fromBn = (s: string) => s.replace(/[০-৯]/g, (c) => String(BN_DIGITS.indexOf(c)));

function describe(a: Alert) {
  if (a.target_price != null) {
    const verb =
      a.direction === "up" ? "বা বেশি হলে" : a.direction === "down" ? "বা কম হলে" : "পার হলে";
    return `দাম ${toBn(a.target_price)} টাকা/${a.unit} ${verb}`;
  }
  const dir = a.direction === "up" ? "বাড়লে" : a.direction === "down" ? "কমলে" : "বাড়লে বা কমলে";
  return `${toBn(a.alert_threshold)}% ${dir}`;
}

function PriceAlertsPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const { user, loading: userLoading } = useUser();
  const fetchSettings = useServerFn(getPriceAlertSettings);
  const runSave = useServerFn(savePriceAlert);

  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [smsAvailable, setSmsAvailable] = useState(false);
  const [saving, setSaving] = useState(false);

  const [product, setProduct] = useState(search.product ?? "");
  const [district, setDistrict] = useState(search.district ?? "");
  const [mode, setMode] = useState<"percent" | "target">("percent");
  const [threshold, setThreshold] = useState(10);
  const [target, setTarget] = useState("");
  const [unit, setUnit] = useState<(typeof UNITS)[number]>("কেজি");
  const [direction, setDirection] = useState<"both" | "up" | "down">("both");
  const [sms, setSms] = useState(false);

  useEffect(() => {
    if (userLoading) return;
    if (!user) navigate({ to: "/login" });
    else if (!district && user.district) setDistrict(user.district);
  }, [user, userLoading, district, navigate]);

  const load = useCallback(async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("price_alerts")
      .select(
        "id, product_name, district, alert_threshold, target_price, unit, direction, sms_enabled, is_active, last_triggered, last_price",
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (error) toast.error("অ্যালার্ট লোড হয়নি");
    setAlerts((data ?? []) as Alert[]);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    fetchSettings()
      .then((s) => setSmsAvailable(s.smsAvailable))
      .catch(() => setSmsAvailable(false));
  }, [fetchSettings]);

  async function handleSave() {
    const prod = product.trim();
    if (!prod) return toast.error("ফসল নির্বাচন করুন");
    if (!district) return toast.error("জেলা নির্বাচন করুন");
    const targetPrice = mode === "target" ? Number(fromBn(target)) : null;
    if (mode === "target" && (!targetPrice || targetPrice <= 0))
      return toast.error("লক্ষ্য দাম লিখুন");
    setSaving(true);
    try {
      await runSave({
        data: {
          product: prod,
          district,
          mode,
          threshold,
          targetPrice,
          unit,
          direction,
          sms: smsAvailable && sms,
        },
      });
      toast.success("🔔 অ্যালার্ট চালু হয়েছে");
      setTarget("");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "সংরক্ষণ হয়নি");
    } finally {
      setSaving(false);
    }
  }

  async function toggle(a: Alert) {
    const { error } = await supabase
      .from("price_alerts")
      .update({ is_active: !a.is_active })
      .eq("id", a.id);
    if (error) return toast.error("পরিবর্তন হয়নি");
    setAlerts((list) => list.map((x) => (x.id === a.id ? { ...x, is_active: !a.is_active } : x)));
  }

  async function remove(a: Alert) {
    const { error } = await supabase.from("price_alerts").delete().eq("id", a.id);
    if (error) return toast.error("মুছা যায়নি");
    setAlerts((list) => list.filter((x) => x.id !== a.id));
  }

  const chip = (active: boolean) =>
    `min-h-11 rounded-xl px-3 text-sm font-semibold border transition ${
      active
        ? "bg-primary text-primary-foreground border-primary"
        : "bg-card text-foreground border-border"
    }`;

  return (
    <main className="min-h-screen bg-background pb-24">
      <header
        className="px-4 pt-10 pb-5 rounded-b-3xl"
        style={{ background: "var(--gradient-brand)" }}
      >
        <div className="flex items-center gap-4 text-white">
          <Link
            to="/prices"
            aria-label="ফিরে যান"
            className="h-11 w-11 rounded-full bg-white/15 flex items-center justify-center"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-xl font-bold">দামের অ্যালার্ট</h1>
            <p className="text-xs text-white/80">দাম বদলালে মোবাইলে জানিয়ে দেব</p>
          </div>
        </div>
      </header>

      <section className="px-4 mt-4">
        <div className="rounded-2xl bg-card p-4 shadow-[var(--shadow-card)] space-y-4">
          <h2 className="font-bold text-base">নতুন অ্যালার্ট</h2>

          <div>
            <label className="text-sm font-semibold">ফসল</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {POPULAR_CROP_OPTIONS.map((c) => (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => setProduct(c.label)}
                  className={chip(product === c.label)}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <input
              list="price-alert-crops"
              value={product}
              onChange={(e) => setProduct(e.target.value)}
              placeholder="অন্য ফসলের নাম লিখুন"
              className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm"
            />
            <datalist id="price-alert-crops">
              {MASTER_CROP_LABELS.map((l) => (
                <option key={l} value={l} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="text-sm font-semibold">জেলা</label>
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm"
            >
              <option value="">জেলা বাছুন</option>
              {DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm font-semibold">কখন জানাব?</label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode("percent")}
                className={chip(mode === "percent")}
              >
                দাম % বদলালে
              </button>
              <button
                type="button"
                onClick={() => setMode("target")}
                className={chip(mode === "target")}
              >
                নির্দিষ্ট দামে
              </button>
            </div>
          </div>

          {mode === "percent" ? (
            <div>
              <label className="text-sm font-semibold">কত % বদলালে: {toBn(threshold)}%</label>
              <input
                type="range"
                min={5}
                max={50}
                step={5}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="mt-2 w-full accent-[var(--color-primary)]"
              />
            </div>
          ) : (
            <div className="flex gap-2">
              <input
                inputMode="decimal"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="লক্ষ্য দাম (টাকা)"
                className="flex-1 rounded-xl border border-border bg-background px-3 py-3 text-sm"
              />
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as (typeof UNITS)[number])}
                className="rounded-xl border border-border bg-background px-3 py-3 text-sm"
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    প্রতি {u}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setDirection("up")}
              className={chip(direction === "up")}
            >
              {mode === "target" ? "এর বেশি" : "বাড়লে"}
            </button>
            <button
              type="button"
              onClick={() => setDirection("down")}
              className={chip(direction === "down")}
            >
              {mode === "target" ? "এর কম" : "কমলে"}
            </button>
            <button
              type="button"
              onClick={() => setDirection("both")}
              className={chip(direction === "both")}
            >
              দুটোই
            </button>
          </div>

          <label
            className={`flex items-start gap-3 rounded-xl border border-border p-3 ${smsAvailable ? "" : "opacity-60"}`}
          >
            <input
              type="checkbox"
              disabled={!smsAvailable}
              checked={smsAvailable && sms}
              onChange={(e) => setSms(e.target.checked)}
              className="mt-1 h-5 w-5"
            />
            <span className="text-sm">
              <span className="font-semibold flex items-center gap-1">
                <MessageSquare className="h-4 w-4" /> SMS-এও জানাও
              </span>
              <span className="text-muted-foreground text-xs">
                {smsAvailable
                  ? "আপনার প্রোফাইলের মোবাইল নম্বরে, দিনে সর্বোচ্চ ৩টি"
                  : "শীঘ্রই আসছে। এখন অ্যাপ ও পুশ নোটিফিকেশনে জানানো হবে।"}
              </span>
            </span>
          </label>

          <BengaliButton
            fullWidth
            loading={saving}
            onClick={handleSave}
            leftIcon={<Bell className="h-5 w-5" />}
          >
            অ্যালার্ট চালু করুন
          </BengaliButton>
          <p className="text-xs text-muted-foreground">
            একই ফসল ও জেলায় একটিই অ্যালার্ট থাকে; নতুন করে দিলে আগেরটা বদলে যাবে। পুশ নোটিফিকেশন পেতে
            ড্যাশবোর্ড থেকে নোটিফিকেশন চালু রাখুন।
          </p>
        </div>
      </section>

      <section className="px-4 mt-5 space-y-2">
        <h2 className="font-bold text-base">আমার অ্যালার্ট</h2>
        {loading ? (
          <div className="py-8">
            <LoadingSpinner />
          </div>
        ) : alerts.length === 0 ? (
          <EmptyState
            title="কোনো অ্যালার্ট নেই"
            description="উপরে ফসল ও জেলা বেছে প্রথম অ্যালার্ট দিন"
          />
        ) : (
          alerts.map((a) => {
            const Icon =
              a.target_price != null ? Target : a.direction === "down" ? TrendingDown : TrendingUp;
            return (
              <div
                key={a.id}
                className={`flex items-center gap-3 rounded-2xl bg-card p-3 shadow-[var(--shadow-card)] ${a.is_active ? "" : "opacity-60"}`}
              >
                <div className="h-11 w-11 shrink-0 rounded-full bg-amber-50 flex items-center justify-center">
                  <Icon className="h-5 w-5 text-amber-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">
                    {a.product_name} · {a.district}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {describe(a)}
                    {a.sms_enabled ? " · SMS" : ""}
                  </p>
                  {a.last_price != null && (
                    <p className="text-xs text-muted-foreground">
                      সর্বশেষ দেখা দাম: {toBn(a.last_price)} টাকা
                    </p>
                  )}
                </div>
                <button
                  onClick={() => toggle(a)}
                  aria-label={a.is_active ? "বন্ধ করুন" : "চালু করুন"}
                  className="h-11 w-11 rounded-full flex items-center justify-center bg-muted"
                >
                  {a.is_active ? (
                    <Bell className="h-5 w-5 text-primary" />
                  ) : (
                    <BellOff className="h-5 w-5" />
                  )}
                </button>
                <button
                  onClick={() => remove(a)}
                  aria-label="মুছুন"
                  className="h-11 w-11 rounded-full flex items-center justify-center bg-muted"
                >
                  <Trash2 className="h-5 w-5 text-destructive" />
                </button>
              </div>
            );
          })
        )}
      </section>
    </main>
  );
}
