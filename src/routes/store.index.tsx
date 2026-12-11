import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Search, ShoppingCart, PackageCheck, X, ShoppingBag, BadgePercent } from "lucide-react";
import { useUser } from "@/contexts/user-context";
import { PageHeader } from "@/components/krishi/page-header";
import { LoadingSpinner } from "@/components/krishi/loading-spinner";
import { ErrorMessage } from "@/components/krishi/error-message";
import { ProductThumb, CATEGORY_STYLE } from "@/components/store/product-thumb";
import { AddToCartButton } from "@/components/store/add-to-cart";
import { KitCard } from "@/components/store/kit-card";
import { Stars } from "@/components/store/stars";
import {
  rememberAgentCode,
  taka,
  useCartCount,
  useMyAgent,
  useStoreBundles,
  useStoreProducts,
  useStoreSettings,
  type StoreProduct,
} from "@/lib/store";
import {
  STORE_CATEGORIES,
  TAG_BY_ID,
  matchProducts,
  tagLabel,
  tagsInText,
  type StoreCategory,
} from "@/lib/store-tags";
import { toBn } from "@/lib/bn";
import { cn } from "@/lib/utils";

type StoreSearch = { tags?: string; cat?: StoreCategory; ref?: string };

export const Route = createFileRoute("/store/")({
  validateSearch: (s: Record<string, unknown>): StoreSearch => {
    const out: StoreSearch = {};
    if (typeof s.tags === "string") {
      const ids = s.tags
        .split(",")
        .filter((t) => TAG_BY_ID.has(t))
        .slice(0, 4);
      if (ids.length) out.tags = ids.join(",");
    }
    if (typeof s.cat === "string" && s.cat in STORE_CATEGORIES) out.cat = s.cat as StoreCategory;
    if (typeof s.ref === "string" && /^[A-Za-z0-9]{4,12}$/.test(s.ref))
      out.ref = s.ref.toUpperCase();
    return out;
  },
  head: () => ({ meta: [{ title: "স্টোর — কৃষক বন্ধু" }] }),
  component: StorePage,
});

function StorePage() {
  const { tags, cat, ref } = Route.useSearch();
  const { user } = useUser();
  const { data: agent } = useMyAgent(user?.id);
  useEffect(() => {
    if (ref) rememberAgentCode(ref);
  }, [ref]);
  const navigate = useNavigate({ from: "/store/" });
  const { data: products = [], isLoading, isError, refetch } = useStoreProducts();
  const { data: settings } = useStoreSettings();
  const { data: kits = [] } = useStoreBundles();
  const cartCount = useCartCount();
  const [q, setQ] = useState("");
  const [withMixes, setWithMixes] = useState(false);

  const tagList = useMemo(() => (tags ? tags.split(",") : []), [tags]);

  const list = useMemo(() => {
    let items: StoreProduct[] = products;
    if (tagList.length) {
      const m = matchProducts(products, tagList);
      items = withMixes ? [...m.exact, ...m.mixes] : m.exact.length ? m.exact : m.mixes;
    }
    if (cat) items = items.filter((p) => p.category === cat);
    const term = q.trim().toLowerCase();
    if (term) {
      const qTags = tagsInText(term);
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(term) ||
          (p.brand ?? "").toLowerCase().includes(term) ||
          (p.ingredient_label ?? "").toLowerCase().includes(term) ||
          qTags.some((t) => p.ingredient_ids.includes(t)),
      );
    }
    return items;
  }, [products, tagList, withMixes, cat, q]);

  const mixCount = useMemo(
    () => (tagList.length ? matchProducts(products, tagList).mixes.length : 0),
    [products, tagList],
  );
  const usedCats = useMemo(
    () =>
      (Object.keys(STORE_CATEGORIES) as StoreCategory[]).filter((c) =>
        products.some((p) => p.category === c),
      ),
    [products],
  );

  return (
    <main className="min-h-screen bg-background pb-28">
      <PageHeader
        title="কৃষক বন্ধু স্টোর"
        subtitle="ঔষধ, অণুসার ও জৈব সার বাড়িতে পৌঁছে দেওয়া হয়"
        backTo="/dashboard"
        icon={<ShoppingBag className="h-6 w-6 shrink-0" />}
        action={
          <Link
            to="/store/cart"
            aria-label={`কার্ট, ${cartCount}টি পণ্য`}
            className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white"
          >
            <ShoppingCart className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-black">
                {toBn(cartCount)}
              </span>
            )}
          </Link>
        }
      >
        <label className="mt-4 flex items-center gap-2 rounded-2xl bg-white px-3.5 text-foreground shadow-sm">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            id="store-search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ঔষধ, সার বা উপাদানের নাম লিখুন"
            className="min-h-11 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
          />
        </label>
      </PageHeader>

      <div className="mx-auto max-w-3xl px-4">
        {settings && !settings.is_open && (
          <p className="mt-4 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
            স্টোর এখন সাময়িক বন্ধ আছে। পণ্য দেখা যাবে, তবে অর্ডার নেওয়া হচ্ছে না।
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <Link
            to="/store/orders"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-card px-3.5 text-sm font-bold text-primary ring-1 ring-border"
          >
            <PackageCheck className="h-4 w-4" /> আমার অর্ডার
          </Link>
          {agent?.dash && (
            <Link
              to="/store/agent"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-card px-3.5 text-sm font-bold text-orange-700 ring-1 ring-orange-200"
            >
              <BadgePercent className="h-4 w-4" /> এজেন্ট প্যানেল
            </Link>
          )}
          <span className="text-xs text-muted-foreground">{toBn(list.length)}টি পণ্য</span>
        </div>

        {tagList.length > 0 && (
          <div className="mt-3 rounded-2xl bg-orange-50 p-3 ring-1 ring-orange-200">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-orange-900">
                {tagList.map(tagLabel).join(" + ")} আছে এমন পণ্য
              </p>
              <button
                type="button"
                onClick={() => navigate({ search: (s) => ({ ...s, tags: undefined }) })}
                className="flex h-9 w-9 items-center justify-center rounded-full text-orange-900 hover:bg-orange-100"
                aria-label="উপাদানের ফিল্টার সরান"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {mixCount > 0 && (
              <div className="mt-2 flex gap-2">
                <Chip on={!withMixes} onClick={() => setWithMixes(false)}>
                  শুধু এই উপাদান
                </Chip>
                <Chip on={withMixes} onClick={() => setWithMixes(true)}>
                  মিশ্রণসহ ({toBn(mixCount)})
                </Chip>
              </div>
            )}
          </div>
        )}

        {usedCats.length > 1 && (
          <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {usedCats.map((c) => {
              const s = CATEGORY_STYLE[c];
              const on = cat === c;
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    navigate({ search: (prev) => ({ ...prev, cat: on ? undefined : c }) })
                  }
                  className={cn(
                    "flex min-h-[4.5rem] w-[4.75rem] shrink-0 flex-col items-center justify-center gap-1 rounded-2xl p-1.5 text-center text-[11px] font-bold ring-1 transition",
                    on
                      ? "bg-primary text-primary-foreground ring-primary"
                      : "bg-card text-foreground ring-border",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-full",
                      on ? "bg-white/20" : s.bg,
                      on ? "" : s.fg,
                    )}
                  >
                    <s.Icon className="h-4 w-4" />
                  </span>
                  <span className="leading-tight">{STORE_CATEGORIES[c]}</span>
                </button>
              );
            })}
          </div>
        )}

        {kits.length > 0 && !tagList.length && !cat && !q.trim() && (
          <section className="mt-4">
            <h2 className="text-sm font-bold text-foreground">মৌসুমের কিট</h2>
            <p className="text-xs text-muted-foreground">এক সাথে কিনলে কম দামে</p>
            <ul className="-mx-4 mt-2 flex gap-3 overflow-x-auto px-4 pb-1">
              {kits.map((k) => (
                <KitCard key={k.id} kit={k} products={products} />
              ))}
            </ul>
          </section>
        )}

        <section className="mt-4">
          {isLoading ? (
            <LoadingSpinner />
          ) : isError ? (
            <ErrorMessage title="পণ্য লোড হয়নি" onRetry={() => refetch()} />
          ) : list.length === 0 ? (
            <div className="rounded-2xl bg-card p-8 text-center ring-1 ring-border">
              <ShoppingBag className="mx-auto h-10 w-10 text-muted-foreground/50" />
              <p className="mt-2 text-sm text-muted-foreground">
                {products.length === 0
                  ? "স্টোরে শিগগিরই পণ্য আসছে।"
                  : "এই খোঁজে কোনো পণ্য পাওয়া যায়নি।"}
              </p>
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {list.map((p) => (
                <ProductCard key={p.id} p={p} />
              ))}
            </ul>
          )}
        </section>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          সব পণ্য আসল ও সরকারি নিবন্ধিত। পরিশোধ: পণ্য হাতে পেয়ে, বা বিকাশ/নগদ।
        </p>
      </div>
    </main>
  );
}

function Chip({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "min-h-9 rounded-full border-[1.5px] px-3 text-xs font-bold",
        on
          ? "border-primary bg-primary text-primary-foreground"
          : "border-primary/40 bg-card text-primary",
      )}
    >
      {children}
    </button>
  );
}

function ProductCard({ p }: { p: StoreProduct }) {
  return (
    <li className="flex flex-col overflow-hidden rounded-2xl bg-card ring-1 ring-border">
      <Link to="/store/p/$productId" params={{ productId: p.id }} className="block">
        <ProductThumb
          src={p.image_url}
          category={p.category}
          alt={p.name}
          className="aspect-[4/3] w-full"
        />
        <div className="px-2.5 pt-2">
          <p className="line-clamp-2 text-[13px] font-bold leading-snug text-foreground">
            {p.name}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
            {p.pack_size}
            {p.ingredient_label ? ` · ${p.ingredient_label}` : ""}
          </p>
          {(p.rating_count ?? 0) > 0 && (
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
              <Stars value={Number(p.rating_avg ?? 0)} className="[&_svg]:h-3 [&_svg]:w-3" />(
              {toBn(p.rating_count ?? 0)})
            </p>
          )}
        </div>
      </Link>
      <div className="mt-auto flex items-center justify-between gap-1 px-2.5 pb-2.5 pt-1.5">
        <span className="whitespace-nowrap">
          <b className="text-sm text-foreground">{taka(p.price)}</b>
          {p.mrp && p.mrp > p.price ? (
            <s className="ml-1 text-[11px] text-muted-foreground">{taka(p.mrp)}</s>
          ) : null}
        </span>
        <AddToCartButton product={p} source="store" label="" className="h-9 min-w-9 px-2" />
      </div>
    </li>
  );
}
