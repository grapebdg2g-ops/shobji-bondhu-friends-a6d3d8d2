-- Store extras: season kits (bundles with a discount), Pro member discount and
-- free delivery, product reviews, reorder reminders, store offer notifications,
-- low-stock alerts for admins. place_store_order and admin_update_store_order
-- keep their signatures (drizzle 0035) and are replaced in place.

-- ── Settings ─────────────────────────────────────────────────────────────────
ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS pro_discount_pct integer NOT NULL DEFAULT 0
    CHECK (pro_discount_pct BETWEEN 0 AND 30),
  ADD COLUMN IF NOT EXISTS pro_free_delivery boolean NOT NULL DEFAULT false;

-- ── Products: reorder interval, low-stock level, rating summary ──────────────
ALTER TABLE public.store_products
  ADD COLUMN IF NOT EXISTS reorder_days integer CHECK (reorder_days IS NULL OR reorder_days BETWEEN 7 AND 365),
  ADD COLUMN IF NOT EXISTS low_stock_at integer NOT NULL DEFAULT 5 CHECK (low_stock_at >= 0),
  ADD COLUMN IF NOT EXISTS rating_avg numeric(3,2),
  ADD COLUMN IF NOT EXISTS rating_count integer NOT NULL DEFAULT 0;

-- ── Orders: discount and delivery time ───────────────────────────────────────
ALTER TABLE public.store_orders
  ADD COLUMN IF NOT EXISTS discount integer NOT NULL DEFAULT 0 CHECK (discount >= 0),
  ADD COLUMN IF NOT EXISTS discount_note text,
  ADD COLUMN IF NOT EXISTS delivered_at timestamptz;
ALTER TABLE public.store_order_items
  ADD COLUMN IF NOT EXISTS bundle_id uuid,
  ADD COLUMN IF NOT EXISTS reminded_at timestamptz;

-- ── Season kits ──────────────────────────────────────────────────────────────
CREATE TABLE public.store_bundles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 120),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 1000),
  crop text CHECK (crop IS NULL OR char_length(crop) <= 40),
  image_url text CHECK (image_url IS NULL OR image_url ~ '^https://'),
  discount_pct integer NOT NULL DEFAULT 0 CHECK (discount_pct BETWEEN 0 AND 50),
  is_active boolean NOT NULL DEFAULT true,
  pin integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.store_bundle_items (
  bundle_id uuid NOT NULL REFERENCES public.store_bundles(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.store_products(id) ON DELETE CASCADE,
  qty integer NOT NULL DEFAULT 1 CHECK (qty BETWEEN 1 AND 20),
  PRIMARY KEY (bundle_id, product_id)
);
GRANT SELECT ON public.store_bundles, public.store_bundle_items TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.store_bundles, public.store_bundle_items TO authenticated;
GRANT ALL ON public.store_bundles, public.store_bundle_items TO service_role;
ALTER TABLE public.store_bundles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_bundle_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read bundles" ON public.store_bundles FOR SELECT TO anon, authenticated
  USING (is_active OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "admin bundles" ON public.store_bundles FOR ALL TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "read bundle items" ON public.store_bundle_items FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin bundle items" ON public.store_bundle_items FOR ALL TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

-- ── Reviews (only from farmers who received the product) ─────────────────────
CREATE TABLE public.store_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.store_products(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  author_name text NOT NULL DEFAULT 'একজন কৃষক',
  district text,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body text NOT NULL DEFAULT '' CHECK (char_length(body) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, user_id)
);
CREATE INDEX store_reviews_product_idx ON public.store_reviews(product_id, created_at DESC);
GRANT SELECT ON public.store_reviews TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.store_reviews TO authenticated;
GRANT ALL ON public.store_reviews TO service_role;
ALTER TABLE public.store_reviews ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.store_has_received(p_product uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.store_orders o JOIN public.store_order_items i ON i.order_id = o.id
    WHERE o.user_id = auth.uid() AND o.status = 'delivered' AND i.product_id = p_product)
$$;
REVOKE ALL ON FUNCTION public.store_has_received(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.store_has_received(uuid) TO authenticated;

CREATE POLICY "read reviews" ON public.store_reviews FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "review bought product" ON public.store_reviews FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()) AND public.store_has_received(product_id)
    AND (select public.is_active_user((select auth.uid()))));
CREATE POLICY "edit own review" ON public.store_reviews FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "delete own review or admin" ON public.store_reviews FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin'))
    OR (select public.has_role((select auth.uid()), 'moderator')));

-- Name and district come from the profile, never from the client.
CREATE FUNCTION public.store_review_defaults() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN NEW.user_id := auth.uid(); END IF;
  IF TG_OP = 'UPDATE' THEN NEW.user_id := OLD.user_id; NEW.product_id := OLD.product_id; END IF;
  SELECT COALESCE(NULLIF(btrim(name),''), 'একজন কৃষক'), district
    INTO NEW.author_name, NEW.district FROM public.profiles WHERE id = NEW.user_id;
  NEW.author_name := COALESCE(NEW.author_name, 'একজন কৃষক');
  NEW.body := btrim(NEW.body);
  RETURN NEW;
END $$;
CREATE TRIGGER trg_store_review_defaults BEFORE INSERT OR UPDATE ON public.store_reviews
  FOR EACH ROW EXECUTE FUNCTION public.store_review_defaults();

CREATE FUNCTION public.store_review_summary() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_pid uuid := COALESCE(NEW.product_id, OLD.product_id);
BEGIN
  UPDATE public.store_products p SET
    rating_count = s.n, rating_avg = s.avg
  FROM (SELECT count(*)::int AS n, round(avg(rating)::numeric, 2) AS avg
        FROM public.store_reviews WHERE product_id = v_pid) s
  WHERE p.id = v_pid;
  RETURN NULL;
END $$;
CREATE TRIGGER trg_store_review_summary AFTER INSERT OR UPDATE OR DELETE ON public.store_reviews
  FOR EACH ROW EXECUTE FUNCTION public.store_review_summary();

-- ── Low-stock alert to admins ────────────────────────────────────────────────
CREATE FUNCTION public.store_low_stock_alert() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.is_active AND NEW.stock <= NEW.low_stock_at AND OLD.stock > OLD.low_stock_at THEN
    INSERT INTO public.notifications (user_id, type, title, body, ref_id, ref_type)
      SELECT r.user_id, 'store_stock', 'স্টক কমে গেছে: ' || NEW.name,
        NEW.pack_size || ' · আর ' || NEW.stock || 'টি বাকি', NEW.id::text, 'store_admin'
      FROM public.user_roles r WHERE r.role = 'admin';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_store_low_stock AFTER UPDATE OF stock ON public.store_products
  FOR EACH ROW EXECUTE FUNCTION public.store_low_stock_alert();

-- ── Is this farmer Pro right now? ────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.store_is_pro(p_user uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.pro_subscriptions s
    WHERE s.user_id = p_user AND s.status = 'active' AND (s.expires_at IS NULL OR s.expires_at > now()))
$$;
REVOKE ALL ON FUNCTION public.store_is_pro(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.store_is_pro(uuid) TO authenticated;

-- ── Place an order (now with kits and Pro discount) ──────────────────────────
-- p_items: [{"product_id": uuid, "qty": int, "bundle_id": uuid?}, ...]
-- A kit discount applies only when every product of that kit is in the order
-- with at least the kit's quantity; the larger of kit and Pro discount wins per line.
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
  IF p_payment_method NOT IN ('cod','bkash','nagad') THEN RAISE EXCEPTION 'bad payment'; END IF;
  IF p_payment_method <> 'cod' AND v_trx IS NULL THEN RAISE EXCEPTION 'trx required'; END IF;
  IF p_payment_method = 'cod' THEN v_trx := NULL; END IF;
  IF (SELECT count(*) FROM public.store_orders WHERE user_id = v_uid AND status = 'pending') >= 5 THEN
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

  INSERT INTO public.notifications (user_id, type, title, body, ref_id, ref_type)
    SELECT r.user_id, 'store_order', 'নতুন অর্ডার #' || v_order_no,
      btrim(p_name) || ', ' || btrim(p_district) || ' · ৳' || (v_sub - v_disc + v_fee),
      v_order_id::text, 'store_admin'
    FROM public.user_roles r WHERE r.role = 'admin';

  RETURN jsonb_build_object('id', v_order_id, 'order_no', v_order_no,
    'total', v_sub - v_disc + v_fee, 'discount', v_disc);
END $$;

-- ── Admin update: also stamp delivery time ───────────────────────────────────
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

-- ── Reorder reminders (daily) ────────────────────────────────────────────────
-- For delivered items whose product has reorder_days, remind once when that
-- many days have passed. Runs from pg_cron; also safe to call by hand.
CREATE FUNCTION public.store_reorder_reminders() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_n integer;
BEGIN
  WITH due AS (
    SELECT DISTINCT ON (o.user_id, i.product_id) i.id AS item_id, o.user_id, p.id AS product_id, p.name
    FROM public.store_order_items i
    JOIN public.store_orders o ON o.id = i.order_id
    JOIN public.store_products p ON p.id = i.product_id
    WHERE o.status = 'delivered' AND i.reminded_at IS NULL AND p.is_active AND p.stock > 0
      AND p.reorder_days IS NOT NULL
      AND o.delivered_at <= now() - make_interval(days => p.reorder_days)
      AND o.delivered_at > now() - make_interval(days => p.reorder_days + 14)
      -- not if they already ordered it again since
      AND NOT EXISTS (SELECT 1 FROM public.store_orders o2 JOIN public.store_order_items i2 ON i2.order_id = o2.id
        WHERE o2.user_id = o.user_id AND i2.product_id = p.id AND o2.created_at > o.created_at
          AND o2.status <> 'cancelled')
    ORDER BY o.user_id, i.product_id, o.delivered_at DESC
  ), sent AS (
    INSERT INTO public.notifications (user_id, type, title, body, ref_id, ref_type)
      SELECT user_id, 'store_reorder', name || ' শেষ হয়ে গেছে?',
        'আগের মতোই এক চাপে আবার অর্ডার করুন।', product_id::text, 'store_product'
      FROM due
    RETURNING 1
  )
  UPDATE public.store_order_items SET reminded_at = now() WHERE id IN (SELECT item_id FROM due);
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RETURN v_n;
END $$;
REVOKE ALL ON FUNCTION public.store_reorder_reminders() FROM PUBLIC, anon, authenticated;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule('store-reorder-reminders', '0 3 * * *', 'SELECT public.store_reorder_reminders();');
  END IF;
END $$;

-- ── Store offer to farmers (admin) ───────────────────────────────────────────
-- One in-app + push notification per farmer, optionally only one district or crop.
CREATE FUNCTION public.admin_send_store_offer(p_title text, p_body text, p_district text, p_crop text)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_n integer;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501'; END IF;
  IF char_length(btrim(coalesce(p_title,''))) NOT BETWEEN 3 AND 80
     OR char_length(btrim(coalesce(p_body,''))) NOT BETWEEN 3 AND 300 THEN
    RAISE EXCEPTION 'bad text';
  END IF;
  -- At most one store offer per 20 hours, so farmers aren't flooded.
  IF EXISTS (SELECT 1 FROM public.notifications WHERE type = 'store_offer'
      AND created_at > now() - interval '20 hours') THEN
    RAISE EXCEPTION 'offer already sent today';
  END IF;
  INSERT INTO public.notifications (user_id, type, title, body, ref_type)
    SELECT p.id, 'store_offer', btrim(p_title), btrim(p_body), 'store_offer'
    FROM public.profiles p
    WHERE (NULLIF(btrim(coalesce(p_district,'')),'') IS NULL OR p.district = btrim(p_district))
      AND (NULLIF(btrim(coalesce(p_crop,'')),'') IS NULL OR btrim(p_crop) = ANY(p.crops))
      AND public.is_active_user(p.id);
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RETURN v_n;
END $$;
REVOKE ALL ON FUNCTION public.admin_send_store_offer(text,text,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_send_store_offer(text,text,text,text) TO authenticated;
