import { Check, Plus } from "lucide-react";
import { toast } from "sonner";
import { cart, useCart, type StoreProduct } from "@/lib/store";
import { toBn } from "@/lib/bn";
import { cn } from "@/lib/utils";

/** Small orange add button; shows the quantity already in the cart. */
export function AddToCartButton({
  product,
  qty = 1,
  source,
  className,
  label = "কার্টে",
}: {
  product: Pick<StoreProduct, "id" | "name" | "stock">;
  qty?: number;
  source?: string;
  className?: string;
  label?: string;
}) {
  const items = useCart();
  const inCart = items.find((i) => i.productId === product.id)?.qty ?? 0;
  const out = product.stock <= 0;
  return (
    <button
      type="button"
      disabled={out}
      onClick={() => {
        cart.add(product.id, qty, source);
        toast.success(`${product.name} কার্টে যোগ হয়েছে`);
      }}
      className={cn(
        "inline-flex min-h-9 items-center justify-center gap-1 whitespace-nowrap rounded-xl px-3 text-xs font-bold transition active:scale-95",
        out
          ? "bg-muted text-muted-foreground"
          : inCart
            ? "bg-orange-100 text-orange-800"
            : "bg-orange-600 text-white shadow-sm hover:bg-orange-700",
        className,
      )}
      aria-label={out ? `${product.name} স্টকে নেই` : `${product.name} কার্টে যোগ করুন`}
    >
      {out ? (
        "স্টকে নেই"
      ) : inCart ? (
        <>
          <Check className="h-3.5 w-3.5" /> {toBn(inCart)}টি
        </>
      ) : (
        <>
          <Plus className="h-3.5 w-3.5" strokeWidth={3} /> {label}
        </>
      )}
    </button>
  );
}
