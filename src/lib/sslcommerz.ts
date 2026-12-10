// SSLCommerz (v4) hosted checkout for store orders. Pure helpers, no I/O, so
// they can be unit-tested; the server routes do the fetches.
//
// OFF unless BOTH are true:
//   - server env SSLCOMMERZ_STORE_ID and SSLCOMMERZ_STORE_PASSWORD are set
//     (SSLCOMMERZ_LIVE=true for the live gateway; anything else = sandbox), and
//   - admin turns on store_settings.online_pay_enabled.
// Docs: https://developer.sslcommerz.com/doc/v4/

export type GatewayConfig = {
  storeId: string;
  storePassword: string;
  live: boolean;
};

export function readGatewayConfig(env: Record<string, string | undefined>): GatewayConfig | null {
  const storeId = env.SSLCOMMERZ_STORE_ID?.trim();
  const storePassword = env.SSLCOMMERZ_STORE_PASSWORD?.trim();
  if (!storeId || !storePassword) return null;
  return { storeId, storePassword, live: env.SSLCOMMERZ_LIVE === "true" };
}

export function gatewayHost(cfg: GatewayConfig) {
  return cfg.live ? "https://securepay.sslcommerz.com" : "https://sandbox.sslcommerz.com";
}

export type PayOrder = {
  orderNo: number;
  total: number;
  customerName: string;
  phone: string;
  district: string;
  address: string;
};

/** Form fields for POST {host}/gwprocess/v4/api.php */
export function initForm(cfg: GatewayConfig, o: PayOrder, tranId: string, baseUrl: string) {
  const cb = `${baseUrl.replace(/\/$/, "")}/api/public/store-pay`;
  return {
    store_id: cfg.storeId,
    store_passwd: cfg.storePassword,
    total_amount: o.total.toFixed(2),
    currency: "BDT",
    tran_id: tranId,
    success_url: `${cb}/success`,
    fail_url: `${cb}/fail`,
    cancel_url: `${cb}/cancel`,
    ipn_url: `${cb}/ipn`,
    cus_name: o.customerName,
    cus_email: "customer@example.com",
    cus_add1: o.address,
    cus_city: o.district,
    cus_country: "Bangladesh",
    cus_phone: o.phone,
    shipping_method: "Courier",
    ship_name: o.customerName,
    ship_add1: o.address,
    ship_city: o.district,
    ship_postcode: "0000",
    ship_country: "Bangladesh",
    num_of_item: "1",
    product_name: `Krishok Bondhu order #${o.orderNo}`,
    product_category: "Agriculture",
    product_profile: "physical-goods",
    value_a: String(o.orderNo),
  };
}

/** The checkout URL from the init response, or null. */
export function gatewayUrl(res: unknown): string | null {
  const r = res as { status?: string; GatewayPageURL?: string } | null;
  if (r?.status !== "SUCCESS" || typeof r.GatewayPageURL !== "string") return null;
  return /^https:\/\/[a-z0-9.-]*sslcommerz\.com\//i.test(r.GatewayPageURL)
    ? r.GatewayPageURL
    : null;
}

/** URL for GET {host}/validator/api/validationserverAPI.php */
export function validationUrl(cfg: GatewayConfig, valId: string) {
  const q = new URLSearchParams({
    val_id: valId,
    store_id: cfg.storeId,
    store_passwd: cfg.storePassword,
    format: "json",
  });
  return `${gatewayHost(cfg)}/validator/api/validationserverAPI.php?${q}`;
}

export type Validated = { tranId: string; valId: string; amount: number; card: string };

/**
 * Accept only a VALID/VALIDATED BDT payment for the transaction we started.
 * The amount is checked against the order again in the database.
 */
export function checkValidation(res: unknown, expectTranId: string): Validated | null {
  const r = res as {
    status?: string;
    tran_id?: string;
    val_id?: string;
    amount?: string;
    currency_type?: string;
    currency?: string;
    card_type?: string;
  } | null;
  if (!r || (r.status !== "VALID" && r.status !== "VALIDATED")) return null;
  if (!r.tran_id || r.tran_id !== expectTranId || !r.val_id) return null;
  const cur = r.currency_type ?? r.currency;
  if (cur && cur !== "BDT") return null;
  const amount = Number(r.amount);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return { tranId: r.tran_id, valId: r.val_id, amount, card: r.card_type ?? "" };
}
