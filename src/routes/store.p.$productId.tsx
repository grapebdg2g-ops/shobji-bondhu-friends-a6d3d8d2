import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ShieldCheck, Minus, Plus, ShoppingCart } from "lucide-react";
import { PageHeader } from "@/components/krishi/page-header";
import { LoadingSpinner } from "@/components/krishi/loading-spinner";
import { ProductThumb } from "@/components/store/product-thumb";
import { ProductReviews } from "@/components/store/product-reviews";
import { PRODUCT_COLUMNS, cart, storeDb, taka, useCartCount, type StoreProduct } from "@/lib/store";
import { STORE_CATEGORIES, tagLabel, tagsInText } from "@/lib/store-tags";
import { getChemicalInfo } from "@/data/crop-knowledge";
import { CROP_PEST_INDEX } from "@/data/crop-pesticide-index";
import { toBn } from "@/lib/bn";
import { toast } from "sonner";

export const Route = createFileRoute("/store/p/$productId")({
  head: () => ({ meta: [{ title: "পণ্য — কৃষক বন্ধু স্টোর" }] }),
  component: ProductPage,
});

/** Diseases/pests in the app's own guide whose sourced spray uses exactly these ingredients. */
function usesFor(tags: string[]) {
  if (!tags.length) return [];
  const key = [...tags].sort().join("|");
  const out: { name: string; crops: string }[] = [];
  for (const e of CROP_PEST_INDEX) {
    if (e.chemicals.some((c) => [...tagsInText(c.name)].sort().join("|") === key))
      out.push({ name: e.name, crops: e.cropList.slice(0, 4).join(", ") });
  }
  return out.slice(0, 8);
}

function ProductPage() {
  const { productId } = Route.useParams();
  const navigate = useNavigate();
  const cartCount = useCartCount();
  const [qty, setQty] = useState(1);
  const { data: p, isLoading } = useQuery({
    queryKey: ["store", "product", productId],
    queryFn: async (): Promise<StoreProduct | null> => {
      const { data } = await storeDb
        .from("store_products")
        .select(PRODUCT_COLUMNS)
        .eq("id", productId)
        .maybeSingle();
      return (data as StoreProduct | null) ?? null;
    },
  });

  if (isLoading) return <LoadingSpinner className="py-20" />;
  if (!p)
    return (
      <main className="min-h-screen bg-background pb-28">
        <PageHeader title="পণ্য পাওয়া যায়নি" backTo="/store" />
        <p className="p-6 text-center text-muted-foreground">এই পণ্যটি এখন আর পাওয়া যাচ্ছে না।</p>
      </main>
    );

  const info =
    p.ingredient_ids.length === 1 ? getChemicalInfo(tagLabel(p.ingredient_ids[0])) : null;
  const phi = p.phi_days ?? info?.phiDays ?? null;
  const uses = usesFor(p.ingredient_ids);
  const out = p.stock <= 0;

  return (
    <main className="min-h-screen bg-background pb-36">
      <PageHeader title={p.name} subtitle={STORE_CATEGORIES[p.category]} backTo="/store" />
      <div className="mx-auto max-w-3xl space-y-3 px-4 pt-4">
        <ProductThumb
          src={p.image_url}
          category={p.category}
          alt={p.name}
          className={`mx-auto w-full max-w-sm rounded-3xl ring-1 ring-border ${p.image_url ? "aspect-square" : "h-40"}`}
        />

        <section className="rounded-2xl bg-card p-4 ring-1 ring-border">
          <h2 className="text-lg font-bold text-foreground">
            {p.name} · {p.pack_size}
          </h2>
          {p.brand && <p className="text-sm text-muted-foreground">{p.brand}</p>}
          <p className="mt-1 flex flex-wrap items-baseline gap-2">
            <b className="text-2xl text-foreground">{taka(p.price)}</b>
            {p.mrp && p.mrp > p.price && (
              <s className="text-sm text-muted-foreground">{taka(p.mrp)}</s>
            )}
            <span
              className={`rounded-md px-2 py-0.5 text-xs font-bold ${out ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}
            >
              {out ? "স্টকে নেই" : "স্টকে আছে"}
            </span>
          </p>
          {(p.ingredient_ids.length > 0 || p.ingredient_label) && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {p.ingredient_label && (
                <span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-bold text-primary">
                  {p.ingredient_label}
                </span>
              )}
              {p.ingredient_ids.map((t) => (
                <Link
                  key={t}
                  to="/store"
                  search={{ tags: t }}
                  className="rounded-md bg-orange-50 px-2 py-0.5 text-xs font-bold text-orange-800"
                >
                  {tagLabel(t)}
                </Link>
              ))}
              {info && (
                <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-bold text-muted-foreground">
                  {info.system} {info.group}
                </span>
              )}
            </div>
          )}
        </section>

        {p.description && (
          <section className="rounded-2xl bg-card p-4 ring-1 ring-border">
            <h3 className="font-bold text-foreground">বিবরণ</h3>
            <p className="mt-1 whitespace-pre-line text-sm text-foreground/90">{p.description}</p>
          </section>
        )}

        {uses.length > 0 && (
          <section className="rounded-2xl bg-card p-4 ring-1 ring-border">
            <h3 className="font-bold text-foreground">অ্যাপের গাইডে যে সমস্যায় এই উপাদান আছে</h3>
            <ul className="mt-1 space-y-1 text-sm">
              {uses.map((u) => (
                <li key={u.name + u.crops}>
                  <b>{u.name}</b> <span className="text-muted-foreground">({u.crops})</span>
                </li>
              ))}
            </ul>
            <Link
              to="/ai-bondhu/pesticide"
              className="mt-2 inline-block text-xs font-bold text-primary"
            >
              মাত্রা ও উৎস দেখুন বালাইনাশক গাইডে →
            </Link>
          </section>
        )}

        {(p.category === "fungicide" || p.category === "insecticide" || phi !== null) && (
          <section className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-950 ring-1 ring-amber-200">
            <h3 className="flex items-center gap-1.5 font-bold">
              <ShieldCheck className="h-4 w-4" /> নিরাপত্তা
            </h3>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              <li>বোতল/প্যাকেটের লেবেলের মাত্রা মানুন, বেশি দেবেন না।</li>
              {phi !== null && <li>ফসল তোলার অন্তত {toBn(phi)} দিন আগে স্প্রে বন্ধ করুন।</li>}
              <li>স্প্রের সময় মাস্ক, গ্লাভস পরুন; বাচ্চাদের নাগালের বাইরে রাখুন।</li>
              {info?.safety && <li>{info.safety}</li>}
            </ul>
          </section>
        )}

        <ProductReviews productId={p.id} />

        {p.dae_reg_no && (
          <p className="text-center text-xs text-muted-foreground">
            DAE নিবন্ধন নম্বর: {p.dae_reg_no}
          </p>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-16 z-30 border-t border-border bg-card/95 px-4 py-3 backdrop-blur md:bottom-0">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <div className="flex items-center rounded-xl ring-1 ring-border">
            <button
              type="button"
              aria-label="কম"
              className="flex h-11 w-11 items-center justify-center"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-8 text-center font-bold">{toBn(qty)}</span>
            <button
              type="button"
              aria-label="বেশি"
              className="flex h-11 w-11 items-center justify-center"
              onClick={() => setQty((q) => Math.min(50, q + 1))}
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <button
            type="button"
            disabled={out}
            onClick={() => {
              cart.add(p.id, qty, "store");
              toast.success("কার্টে যোগ হয়েছে");
              navigate({ to: "/store/cart" });
            }}
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-orange-600 font-bold text-white disabled:bg-muted disabled:text-muted-foreground"
          >
            <ShoppingCart className="h-5 w-5" />
            {out ? "স্টকে নেই" : `অর্ডার করুন · ${taka(p.price * qty)}`}
          </button>
          {cartCount > 0 && (
            <Link to="/store/cart" className="text-xs font-bold text-primary">
              কার্ট ({toBn(cartCount)})
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
