// Data access and cart for the store (drizzle 0035). The generated Supabase
// types don't know the store tables until Lovable regenerates them, so these
// queries go through an untyped client with the row types written here.
import { useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { StoreCategory, StoreSurface } from "@/lib/store-tags";

export const storeDb = supabase as unknown as SupabaseClient;

export type StoreProduct = {
  id: string;
  name: string;
  brand: string | null;
  category: StoreCategory;
  pack_size: string;
  pack_grams: number | null;
  price: number;
  mrp: number | null;
  stock: number;
  image_url: string | null;
  description: string;
  ingredient_ids: string[];
  ingredient_label: string | null;
  crops: string[];
  dae_reg_no: string | null;
  phi_days: number | null;
  is_active: boolean;
  pin: number;
};

export type StoreSettings = {
  is_open: boolean;
  default_delivery_fee: number;
  free_delivery_over: number | null;
  cod_enabled: boolean;
  bkash_number: string | null;
  nagad_number: string | null;
  support_phone: string | null;
  surfaces: Partial<Record<StoreSurface, boolean>>;
};

export type DeliveryZone = {
  district: string;
  fee: number;
  days: string | null;
  cod_enabled: boolean;
  is_active: boolean;
};

export type OrderStatus = "pending" | "confirmed" | "shipped" | "delivered" | "cancelled";
export type PaymentStatus = "unpaid" | "submitted" | "verified" | "rejected";
export type PaymentMethod = "cod" | "bkash" | "nagad";

export type StoreOrder = {
  id: string;
  order_no: number;
  user_id: string;
  customer_name: string;
  phone: string;
  district: string;
  upazila: string | null;
  address: string;
  note: string | null;
  subtotal: number;
  delivery_fee: number;
  total: number;
  payment_method: PaymentMethod;
  trx_id: string | null;
  payer_phone: string | null;
  payment_status: PaymentStatus;
  status: OrderStatus;
  source: string | null;
  tracking: string | null;
  admin_note: string | null;
  created_at: string;
  store_order_items?: {
    name: string;
    pack_size: string;
    unit_price: number;
    qty: number;
    line_total: number;
  }[];
};

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "নতুন",
  confirmed: "নিশ্চিত",
  shipped: "পাঠানো হয়েছে",
  delivered: "পৌঁছেছে",
  cancelled: "বাতিল",
};
export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  cod: "পণ্য হাতে পেয়ে টাকা",
  bkash: "বিকাশ",
  nagad: "নগদ",
};
export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  unpaid: "টাকা বাকি",
  submitted: "TrxID যাচাই বাকি",
  verified: "টাকা পাওয়া গেছে",
  rejected: "TrxID মেলেনি",
};

export const PRODUCT_COLUMNS =
  "id,name,brand,category,pack_size,pack_grams,price,mrp,stock,image_url,description,ingredient_ids,ingredient_label,crops,dae_reg_no,phi_days,is_active,pin";

/** Every active product. The catalogue is small, so one cached list serves all cards. */
export function useStoreProducts() {
  return useQuery({
    queryKey: ["store", "products"],
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<StoreProduct[]> => {
      const { data, error } = await storeDb
        .from("store_products")
        .select(PRODUCT_COLUMNS)
        .eq("is_active", true)
        .order("pin", { ascending: false })
        .order("price")
        .limit(1000);
      if (error) throw error;
      return (data ?? []) as StoreProduct[];
    },
  });
}

export function useStoreSettings() {
  return useQuery({
    queryKey: ["store", "settings"],
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<StoreSettings | null> => {
      const { data, error } = await storeDb
        .from("store_settings")
        .select("*")
        .eq("id", 1)
        .maybeSingle();
      if (error) throw error;
      return (data as StoreSettings | null) ?? null;
    },
  });
}

export function surfaceEnabled(settings: StoreSettings | null | undefined, surface: StoreSurface) {
  if (!settings || !settings.is_open) return false;
  return settings.surfaces?.[surface] !== false;
}

export function taka(n: number) {
  return "৳" + Math.round(n).toLocaleString("bn-BD");
}

// ── Cart (this device only) ──────────────────────────────────────────────────
export type CartItem = { productId: string; qty: number; source?: string };
const CART_KEY = "kb-store-cart-v1";
const listeners = new Set<() => void>();
let cache: CartItem[] | null = null;
const EMPTY: CartItem[] = [];

function read(): CartItem[] {
  if (cache) return cache;
  try {
    const raw = typeof localStorage === "undefined" ? null : localStorage.getItem(CART_KEY);
    const parsed = raw ? (JSON.parse(raw) as CartItem[]) : [];
    cache = Array.isArray(parsed)
      ? parsed.filter(
          (i) => typeof i?.productId === "string" && Number.isInteger(i.qty) && i.qty > 0,
        )
      : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(items: CartItem[]) {
  cache = items;
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  } catch {
    /* private mode: cart lives for this page only */
  }
  listeners.forEach((l) => l());
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === CART_KEY) {
      cache = null;
      listeners.forEach((l) => l());
    }
  });
}

export const cart = {
  add(productId: string, qty = 1, source?: string) {
    const items = read();
    const found = items.find((i) => i.productId === productId);
    write(
      found
        ? items.map((i) =>
            i.productId === productId ? { ...i, qty: Math.min(50, i.qty + qty) } : i,
          )
        : [...items, { productId, qty: Math.min(50, qty), source }],
    );
  },
  setQty(productId: string, qty: number) {
    const items = read();
    write(
      qty <= 0
        ? items.filter((i) => i.productId !== productId)
        : items.map((i) => (i.productId === productId ? { ...i, qty: Math.min(50, qty) } : i)),
    );
  },
  clear() {
    write([]);
  },
};

export function useCart() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    read,
    () => EMPTY,
  );
}

export function useCartCount() {
  const items = useCart();
  return items.reduce((s, i) => s + i.qty, 0);
}
