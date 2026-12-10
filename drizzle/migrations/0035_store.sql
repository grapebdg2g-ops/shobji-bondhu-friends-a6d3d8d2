-- Krishok Bondhu store: the owner's own farm inputs (physical goods only), shown
-- in the store and next to matching advice (disease result, pesticide guide,
-- fertilizer calculator, soil test). Products carry ingredient/nutrient tags
-- (ids from src/lib/store-tags.ts) so the app can match advice to products.
--
-- Orders are placed only through place_store_order(), which prices every line
-- from the products table, so a tampered client cannot change prices or totals.
-- Payment is cash on delivery or bKash/Nagad send money with a TrxID that an
-- admin checks by hand (same manual model as the Pro plan, phase 1).
-- Physical goods only: Google Play allows non-Play payment for physical goods,
-- so the category list deliberately has no digital item (Pro is not sold here).

-- ── Settings (one row) ───────────────────────────────────────────────────────
CREATE TABLE public.store_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  is_open boolean NOT NULL DEFAULT true,
  default_delivery_fee integer NOT NULL DEFAULT 100 CHECK (default_delivery_fee BETWEEN 0 AND 5000),
  free_delivery_over integer CHECK (free_delivery_over IS NULL OR free_delivery_over > 0),
  cod_enabled boolean NOT NULL DEFAULT true,
  bkash_number text CHECK (bkash_number IS NULL OR bkash_number ~ '^01[3-9][0-9]{8}$'),
  nagad_number text CHECK (nagad_number IS NULL OR nagad_number ~ '^01[3-9][0-9]{8}$'),
  support_phone text CHECK (support_phone IS NULL OR support_phone ~ '^01[3-9][0-9]{8}$'),
  -- Where suggestion cards may appear. Keys: disease, pesticide, protection,
  -- calculator, soil (phase 1). A missing key means on.
  surfaces jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.store_settings (id) VALUES (1) ON CONFLICT DO NOTHING;

-- District overrides of the delivery fee; districts not listed use the default.
CREATE TABLE public.store_delivery_zones (
  district text PRIMARY KEY CHECK (char_length(btrim(district)) BETWEEN 2 AND 40),
  fee integer NOT NULL CHECK (fee BETWEEN 0 AND 5000),
  days text CHECK (days IS NULL OR char_length(days) <= 40),
  cod_enabled boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true
);

-- ── Products ─────────────────────────────────────────────────────────────────
CREATE TABLE public.store_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 160),
  brand text CHECK (brand IS NULL OR char_length(brand) <= 80),
  category text NOT NULL CHECK (category IN
    ('fungicide','insecticide','micronutrient','fertilizer','organic','seed','tool','other')),
  pack_size text NOT NULL CHECK (char_length(btrim(pack_size)) BETWEEN 1 AND 40),
  -- Grams (or ml) in one pack, so the fertilizer calculator can count packs.
  pack_grams numeric CHECK (pack_grams IS NULL OR pack_grams > 0),
  price integer NOT NULL CHECK (price BETWEEN 1 AND 500000),
  mrp integer CHECK (mrp IS NULL OR mrp >= price),
  stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  image_url text CHECK (image_url IS NULL OR image_url ~ '^https://'),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 3000),
  ingredient_ids text[] NOT NULL DEFAULT '{}' CHECK (cardinality(ingredient_ids) <= 6),
  ingredient_label text CHECK (ingredient_label IS NULL OR char_length(ingredient_label) <= 120),
  crops text[] NOT NULL DEFAULT '{}',
  dae_reg_no text CHECK (dae_reg_no IS NULL OR char_length(dae_reg_no) <= 40),
  phi_days integer CHECK (phi_days IS NULL OR phi_days BETWEEN 0 AND 365),
  is_active boolean NOT NULL DEFAULT true,
  pin integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  -- Banned or gated ingredients are never sold here (carbofuran is gated in the app).
  CONSTRAINT store_products_no_banned CHECK (NOT (ingredient_ids && ARRAY['carbofuran','endosulfan']))
);
CREATE INDEX store_products_active_idx ON public.store_products(is_active, pin DESC, price);
CREATE INDEX store_products_tags_idx ON public.store_products USING gin(ingredient_ids);

-- ── Orders ───────────────────────────────────────────────────────────────────
CREATE SEQUENCE public.store_order_no_seq START 1001;

CREATE TABLE public.store_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_no bigint NOT NULL UNIQUE DEFAULT nextval('public.store_order_no_seq'),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  customer_name text NOT NULL CHECK (char_length(btrim(customer_name)) BETWEEN 2 AND 80),
  phone text NOT NULL CHECK (phone ~ '^01[3-9][0-9]{8}$'),
  district text NOT NULL CHECK (char_length(btrim(district)) BETWEEN 2 AND 40),
  upazila text CHECK (upazila IS NULL OR char_length(upazila) <= 60),
  address text NOT NULL CHECK (char_length(btrim(address)) BETWEEN 3 AND 300),
  note text CHECK (note IS NULL OR char_length(note) <= 300),
  subtotal integer NOT NULL CHECK (subtotal >= 0),
  delivery_fee integer NOT NULL CHECK (delivery_fee >= 0),
  total integer NOT NULL CHECK (total >= 0),
  payment_method text NOT NULL CHECK (payment_method IN ('cod','bkash','nagad')),
  trx_id text CHECK (trx_id IS NULL OR trx_id ~ '^[A-Z0-9]{6,20}$'),
  payer_phone text CHECK (payer_phone IS NULL OR payer_phone ~ '^01[3-9][0-9]{8}$'),
  payment_status text NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid','submitted','verified','rejected')),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','confirmed','shipped','delivered','cancelled')),
  stock_taken boolean NOT NULL DEFAULT false,
  source text CHECK (source IS NULL OR source ~ '^[a-z_]{2,20}$'),
  tracking text CHECK (tracking IS NULL OR char_length(tracking) <= 120),
  admin_note text CHECK (admin_note IS NULL OR char_length(admin_note) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT store_orders_trx_needed CHECK (payment_method = 'cod' OR trx_id IS NOT NULL)
);
-- One TrxID pays for one order only.
CREATE UNIQUE INDEX store_orders_trx_unique ON public.store_orders(payment_method, trx_id)
  WHERE trx_id IS NOT NULL;
CREATE INDEX store_orders_user_idx ON public.store_orders(user_id, created_at DESC);
CREATE INDEX store_orders_status_idx ON public.store_orders(status, created_at DESC);

CREATE TABLE public.store_order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.store_orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.store_products(id) ON DELETE SET NULL,
  name text NOT NULL,
  pack_size text NOT NULL,
  unit_price integer NOT NULL CHECK (unit_price >= 0),
  qty integer NOT NULL CHECK (qty BETWEEN 1 AND 50),
  line_total integer NOT NULL CHECK (line_total >= 0)
);
CREATE INDEX store_order_items_order_idx ON public.store_order_items(order_id);

CREATE TABLE public.store_order_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.store_orders(id) ON DELETE CASCADE,
  actor uuid,
  from_status text,
  to_status text NOT NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX store_order_events_order_idx ON public.store_order_events(order_id, created_at);

-- ── Access ───────────────────────────────────────────────────────────────────
GRANT SELECT ON public.store_settings, public.store_delivery_zones, public.store_products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.store_settings, public.store_delivery_zones, public.store_products TO authenticated;
GRANT SELECT ON public.store_orders, public.store_order_items, public.store_order_events TO authenticated;
GRANT ALL ON public.store_settings, public.store_delivery_zones, public.store_products,
  public.store_orders, public.store_order_items, public.store_order_events TO service_role;

ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_delivery_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_order_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "read store settings" ON public.store_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin store settings" ON public.store_settings FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "read zones" ON public.store_delivery_zones FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin zones" ON public.store_delivery_zones FOR ALL TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "read active products" ON public.store_products FOR SELECT TO anon, authenticated
  USING (is_active OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "admin products" ON public.store_products FOR ALL TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "own or admin orders" ON public.store_orders FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "own or admin order items" ON public.store_order_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.store_orders o WHERE o.id = order_id
    AND (o.user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')))));
CREATE POLICY "own or admin order events" ON public.store_order_events FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.store_orders o WHERE o.id = order_id
    AND (o.user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')))));

CREATE FUNCTION public.store_touch_updated_at() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at := now(); RETURN NEW; END $$;
CREATE TRIGGER trg_store_products_touch BEFORE UPDATE ON public.store_products
  FOR EACH ROW EXECUTE FUNCTION public.store_touch_updated_at();
CREATE TRIGGER trg_store_settings_touch BEFORE UPDATE ON public.store_settings
  FOR EACH ROW EXECUTE FUNCTION public.store_touch_updated_at();

-- ── Place an order ───────────────────────────────────────────────────────────
-- p_items: [{"product_id": uuid, "qty": int}, ...]
CREATE FUNCTION public.place_store_order(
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
  v_fee integer;
  v_cod boolean;
  v_item jsonb;
  v_qty integer;
  v_p public.store_products%ROWTYPE;
  v_trx text := NULLIF(upper(btrim(coalesce(p_trx_id, ''))), '');
  v_seen uuid[] := '{}';
BEGIN
  IF v_uid IS NULL OR NOT public.is_active_user(v_uid) THEN
    RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO v_set FROM public.store_settings WHERE id = 1;
  IF NOT FOUND OR NOT v_set.is_open THEN RAISE EXCEPTION 'store closed'; END IF;
  IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) NOT BETWEEN 1 AND 30 THEN
    RAISE EXCEPTION 'bad items';
  END IF;
  IF p_payment_method NOT IN ('cod','bkash','nagad') THEN RAISE EXCEPTION 'bad payment'; END IF;
  IF p_payment_method <> 'cod' AND v_trx IS NULL THEN RAISE EXCEPTION 'trx required'; END IF;
  IF p_payment_method = 'cod' THEN v_trx := NULL; END IF;
  -- Light rate limit: at most 5 open orders per farmer.
  IF (SELECT count(*) FROM public.store_orders WHERE user_id = v_uid AND status = 'pending') >= 5 THEN
    RAISE EXCEPTION 'too many pending orders';
  END IF;

  SELECT * INTO v_zone FROM public.store_delivery_zones WHERE district = btrim(p_district) AND is_active;
  IF FOUND THEN v_fee := v_zone.fee; v_cod := v_set.cod_enabled AND v_zone.cod_enabled;
  ELSE v_fee := v_set.default_delivery_fee; v_cod := v_set.cod_enabled; END IF;
  IF p_payment_method = 'cod' AND NOT v_cod THEN RAISE EXCEPTION 'cod unavailable'; END IF;

  INSERT INTO public.store_orders (user_id, customer_name, phone, district, upazila, address, note,
      subtotal, delivery_fee, total, payment_method, trx_id, payer_phone, payment_status, source)
    VALUES (v_uid, btrim(p_name), btrim(p_phone), btrim(p_district), NULLIF(btrim(coalesce(p_upazila,'')),''),
      btrim(p_address), NULLIF(btrim(coalesce(p_note,'')),''), 0, 0, 0, p_payment_method, v_trx,
      NULLIF(btrim(coalesce(p_payer_phone,'')),''),
      CASE WHEN p_payment_method = 'cod' THEN 'unpaid' ELSE 'submitted' END,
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
    INSERT INTO public.store_order_items (order_id, product_id, name, pack_size, unit_price, qty, line_total)
      VALUES (v_order_id, v_p.id, v_p.name, v_p.pack_size, v_p.price, v_qty, v_p.price * v_qty);
    v_sub := v_sub + v_p.price * v_qty;
  END LOOP;

  IF v_set.free_delivery_over IS NOT NULL AND v_sub >= v_set.free_delivery_over THEN v_fee := 0; END IF;
  UPDATE public.store_orders SET subtotal = v_sub, delivery_fee = v_fee, total = v_sub + v_fee
    WHERE id = v_order_id;
  INSERT INTO public.store_order_events (order_id, actor, from_status, to_status)
    VALUES (v_order_id, v_uid, NULL, 'pending');

  -- Tell every admin there is a new order (push goes through the notifications pipeline).
  INSERT INTO public.notifications (user_id, type, title, body, ref_id, ref_type)
    SELECT r.user_id, 'store_order', 'নতুন অর্ডার #' || v_order_no,
      btrim(p_name) || ', ' || btrim(p_district) || ' · ৳' || (v_sub + v_fee),
      v_order_id::text, 'store_admin'
    FROM public.user_roles r WHERE r.role = 'admin';

  RETURN jsonb_build_object('id', v_order_id, 'order_no', v_order_no, 'total', v_sub + v_fee);
END $$;
REVOKE ALL ON FUNCTION public.place_store_order(jsonb,text,text,text,text,text,text,text,text,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.place_store_order(jsonb,text,text,text,text,text,text,text,text,text,text) TO authenticated;

-- ── Farmer cancels a pending order ───────────────────────────────────────────
CREATE FUNCTION public.cancel_my_store_order(p_order uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_o public.store_orders%ROWTYPE;
BEGIN
  SELECT * INTO v_o FROM public.store_orders WHERE id = p_order AND user_id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'not found'; END IF;
  IF v_o.status <> 'pending' THEN RAISE EXCEPTION 'only pending orders can be cancelled'; END IF;
  UPDATE public.store_orders SET status = 'cancelled', updated_at = now() WHERE id = p_order;
  INSERT INTO public.store_order_events (order_id, actor, from_status, to_status, note)
    VALUES (p_order, auth.uid(), 'pending', 'cancelled', 'কৃষক বাতিল করেছেন');
END $$;
REVOKE ALL ON FUNCTION public.cancel_my_store_order(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_my_store_order(uuid) TO authenticated;

-- ── Admin moves an order along ───────────────────────────────────────────────
-- Stock is taken when an order is confirmed and given back if a confirmed or
-- shipped order is cancelled. The farmer gets a notification for each step.
CREATE FUNCTION public.admin_update_store_order(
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
  IF p_payment_status NOT IN ('unpaid','submitted','verified','rejected') THEN RAISE EXCEPTION 'bad payment status'; END IF;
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
      stock_taken = v_o.stock_taken, updated_at = now()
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
      ELSE 'মোট ৳' || v_o.total END;
    INSERT INTO public.notifications (user_id, type, title, body, ref_id, ref_type)
      VALUES (v_o.user_id, 'store_order', v_title, v_body, p_order::text, 'store_order');
  END IF;
END $$;
REVOKE ALL ON FUNCTION public.admin_update_store_order(uuid,text,text,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_store_order(uuid,text,text,text,text) TO authenticated;
