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
  // drizzle 0037 (absent until Lovable applies it)
  reorder_days?: number | null;
  low_stock_at?: number;
  rating_avg?: number | null;
  rating_count?: number;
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
  pro_discount_pct?: number;
  pro_free_delivery?: boolean;
  online_pay_enabled?: boolean;
};

export type DeliveryZone = {
  district: string;
  fee: number;
  days: string | null;
  cod_enabled: boolean;
  is_active: boolean;
};

export type OrderStatus = "pending" | "confirmed" | "shipped" | "delivered" | "cancelled";
export type PaymentStatus = "unpaid" | "submitted" | "verified" | "rejected" | "awaiting";
export type PaymentMethod = "cod" | "bkash" | "nagad" | "online";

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
  discount?: number;
  discount_note?: string | null;
  delivered_at?: string | null;
  store_order_items?: {
    name: string;
    pack_size: string;
    unit_price: number;
    qty: number;
    line_total: number;
    product_id?: string | null;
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
  online: "অনলাইনে পেমেন্ট",
};
export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  unpaid: "টাকা বাকি",
  submitted: "TrxID যাচাই বাকি",
  verified: "টাকা পাওয়া গেছে",
  rejected: "TrxID মেলেনি",
  awaiting: "অনলাইন পেমেন্ট বাকি",
};

// "*" so the newer optional columns (0037) appear when present without
// breaking the query before the migration is applied.
export const PRODUCT_COLUMNS = "*";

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

export type StoreBundle = {
  id: string;
  name: string;
  description: string;
  crop: string | null;
  image_url: string | null;
  discount_pct: number;
  is_active: boolean;
  pin: number;
  store_bundle_items: { product_id: string; qty: number }[];
};

/** Active season kits. Empty (not an error) until drizzle 0037 is applied. */
export function useStoreBundles(includeInactive = false) {
  return useQuery({
    queryKey: ["store", "bundles", includeInactive],
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<StoreBundle[]> => {
      let q = storeDb
        .from("store_bundles")
        .select("*, store_bundle_items(product_id, qty)")
        .order("pin", { ascending: false })
        .order("created_at", { ascending: false });
      if (!includeInactive) q = q.eq("is_active", true);
      const { data, error } = await q;
      if (error) return [];
      return (data ?? []) as StoreBundle[];
    },
  });
}

/** Price of a kit if every product is sold, else null. */
export function bundlePrice(b: StoreBundle, products: StoreProduct[]) {
  let full = 0;
  for (const it of b.store_bundle_items) {
    const p = products.find((x) => x.id === it.product_id);
    if (!p || p.stock < it.qty) return null;
    full += p.price * it.qty;
  }
  if (!b.store_bundle_items.length) return null;
  const off = Math.floor((full * b.discount_pct) / 100);
  return { full, off, total: full - off };
}

/** Is the signed-in farmer Pro right now? (own row is readable under RLS) */
export function useIsPro(userId: string | null | undefined) {
  return useQuery({
    queryKey: ["store", "is-pro", userId],
    enabled: !!userId,
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const { data } = await storeDb
        .from("pro_subscriptions")
        .select("status, expires_at")
        .eq("user_id", userId!)
        .eq("status", "active")
        .maybeSingle();
      const row = data as { expires_at: string | null } | null;
      return !!row && (!row.expires_at || new Date(row.expires_at) > new Date());
    },
  });
}

/**
 * Discount the server will give (mirrors place_store_order in drizzle 0037):
 * per line, the larger of a complete kit's percent and the Pro percent.
 */
export function estimateDiscount(
  lines: { productId: string; qty: number; bundleId?: string; price: number }[],
  bundles: StoreBundle[],
  proPct: number,
) {
  let off = 0;
  let kit = false;
  for (const l of lines) {
    let kitPct = 0;
    const b = l.bundleId ? bundles.find((x) => x.id === l.bundleId) : undefined;
    if (
      b &&
      b.store_bundle_items.some((i) => i.product_id === l.productId) &&
      b.store_bundle_items.every((i) =>
        lines.some((o) => o.productId === i.product_id && o.qty >= i.qty),
      )
    )
      kitPct = b.discount_pct;
    const pct = Math.max(kitPct, proPct);
    if (kitPct > 0 && kitPct >= proPct) kit = true;
    off += Math.floor((l.price * l.qty * pct) / 100);
  }
  return { off, kit };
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
export type CartItem = { productId: string; qty: number; source?: string; bundleId?: string };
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
  /** Put a whole kit in the cart (raises quantities to at least the kit's). */
  addBundle(bundleId: string, items: { product_id: string; qty: number }[]) {
    let next = read();
    for (const it of items) {
      const found = next.find((i) => i.productId === it.product_id);
      next = found
        ? next.map((i) =>
            i.productId === it.product_id ? { ...i, qty: Math.max(i.qty, it.qty), bundleId } : i,
          )
        : [...next, { productId: it.product_id, qty: it.qty, source: "kit", bundleId }];
    }
    write(next);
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

// ── Agents / dealers (drizzle 0038) ─────────────────────────────────────────
export type AgentDashboard = {
  agent: { code: string; name: string; commission_pct: number; is_active: boolean };
  pending: number;
  earned: number;
  paid: number;
  orders: {
    order_no: number;
    created_at: string;
    district: string;
    customer_name: string;
    total: number;
    status: OrderStatus;
    commission: number;
    commission_status: "pending" | "earned" | "void" | null;
    by_me: boolean;
  }[];
  payouts: { amount: number; method: string; reference: string | null; created_at: string }[];
};

/**
 * The signed-in user's agent dashboard. `enabled` is false until drizzle 0038
 * exists (the RPC is missing), so the agent code field stays hidden till then.
 */
export function useMyAgent(userId: string | null | undefined) {
  return useQuery({
    queryKey: ["store", "my-agent", userId],
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: async (): Promise<{ enabled: boolean; dash: AgentDashboard | null }> => {
      const { data, error } = await storeDb.rpc("my_store_agent_dashboard");
      if (error) return { enabled: false, dash: null };
      return { enabled: true, dash: (data as AgentDashboard | null) ?? null };
    },
  });
}

const AGENT_KEY = "kb-store-agent";
/** Remember an agent code from a shared link (?ref=CODE) for 30 days. */
export function rememberAgentCode(code: string) {
  try {
    localStorage.setItem(AGENT_KEY, JSON.stringify({ code, at: Date.now() }));
  } catch {
    /* ignore */
  }
}
export function savedAgentCode(): string {
  try {
    const v = JSON.parse(localStorage.getItem(AGENT_KEY) ?? "null") as {
      code: string;
      at: number;
    } | null;
    return v && Date.now() - v.at < 30 * 86_400_000 ? v.code : "";
  } catch {
    return "";
  }
}
