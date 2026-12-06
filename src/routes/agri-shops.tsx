import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BadgeCheck,
  LocateFixed,
  MapPin,
  Navigation,
  Phone,
  Plus,
  Store,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/contexts/user-context";
import { GuestPrompt } from "@/components/krishi/guest-prompt";
import { ErrorMessage } from "@/components/krishi/error-message";
import { useRole } from "@/hooks/use-role";
import { useGeolocation } from "@/hooks/use-geolocation";
import { DistrictUpazilaPicker } from "@/components/krishi/district-upazila-picker";
import { normalizeBdPhone } from "@/lib/bd-phone";
import { toBn } from "@/lib/bn";
import {
  SHOP_CATEGORIES,
  mapsLink,
  nearbySearchLink,
  sortByDistance,
  type ShopCategory,
} from "@/lib/agri-shops";

export const Route = createFileRoute("/agri-shops")({
  head: () => ({ meta: [{ title: "কাছের কৃষি দোকান — কৃষক বন্ধু" }] }),
  component: AgriShopsPage,
});

type Shop = {
  id: string;
  added_by: string;
  name: string;
  categories: ShopCategory[];
  district: string;
  upazila: string | null;
  address: string | null;
  phone: string | null;
  lat: number | null;
  lng: number | null;
  is_verified: boolean;
};

function AgriShopsPage() {
  const { user } = useUser();
  const { isStaff } = useRole();
  const qc = useQueryClient();
  const { pos, status, request } = useGeolocation(false);
  const [district, setDistrict] = useState("");
  const [upazila, setUpazila] = useState("");
  const [cat, setCat] = useState<ShopCategory | "all">("all");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!district && user?.district) setDistrict(user.district);
  }, [user?.district, district]);

  const {
    data: shops = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["agri-shops", district, upazila],
    enabled: !!user && !!district,
    queryFn: async () => {
      let q = supabase
        .from("agri_shops")
        .select("*")
        .eq("district", district)
        .order("is_verified", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(200);
      if (upazila) q = q.eq("upazila", upazila);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as Shop[];
    },
  });

  const here = pos ? { lat: pos.lat, lng: pos.lng } : null;
  const list = useMemo(
    () =>
      sortByDistance(cat === "all" ? shops : shops.filter((s) => s.categories.includes(cat)), here),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shops, cat, pos?.lat, pos?.lng],
  );

  async function remove(id: string) {
    if (!window.confirm("দোকানটি তালিকা থেকে মুছবেন?")) return;
    const { error } = await supabase.from("agri_shops").delete().eq("id", id);
    if (error) return toast.error("মোছা যায়নি");
    qc.invalidateQueries({ queryKey: ["agri-shops"] });
  }
  async function verify(s: Shop) {
    const { error } = await supabase
      .from("agri_shops")
      .update({ is_verified: !s.is_verified })
      .eq("id", s.id);
    if (error) return toast.error("আপডেট হয়নি");
    qc.invalidateQueries({ queryKey: ["agri-shops"] });
  }

  return (
    <main className="min-h-screen bg-[#F0FFF4] pb-24 md:max-w-[640px] md:mx-auto">
      <header
        className="px-5 pt-8 pb-5 rounded-b-3xl text-white"
        style={{ background: "var(--gradient-brand)" }}
      >
        <Link
          to="/dashboard"
          aria-label="ফিরে যান"
          className="h-11 w-11 rounded-full bg-white/15 inline-flex items-center justify-center mb-3"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-2xl font-bold inline-flex items-center gap-2">
          <Store className="h-6 w-6" /> কাছের কৃষি দোকান
        </h1>
        <p className="text-sm text-white/80 mt-1">
          সার, বীজ, কীটনাশক ও যন্ত্রপাতির দোকান খুঁজুন। আপনার চেনা দোকান যোগ করে অন্যদের সাহায্য করুন।
        </p>
      </header>

      <section className="px-5 mt-4 bg-white mx-5 rounded-2xl p-4 ring-1 ring-emerald-100 space-y-3">
        <DistrictUpazilaPicker
          district={district}
          upazila={upazila}
          onDistrictChange={setDistrict}
          onUpazilaChange={setUpazila}
          layout="row"
        />
        <button
          onClick={request}
          className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-full bg-emerald-50 text-emerald-800 text-[13px] font-bold ring-1 ring-emerald-200"
        >
          <LocateFixed className="h-4 w-4" />
          {status === "loading"
            ? "অবস্থান খোঁজা হচ্ছে…"
            : here
              ? "দূরত্ব অনুযায়ী সাজানো হয়েছে"
              : "আমার কাছের দোকান আগে দেখাও"}
        </button>
        {status === "denied" && (
          <p className="text-[12px] text-rose-600">
            লোকেশনের অনুমতি দেওয়া হয়নি। জেলা/উপজেলা দিয়ে খুঁজুন।
          </p>
        )}
      </section>

      <div className="px-5 mt-3 flex gap-2 overflow-x-auto pb-1">
        {(["all", ...Object.keys(SHOP_CATEGORIES)] as (ShopCategory | "all")[]).map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            aria-pressed={cat === c}
            className={`shrink-0 min-h-10 px-3.5 py-1.5 rounded-full text-[13px] font-bold ring-1 ${
              cat === c
                ? "bg-emerald-600 text-white ring-emerald-600"
                : "bg-white text-gray-700 ring-emerald-100"
            }`}
          >
            {c === "all" ? "সব" : SHOP_CATEGORIES[c]}
          </button>
        ))}
      </div>

      <section className="px-5 mt-3 space-y-3">
        {!user ? (
          <GuestPrompt text="দোকানের তালিকা দেখতে লগইন করুন।" />
        ) : !district ? (
          <p className="text-center text-gray-500 py-6">জেলা বাছাই করুন।</p>
        ) : isLoading ? (
          <p className="text-center text-gray-500 py-6" role="status">লোড হচ্ছে…</p>
        ) : isError ? (
          <ErrorMessage title="দোকানের তালিকা আনা যায়নি" onRetry={() => void refetch()} />
        ) : list.length === 0 ? (
          <div className="bg-white rounded-2xl p-5 text-center ring-1 ring-emerald-100 space-y-3">
            <p className="text-gray-600 text-sm">এই এলাকায় এখনো কোনো দোকান যোগ হয়নি।</p>
            <a
              href={nearbySearchLink(here, [upazila, district].filter(Boolean).join(" "))}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-4 py-2 text-[13px] font-bold text-sky-700 ring-1 ring-sky-200"
            >
              <MapPin className="h-4 w-4" /> Google Maps এ আশেপাশে খুঁজুন
            </a>
          </div>
        ) : (
          list.map((s) => (
            <article
              key={s.id}
              className="bg-white rounded-2xl p-4 shadow-sm ring-1 ring-emerald-100"
            >
              <div className="flex items-start gap-2">
                <div className="flex-1 min-w-0">
                  <h2 className="font-bold text-gray-900 inline-flex items-center gap-1">
                    {s.name}
                    {s.is_verified && (
                      <BadgeCheck className="h-4 w-4 text-emerald-600" aria-label="যাচাইকৃত" />
                    )}
                  </h2>
                  <p className="text-[12px] text-gray-500">
                    {[s.address, s.upazila, s.district].filter(Boolean).join(", ")}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {s.categories.map((c) => (
                      <span
                        key={c}
                        className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-800"
                      >
                        {SHOP_CATEGORIES[c]}
                      </span>
                    ))}
                  </div>
                </div>
                {s.km !== null && (
                  <span className="shrink-0 text-[12px] font-bold text-emerald-700">
                    {toBn(s.km < 10 ? s.km.toFixed(1) : Math.round(s.km))} কিমি
                  </span>
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {s.phone && (
                  <a
                    href={`tel:${s.phone}`}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1.5 text-[13px] font-bold text-white"
                  >
                    <Phone className="h-4 w-4" /> কল করুন
                  </a>
                )}
                <a
                  href={mapsLink(s)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-3 py-1.5 text-[13px] font-bold text-sky-700 ring-1 ring-sky-200"
                >
                  <Navigation className="h-4 w-4" /> পথ দেখুন
                </a>
                {isStaff && (
                  <button
                    onClick={() => verify(s)}
                    className="rounded-full px-3 py-1.5 text-[12px] font-bold ring-1 ring-emerald-200 text-emerald-700"
                  >
                    {s.is_verified ? "যাচাই তুলে নিন" : "যাচাই করুন"}
                  </button>
                )}
                {(s.added_by === user?.id || isStaff) && (
                  <button
                    onClick={() => remove(s.id)}
                    aria-label="মুছুন"
                    className="ml-auto text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </article>
          ))
        )}
      </section>

      <button
        onClick={() => setAdding(true)}
        className="fixed bottom-24 right-5 md:right-[calc(50%-300px)] z-40 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-lg"
      >
        <Plus className="h-4 w-4" /> দোকান যোগ করুন
      </button>

      {adding && (
        <AddShopSheet
          defaultDistrict={district}
          defaultUpazila={upazila}
          here={here}
          onLocate={request}
          onClose={() => setAdding(false)}
        />
      )}
    </main>
  );
}

function AddShopSheet({
  defaultDistrict,
  defaultUpazila,
  here,
  onLocate,
  onClose,
}: {
  defaultDistrict: string;
  defaultUpazila: string;
  here: { lat: number; lng: number } | null;
  onLocate: () => void;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [district, setDistrict] = useState(defaultDistrict);
  const [upazila, setUpazila] = useState(defaultUpazila);
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [cats, setCats] = useState<ShopCategory[]>([]);
  const [atShop, setAtShop] = useState(false);
  const [saving, setSaving] = useState(false);

  async function save() {
    if (name.trim().length < 2) return toast.error("দোকানের নাম লিখুন");
    if (!district) return toast.error("জেলা বাছাই করুন");
    if (cats.length === 0) return toast.error("দোকানে কী পাওয়া যায় বাছাই করুন");
    let normPhone: string | null = null;
    if (phone.trim()) {
      normPhone = normalizeBdPhone(phone);
      if (!normPhone) return toast.error("সঠিক মোবাইল নম্বর লিখুন");
    }
    setSaving(true);
    const { error } = await supabase.from("agri_shops").insert({
      name: name.trim(),
      district,
      upazila: upazila || null,
      address: address.trim() || null,
      phone: normPhone,
      categories: cats,
      lat: atShop && here ? here.lat : null,
      lng: atShop && here ? here.lng : null,
    } as never);
    setSaving(false);
    if (error) return toast.error("সংরক্ষণ হয়নি");
    toast.success("দোকান যোগ হয়েছে, ধন্যবাদ!");
    qc.invalidateQueries({ queryKey: ["agri-shops"] });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-end md:items-center justify-center">
      <div className="w-full md:max-w-[520px] bg-white rounded-t-3xl md:rounded-3xl p-5 space-y-3 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">নতুন দোকান যোগ করুন</h2>
          <button onClick={onClose} aria-label="বন্ধ করুন">
            <X className="h-5 w-5" />
          </button>
        </div>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={120}
          placeholder="দোকানের নাম"
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
        />
        <div className="flex flex-wrap gap-2">
          {(Object.keys(SHOP_CATEGORIES) as ShopCategory[]).map((c) => {
            const on = cats.includes(c);
            return (
              <button
                key={c}
                type="button"
                onClick={() => setCats(on ? cats.filter((x) => x !== c) : [...cats, c])}
                className={`min-h-10 px-3.5 py-1.5 rounded-full text-[13px] font-bold ring-1 ${
                  on
                    ? "bg-emerald-600 text-white ring-emerald-600"
                    : "bg-white text-gray-700 ring-gray-200"
                }`}
              >
                {SHOP_CATEGORIES[c]}
              </button>
            );
          })}
        </div>
        <DistrictUpazilaPicker
          district={district}
          upazila={upazila}
          onDistrictChange={setDistrict}
          onUpazilaChange={setUpazila}
          layout="row"
          required
        />
        <input
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          maxLength={300}
          placeholder="ঠিকানা / বাজারের নাম (ঐচ্ছিক)"
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
        />
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          inputMode="tel"
          placeholder="দোকানের মোবাইল নম্বর (ঐচ্ছিক)"
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
        />
        <label className="flex items-center gap-2 text-[13px] text-gray-700">
          <input
            type="checkbox"
            checked={atShop}
            onChange={(e) => {
              setAtShop(e.target.checked);
              if (e.target.checked && !here) onLocate();
            }}
          />
          আমি এখন দোকানেই আছি (ম্যাপে লোকেশন সংরক্ষণ করুন)
        </label>
        {atShop && !here && <p className="text-[12px] text-amber-700">লোকেশন নেওয়া হচ্ছে…</p>}
        <button
          onClick={save}
          disabled={saving}
          className="w-full py-2.5 rounded-full bg-emerald-600 text-white text-sm font-bold disabled:opacity-60"
        >
          {saving ? "সংরক্ষণ হচ্ছে…" : "সংরক্ষণ করুন"}
        </button>
      </div>
    </div>
  );
}
