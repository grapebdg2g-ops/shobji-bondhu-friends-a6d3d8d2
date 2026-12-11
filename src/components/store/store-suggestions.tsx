import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ShoppingBag, ChevronRight, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import {
  cart,
  surfaceEnabled,
  taka,
  useStoreProducts,
  useStoreSettings,
  type StoreProduct,
} from "@/lib/store";
import {
  matchProducts,
  packsFor,
  recommendationsFromText,
  tagLabel,
  tagsInText,
  type StoreSurface,
} from "@/lib/store-tags";
import { toBn } from "@/lib/bn";
import { ProductThumb } from "./product-thumb";
import { AddToCartButton } from "./add-to-cart";
import { cn } from "@/lib/utils";

type Group = { key: string; tags: string[]; label: string; items: StoreProduct[]; isMix: boolean };

/** Builds one group per recommended ingredient set that has products. */
export function useSuggestionGroups(recs: string[][]) {
  const { data: products = [] } = useStoreProducts();
  return useMemo(() => {
    const groups: Group[] = [];
    for (const tags of recs) {
      const { exact, mixes } = matchProducts(products, tags);
      const items = exact.length ? exact : mixes;
      if (!items.length) continue;
      groups.push({
        key: tags.join("+"),
        tags,
        label: tags.map(tagLabel).join(" + "),
        items,
        isMix: !exact.length,
      });
    }
    return groups;
  }, [products, recs]);
}

function fmtKg(kg: number) {
  return kg >= 1 ? `${toBn(+kg.toFixed(1))} কেজি` : `${toBn(Math.round(kg * 1000))} গ্রাম`;
}

/**
 * "আমাদের স্টোরে পাওয়া যায়" card under advice. Shows only the owner's products
 * whose ingredients match the advice; renders nothing when none match or when the
 * admin switched this place off. `needs` (tag id → kg) turns on pack counting.
 */
export function StoreSuggestions({
  recs,
  surface,
  needs,
  className,
}: {
  recs: string[][];
  surface: StoreSurface;
  needs?: Record<string, number>;
  className?: string;
}) {
  const { data: settings } = useStoreSettings();
  const groups = useSuggestionGroups(recs);
  const [active, setActive] = useState(0);
  if (!surfaceEnabled(settings, surface) || !groups.length) return null;
  const g = groups[Math.min(active, groups.length - 1)];
  const need = needs && g.tags.length === 1 ? needs[g.tags[0]] : undefined;
  const shown = g.items.slice(0, 3);

  const addAll = () => {
    let n = 0;
    for (const grp of groups) {
      const p = grp.items.find((x) => x.stock > 0);
      if (!p) continue;
      const kg = needs?.[grp.tags[0]];
      cart.add(p.id, (kg && packsFor(kg, p.pack_grams)) || 1, surface);
      n++;
    }
    if (n) toast.success(`${toBn(n)}টি পণ্য কার্টে যোগ হয়েছে`);
  };

  return (
    <section
      aria-label="আমাদের স্টোরে পাওয়া যায়"
      className={cn(
        "rounded-2xl border border-orange-200 bg-gradient-to-b from-orange-50/80 to-card p-3.5 shadow-sm",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-600 text-white">
            <ShoppingBag className="h-4 w-4" />
          </span>
          আমাদের স্টোরে পাওয়া যায়
        </h3>
        <span className="rounded-md bg-orange-100 px-2 py-0.5 text-[11px] font-bold text-orange-800">
          স্টোর
        </span>
      </div>

      {groups.length > 1 && (
        <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1" role="tablist">
          {groups.map((grp, i) => (
            <button
              key={grp.key}
              type="button"
              role="tab"
              aria-selected={i === active}
              onClick={() => setActive(i)}
              className={cn(
                "shrink-0 rounded-full border-[1.5px] px-3 py-1 text-xs font-bold transition",
                i === active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-primary/40 bg-card text-primary",
              )}
            >
              {grp.label} · {toBn(grp.items.length)}
            </button>
          ))}
        </div>
      )}

      {need !== undefined && (
        <p className="mt-2 text-xs text-muted-foreground">
          {g.label}: আপনার দরকার প্রায় <b className="text-foreground">{fmtKg(need)}</b>
        </p>
      )}
      {g.isMix && <p className="mt-2 text-xs text-muted-foreground">এই উপাদান আছে এমন মিশ্র পণ্য:</p>}

      <ul className="mt-1.5 divide-y divide-dashed divide-orange-200">
        {shown.map((p) => {
          const packs = need !== undefined ? packsFor(need, p.pack_grams) : null;
          return (
            <li key={p.id} className="flex items-center gap-3 py-2">
              <Link
                to="/store/p/$productId"
                params={{ productId: p.id }}
                className="flex min-w-0 flex-1 items-center gap-3"
              >
                <ProductThumb
                  src={p.image_url}
                  category={p.category}
                  alt=""
                  className="h-11 w-11 shrink-0 rounded-lg"
                />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-foreground">
                    {p.name}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {p.pack_size} · <b className="text-foreground">{taka(p.price)}</b>
                    {packs ? ` · ${toBn(packs)}টি প্যাক লাগবে` : ""}
                  </span>
                </span>
              </Link>
              <AddToCartButton
                product={p}
                qty={packs ?? 1}
                source={surface}
                label={packs && packs > 1 ? `${toBn(packs)}টি` : "কার্টে"}
              />
            </li>
          );
        })}
      </ul>

      <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/store"
          search={{ tags: g.tags.join(",") }}
          className="inline-flex min-h-9 items-center text-xs font-bold text-primary"
        >
          {g.label} আছে এমন সব পণ্য ({toBn(g.items.length)}) <ChevronRight className="h-3.5 w-3.5" />
        </Link>
        {needs && groups.length > 1 && (
          <button
            type="button"
            onClick={addAll}
            className="min-h-9 rounded-xl bg-orange-600 px-3 text-xs font-bold text-white active:scale-95"
          >
            সব একসাথে কার্টে
          </button>
        )}
      </div>
      <p className="mt-1 flex items-start gap-1.5 text-[11px] leading-snug text-muted-foreground">
        <ShieldCheck className="mt-px h-3.5 w-3.5 shrink-0" />
        পরামর্শ সরকারি উৎস থেকে, পণ্য আমাদের দোকানের। স্প্রের আগে লেবেলের মাত্রা ও ফসল তোলার আগের অপেক্ষার
        সময় মানুন।
      </p>
    </section>
  );
}

/** Tiny pill for dense lists (pesticide guide, stage guides): "স্টোরে ৩টি". */
export function StoreIngredientLink({ text, surface }: { text: string; surface: StoreSurface }) {
  const { data: settings } = useStoreSettings();
  const recs = useMemo(() => recsFor(text), [text]);
  const groups = useSuggestionGroups(recs);
  if (!surfaceEnabled(settings, surface) || !groups.length) return null;
  const g = groups[0];
  return (
    <Link
      to="/store"
      search={{ tags: g.tags.join(",") }}
      className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-bold text-orange-800 hover:bg-orange-200"
      aria-label={`${g.label}: আমাদের স্টোরে ${g.items.length}টি পণ্য`}
    >
      <ShoppingBag className="h-3 w-3" /> স্টোরে {toBn(g.items.length)}টি
    </Link>
  );
}

function recsFor(text: string) {
  // A single guide line names one product (or one mix); alternatives with "বা" stay separate.
  return recommendationsFromText(text);
}

/** Under the latest AI chat answer: products for ingredients the answer names. */
export function ChatStoreCard({ text }: { text: string }) {
  const recs = useMemo(() => recommendationsFromText(text), [text]);
  if (!recs.length) return null;
  return (
    <StoreSuggestions
      recs={recs}
      surface="chat"
      className="mt-2 w-full max-w-[85%] sm:max-w-[80%]"
    />
  );
}

/** Below the home search bar: "স্টোরে ম্যানকোজেব · ৩টি পণ্য" when the typed text names an ingredient. */
export function StoreSearchHint({ text }: { text: string }) {
  const { data: settings } = useStoreSettings();
  const recs = useMemo(() => {
    const ids = tagsInText(text);
    return ids.length ? [[ids[0]]] : [];
  }, [text]);
  const groups = useSuggestionGroups(recs);
  if (!surfaceEnabled(settings, "search") || !groups.length) return null;
  const g = groups[0];
  return (
    <Link
      to="/store"
      search={{ tags: g.tags.join(",") }}
      className="mt-2 flex min-h-11 items-center gap-2 rounded-xl bg-white/95 px-3 text-sm font-bold text-orange-800 shadow-sm"
    >
      <ShoppingBag className="h-4 w-4 shrink-0" />
      <span className="min-w-0 flex-1 truncate">
        স্টোরে {g.label}: {toBn(g.items.length)}টি পণ্য
      </span>
      <ChevronRight className="h-4 w-4 shrink-0" />
    </Link>
  );
}
