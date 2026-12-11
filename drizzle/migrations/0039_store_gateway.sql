-- Online payment gateway (SSLCommerz), OFF by default.
-- Two switches must both be on before a farmer sees "অনলাইনে পেমেন্ট":
--   1. store_settings.online_pay_enabled (admin, default false), and
--   2. server env SSLCOMMERZ_STORE_ID + SSLCOMMERZ_STORE_PASSWORD (see src/lib/sslcommerz.ts).
-- An online order starts as payment_status 'awaiting'. Only the server (service
-- role) can mark it paid, after validating val_id with SSLCommerz.

ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS online_pay_enabled boolean NOT NULL DEFAULT false;

ALTER TABLE public.store_orders DROP CONSTRAINT IF EXISTS store_orders_payment_method_check;
ALTER TABLE public.store_orders ADD CONSTRAINT store_orders_payment_method_check
  CHECK (payment_method IN ('cod','bkash','nagad','online'));
ALTER TABLE public.store_orders DROP CONSTRAINT IF EXISTS store_orders_payment_status_check;
ALTER TABLE public.store_orders ADD CONSTRAINT store_orders_payment_status_check
  CHECK (payment_status IN ('unpaid','submitted','verified','rejected','awaiting'));
ALTER TABLE public.store_orders DROP CONSTRAINT IF EXISTS store_orders_trx_needed;
ALTER TABLE public.store_orders ADD CONSTRAINT store_orders_trx_needed
  CHECK (payment_method IN ('cod','online') OR trx_id IS NOT NULL);

ALTER TABLE public.store_orders
  ADD COLUMN IF NOT EXISTS gateway text CHECK (gateway IS NULL OR gateway IN ('sslcommerz')),
  ADD COLUMN IF NOT EXISTS gateway_tran_id text UNIQUE,
  ADD COLUMN IF NOT EXISTS gateway_val_id text UNIQUE,
  ADD COLUMN IF NOT EXISTS gateway_card text,
  ADD COLUMN IF NOT EXISTS paid_at timestamptz;

-- ── place_store_order: also takes 'online' (same signature as 0035/0037) ─────
CREATE OR REPLACE FUNCTION public.place_store_order(
  p_items jsonb,
  p_name text,
  p_phone text,
  p_district text,
  p_upazila text,
  p_address text,
  p_note text,
  p_payment_method text,
  p_trx_id text,
  p_payer_phone text,
  p_source text
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_set public.store_settings%ROWTYPE;
  v_zone public.store_delivery_zones%ROWTYPE;
  v_order_id uuid;
  v_order_no bigint;
  v_sub integer := 0;
  v_disc integer := 0;
  v_fee integer;
  v_cod boolean;
  v_item jsonb;
  v_qty integer;
  v_bundle uuid;
  v_p public.store_products%ROWTYPE;
  v_trx text := NULLIF(upper(btrim(coalesce(p_trx_id, ''))), '');
  v_seen uuid[] := '{}';
  v_pro boolean;
  v_pct integer;
  v_kit_pct integer;
  v_notes text[] := '{}';
BEGIN
  IF v_uid IS NULL OR NOT public.is_active_user(v_uid) THEN
    RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO v_set FROM public.store_settings WHERE id = 1;
  IF NOT FOUND OR NOT v_set.is_open THEN RAISE EXCEPTION 'store closed'; END IF;
  IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) NOT BETWEEN 1 AND 30 THEN
    RAISE EXCEPTION 'bad items';
  END IF;
  IF p_payment_method NOT IN ('cod','bkash','nagad','online') THEN RAISE EXCEPTION 'bad payment'; END IF;
  IF p_payment_method = 'online' AND NOT v_set.online_pay_enabled THEN RAISE EXCEPTION 'online payment off'; END IF;
  IF p_payment_method IN ('bkash','nagad') AND v_trx IS NULL THEN RAISE EXCEPTION 'trx required'; END IF;
  IF p_payment_method IN ('cod','online') THEN v_trx := NULL; END IF;
  IF (SELECT count(*) FROM public.store_orders WHERE user_id = v_uid AND status = 'pending'
      AND NOT (payment_status = 'awaiting' AND created_at < now() - interval '2 hours')) >= 5 THEN
    RAISE EXCEPTION 'too many pending orders';
  END IF;
  v_pro := public.store_is_pro(v_uid);

  SELECT * INTO v_zone FROM public.store_delivery_zones WHERE district = btrim(p_district) AND is_active;
  IF FOUND THEN v_fee := v_zone.fee; v_cod := v_set.cod_enabled AND v_zone.cod_enabled;
  ELSE v_fee := v_set.default_delivery_fee; v_cod := v_set.cod_enabled; END IF;
  IF p_payment_method = 'cod' AND NOT v_cod THEN RAISE EXCEPTION 'cod unavailable'; END IF;

  INSERT INTO public.store_orders (user_id, customer_name, phone, district, upazila, address, note,
      subtotal, delivery_fee, total, payment_method, trx_id, payer_phone, payment_status, source)
    VALUES (v_uid, btrim(p_name), btrim(p_phone), btrim(p_district), NULLIF(btrim(coalesce(p_upazila,'')),''),
      btrim(p_address), NULLIF(btrim(coalesce(p_note,'')),''), 0, 0, 0, p_payment_method, v_trx,
      NULLIF(btrim(coalesce(p_payer_phone,'')),''),
      CASE p_payment_method WHEN 'cod' THEN 'unpaid' WHEN 'online' THEN 'awaiting' ELSE 'submitted' END,
      NULLIF(p_source, ''))
    RETURNING id, order_no INTO v_order_id, v_order_no;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    v_qty := (v_item->>'qty')::integer;
    IF v_qty IS NULL OR v_qty NOT BETWEEN 1 AND 50 THEN RAISE EXCEPTION 'bad qty'; END IF;
    SELECT * INTO v_p FROM public.store_products WHERE id = (v_item->>'product_id')::uuid AND is_active;
    IF NOT FOUND THEN RAISE EXCEPTION 'product unavailable'; END IF;
    IF v_p.id = ANY(v_seen) THEN RAISE EXCEPTION 'duplicate item'; END IF;
    v_seen := v_seen || v_p.id;
    IF v_p.stock < v_qty THEN RAISE EXCEPTION 'out of stock: %', v_p.name; END IF;
    v_bundle := NULLIF(v_item->>'bundle_id', '')::uuid;
    IF v_bundle IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.store_bundles b
        JOIN public.store_bundle_items bi ON bi.bundle_id = b.id
        WHERE b.id = v_bundle AND b.is_active AND bi.product_id = v_p.id) THEN
      v_bundle := NULL;
    END IF;
    INSERT INTO public.store_order_items (order_id, product_id, name, pack_size, unit_price, qty, line_total, bundle_id)
      VALUES (v_order_id, v_p.id, v_p.name, v_p.pack_size, v_p.price, v_qty, v_p.price * v_qty, v_bundle);
    v_sub := v_sub + v_p.price * v_qty;
  END LOOP;

  -- Discounts per line: a complete kit's discount, or the Pro discount, whichever is larger.
  FOR v_item IN
    SELECT jsonb_build_object('line', i.line_total, 'bundle', i.bundle_id) FROM public.store_order_items i
    WHERE i.order_id = v_order_id
  LOOP
    v_kit_pct := 0;
    v_bundle := NULLIF(v_item->>'bundle', '')::uuid;
    IF v_bundle IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM public.store_bundle_items bi
        WHERE bi.bundle_id = v_bundle AND NOT EXISTS (
          SELECT 1 FROM public.store_order_items oi
          WHERE oi.order_id = v_order_id AND oi.product_id = bi.product_id AND oi.qty >= bi.qty)) THEN
      SELECT discount_pct INTO v_kit_pct FROM public.store_bundles WHERE id = v_bundle;
    END IF;
    v_pct := GREATEST(COALESCE(v_kit_pct, 0), CASE WHEN v_pro THEN v_set.pro_discount_pct ELSE 0 END);
    v_disc := v_disc + floor((v_item->>'line')::integer * v_pct / 100.0)::integer;
    IF v_kit_pct > 0 AND v_kit_pct >= v_set.pro_discount_pct AND NOT 'kit' = ANY(v_notes) THEN v_notes := v_notes || 'kit'::text;
    ELSIF v_pro AND v_set.pro_discount_pct > 0 AND v_set.pro_discount_pct > COALESCE(v_kit_pct,0) AND NOT 'pro' = ANY(v_notes) THEN v_notes := v_notes || 'pro'::text;
    END IF;
  END LOOP;

  IF (v_set.free_delivery_over IS NOT NULL AND v_sub >= v_set.free_delivery_over)
     OR (v_pro AND v_set.pro_free_delivery) THEN
    v_fee := 0;
    IF v_pro AND v_set.pro_free_delivery THEN v_notes := v_notes || 'pro_delivery'::text; END IF;
  END IF;
  UPDATE public.store_orders SET subtotal = v_sub, delivery_fee = v_fee, discount = v_disc,
      discount_note = NULLIF(array_to_string(v_notes, ','), ''),
      total = v_sub - v_disc + v_fee
    WHERE id = v_order_id;
  INSERT INTO public.store_order_events (order_id, actor, from_status, to_status)
    VALUES (v_order_id, v_uid, NULL, 'pending');

  -- Online orders tell the admins only once the gateway confirms payment.
  IF p_payment_method <> 'online' THEN
  INSERT INTO public.notifications (user_id, type, title, body, ref_id, ref_type)
    SELECT r.user_id, 'store_order', 'নতুন অর্ডার #' || v_order_no,
      btrim(p_name) || ', ' || btrim(p_district) || ' · ৳' || (v_sub - v_disc + v_fee),
      v_order_id::text, 'store_admin'
    FROM public.user_roles r WHERE r.role = 'admin';
  END IF;

  RETURN jsonb_build_object('id', v_order_id, 'order_no', v_order_no,
    'total', v_sub - v_disc + v_fee, 'discount', v_disc);
END $$;

-- ── Admin update: same as 0037, also accepts 'awaiting' ─────────────────────
CREATE OR REPLACE FUNCTION public.admin_update_store_order(
  p_order uuid,
  p_status text,
  p_payment_status text,
  p_tracking text,
  p_note text
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_o public.store_orders%ROWTYPE;
  v_it record;
  v_title text;
  v_body text;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501'; END IF;
  SELECT * INTO v_o FROM public.store_orders WHERE id = p_order FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'not found'; END IF;
  IF p_status NOT IN ('pending','confirmed','shipped','delivered','cancelled') THEN RAISE EXCEPTION 'bad status'; END IF;
  IF p_payment_status NOT IN ('unpaid','submitted','verified','rejected','awaiting') THEN RAISE EXCEPTION 'bad payment status'; END IF;
  IF v_o.status IN ('delivered','cancelled') AND p_status <> v_o.status THEN
    RAISE EXCEPTION 'order is closed';
  END IF;

  IF p_status IN ('confirmed','shipped','delivered') AND NOT v_o.stock_taken THEN
    FOR v_it IN SELECT product_id, qty, name FROM public.store_order_items WHERE order_id = p_order LOOP
      IF v_it.product_id IS NOT NULL THEN
        UPDATE public.store_products SET stock = stock - v_it.qty
          WHERE id = v_it.product_id AND stock >= v_it.qty;
        IF NOT FOUND THEN RAISE EXCEPTION 'out of stock: %', v_it.name; END IF;
      END IF;
    END LOOP;
    v_o.stock_taken := true;
  ELSIF p_status = 'cancelled' AND v_o.stock_taken THEN
    UPDATE public.store_products p SET stock = p.stock + i.qty
      FROM public.store_order_items i WHERE i.order_id = p_order AND i.product_id = p.id;
    v_o.stock_taken := false;
  END IF;

  UPDATE public.store_orders SET status = p_status, payment_status = p_payment_status,
      tracking = NULLIF(btrim(coalesce(p_tracking,'')),''),
      admin_note = NULLIF(btrim(coalesce(p_note,'')),''),
      stock_taken = v_o.stock_taken, updated_at = now(),
      delivered_at = CASE WHEN p_status = 'delivered' THEN COALESCE(delivered_at, now()) ELSE delivered_at END
    WHERE id = p_order;

  IF p_status <> v_o.status OR p_payment_status <> v_o.payment_status THEN
    INSERT INTO public.store_order_events (order_id, actor, from_status, to_status, note)
      VALUES (p_order, auth.uid(), v_o.status, p_status,
        CASE WHEN p_payment_status <> v_o.payment_status THEN 'payment: ' || p_payment_status END);
  END IF;

  IF p_status <> v_o.status OR (p_payment_status = 'rejected' AND v_o.payment_status <> 'rejected') THEN
    v_title := 'অর্ডার #' || v_o.order_no || CASE p_status
      WHEN 'confirmed' THEN ' নিশ্চিত হয়েছে'
      WHEN 'shipped' THEN ' পাঠানো হয়েছে'
      WHEN 'delivered' THEN ' পৌঁছেছে'
      WHEN 'cancelled' THEN ' বাতিল হয়েছে'
      ELSE ' আপডেট' END;
    v_body := CASE
      WHEN p_payment_status = 'rejected' AND v_o.payment_status <> 'rejected'
        THEN 'আপনার TrxID মেলেনি। অ্যাপে অর্ডার দেখে আমাদের সাথে যোগাযোগ করুন।'
      WHEN p_status = 'shipped' AND NULLIF(btrim(coalesce(p_tracking,'')),'') IS NOT NULL
        THEN 'কুরিয়ার: ' || btrim(p_tracking)
      WHEN p_status = 'delivered' THEN 'পণ্য কেমন লাগল? অ্যাপে রিভিউ দিন, অন্য কৃষকরা উপকৃত হবেন।'
      ELSE 'মোট ৳' || v_o.total END;
    INSERT INTO public.notifications (user_id, type, title, body, ref_id, ref_type)
      VALUES (v_o.user_id, 'store_order', v_title, v_body, p_order::text, 'store_order');
  END IF;
END $$;

-- ── Server-only: start and finish a gateway payment ─────────────────────────
-- Gives the order a fresh gateway transaction id (one per attempt).
CREATE FUNCTION public.store_gateway_begin(p_order uuid, p_user uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_o public.store_orders%ROWTYPE; v_tran text;
BEGIN
  SELECT * INTO v_o FROM public.store_orders WHERE id = p_order AND user_id = p_user FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'not found'; END IF;
  IF v_o.payment_method <> 'online' OR v_o.payment_status <> 'awaiting' OR v_o.status <> 'pending' THEN
    RAISE EXCEPTION 'not payable';
  END IF;
  IF NOT (SELECT online_pay_enabled FROM public.store_settings WHERE id = 1) THEN
    RAISE EXCEPTION 'online payment off';
  END IF;
  v_tran := 'KB' || v_o.order_no || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 6));
  UPDATE public.store_orders SET gateway = 'sslcommerz', gateway_tran_id = v_tran, updated_at = now()
    WHERE id = p_order;
  RETURN jsonb_build_object('tran_id', v_tran, 'order_no', v_o.order_no, 'total', v_o.total,
    'customer_name', v_o.customer_name, 'phone', v_o.phone, 'district', v_o.district,
    'address', v_o.address);
END $$;

-- Marks the order paid after the server validated the payment. Idempotent:
-- IPN and the browser return can both call it.
CREATE FUNCTION public.store_gateway_paid(p_tran_id text, p_val_id text, p_amount numeric, p_card text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_o public.store_orders%ROWTYPE;
BEGIN
  SELECT * INTO v_o FROM public.store_orders WHERE gateway_tran_id = p_tran_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'unknown tran'; END IF;
  IF v_o.payment_status = 'verified' THEN
    RETURN jsonb_build_object('id', v_o.id, 'order_no', v_o.order_no, 'already', true);
  END IF;
  IF p_amount < v_o.total THEN RAISE EXCEPTION 'amount mismatch'; END IF;
  UPDATE public.store_orders SET payment_status = 'verified', gateway_val_id = p_val_id,
      gateway_card = left(p_card, 40), paid_at = now(), updated_at = now()
    WHERE id = v_o.id;
  INSERT INTO public.store_order_events (order_id, actor, from_status, to_status, note)
    VALUES (v_o.id, NULL, v_o.status, v_o.status, 'payment: online verified');
  INSERT INTO public.notifications (user_id, type, title, body, ref_id, ref_type)
    SELECT r.user_id, 'store_order', 'নতুন অর্ডার #' || v_o.order_no || ' (অনলাইনে পরিশোধিত)',
      v_o.customer_name || ', ' || v_o.district || ' · ৳' || v_o.total, v_o.id::text, 'store_admin'
    FROM public.user_roles r WHERE r.role = 'admin';
  INSERT INTO public.notifications (user_id, type, title, body, ref_id, ref_type)
    VALUES (v_o.user_id, 'store_order', 'অর্ডার #' || v_o.order_no || ': টাকা পাওয়া গেছে',
      'ধন্যবাদ! আমরা শিগগির অর্ডার নিশ্চিত করব।', v_o.id::text, 'store_order');
  RETURN jsonb_build_object('id', v_o.id, 'order_no', v_o.order_no, 'already', false);
END $$;

REVOKE ALL ON FUNCTION public.store_gateway_begin(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.store_gateway_paid(text, text, numeric, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.store_gateway_begin(uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.store_gateway_paid(text, text, numeric, text) TO service_role;
