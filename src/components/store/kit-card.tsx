import { Link, useNavigate } from "@tanstack/react-router";
import { PackagePlus } from "lucide-react";
import { toast } from "sonner";
import { ProductThumb } from "@/components/store/product-thumb";
import { bundlePrice, cart, taka, type StoreBundle, type StoreProduct } from "@/lib/store";
import { toBn } from "@/lib/bn";

/** A season kit: its products, kit price, and one button to put it all in the cart. */
export function KitCard({ kit, products }: { kit: StoreBundle; products: StoreProduct[] }) {
  const navigate = useNavigate();
  const price = bundlePrice(kit, products);
  const items = kit.store_bundle_items
    .map((i) => ({ ...i, p: products.find((p) => p.id === i.product_id) }))
    .filter((i): i is typeof i & { p: StoreProduct } => !!i.p);
  return (
    <li className="flex w-[17rem] shrink-0 flex-col rounded-2xl bg-gradient-to-br from-emerald-50 to-lime-50 p-3 ring-1 ring-emerald-200">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-bold text-foreground">{kit.name}</p>
          {kit.crop && <p className="text-xs text-emerald-800">{kit.crop}</p>}
        </div>
        {kit.discount_pct > 0 && (
          <span className="shrink-0 rounded-full bg-orange-600 px-2 py-0.5 text-[11px] font-black text-white">
            {toBn(kit.discount_pct)}% ছাড়
          </span>
        )}
      </div>
      {kit.description && (
        <p className="mt-1 line-clamp-2 text-xs text-foreground/80">{kit.description}</p>
      )}
      <ul className="mt-2 space-y-1">
        {items.map((i) => (
          <li key={i.product_id}>
            <Link
              to="/store/p/$productId"
              params={{ productId: i.product_id }}
              className="flex items-center gap-2 text-xs"
            >
              <ProductThumb
                src={i.p.image_url}
                category={i.p.category}
                alt=""
                className="h-8 w-8 shrink-0 rounded-lg"
              />
              <span className="min-w-0 flex-1 truncate">
                {i.p.name} · {i.p.pack_size}
              </span>
              <span className="font-bold">×{toBn(i.qty)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-auto flex items-center justify-between gap-2 pt-3">
        {price ? (
          <span className="whitespace-nowrap">
            <b className="text-base text-foreground">{taka(price.total)}</b>
            {price.off > 0 && (
              <s className="ml-1 text-xs text-muted-foreground">{taka(price.full)}</s>
            )}
          </span>
        ) : (
          <span className="text-xs font-bold text-red-700">একটি পণ্য স্টকে নেই</span>
        )}
        <button
          type="button"
          disabled={!price}
          onClick={() => {
            cart.addBundle(kit.id, kit.store_bundle_items);
            toast.success(`${kit.name} কার্টে যোগ হয়েছে`);
            navigate({ to: "/store/cart" });
          }}
          className="inline-flex min-h-10 items-center gap-1 rounded-xl bg-orange-600 px-3 text-xs font-bold text-white disabled:bg-muted disabled:text-muted-foreground"
        >
          <PackagePlus className="h-4 w-4" /> কিট নিন
        </button>
      </div>
    </li>
  );
}
