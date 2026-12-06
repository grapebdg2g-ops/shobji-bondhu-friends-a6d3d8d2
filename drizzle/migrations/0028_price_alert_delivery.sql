-- Price alerts that actually fire, plus an SMS outbox that stays idle until a
-- provider is configured.
--
-- Before this migration, public.price_alerts rows were saved from the price
-- prediction page but nothing ever read them. Now every new market price
-- (community report in public.prices or government DAM row in
-- public.govt_prices) is checked against the farmers' active alerts for the
-- same product and district. A match writes a normal 'price_alert'
-- notification, so in-app and web push delivery reuse the existing
-- notifications -> push-notifications pipeline.
--
-- SMS: alerts with sms_enabled also queue a short message in public.sms_outbox.
-- The sms-dispatch hook sends them only when the server has SMS_PROVIDER set
-- to a real provider; otherwise rows wait (and expire after a day). A per-user
-- daily cap bounds cost.

-- 1. Alert options -----------------------------------------------------------
ALTER TABLE public.price_alerts
  ADD COLUMN IF NOT EXISTS target_price numeric,
  ADD COLUMN IF NOT EXISTS unit text NOT NULL DEFAULT 'কেজি',
  ADD COLUMN IF NOT EXISTS sms_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS last_price numeric;

ALTER TABLE public.price_alerts
  DROP CONSTRAINT IF EXISTS price_alerts_target_price_check,
  ADD CONSTRAINT price_alerts_target_price_check
    CHECK (target_price IS NULL OR (target_price > 0 AND target_price <= 1000000)),
  DROP CONSTRAINT IF EXISTS price_alerts_threshold_check,
  ADD CONSTRAINT price_alerts_threshold_check
    CHECK (alert_threshold >= 1 AND alert_threshold <= 100) NOT VALID;

-- Farmers can have at most 20 alerts, so one price row never fans out without bound.
CREATE OR REPLACE FUNCTION public.limit_price_alerts()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (SELECT count(*) FROM public.price_alerts WHERE user_id = NEW.user_id) >= 20 THEN
    RAISE EXCEPTION 'সর্বোচ্চ ২০টি দাম অ্যালার্ট রাখা যায়';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_limit_price_alerts ON public.price_alerts;
CREATE TRIGGER trg_limit_price_alerts BEFORE INSERT ON public.price_alerts
  FOR EACH ROW EXECUTE FUNCTION public.limit_price_alerts();

-- Alerts are matched on lower(trim(product)) + district.
CREATE INDEX IF NOT EXISTS idx_price_alerts_match
  ON public.price_alerts (district, lower(trim(product_name)))
  WHERE is_active = true;

-- 2. SMS outbox (service role only) -----------------------------------------
CREATE TABLE IF NOT EXISTS public.sms_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'price_alert',
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 320),
  ref_id uuid,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'sent', 'failed', 'skipped')),
  attempts int NOT NULL DEFAULT 0,
  provider text,
  provider_ref text,
  error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz
);
ALTER TABLE public.sms_outbox ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sms_outbox FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.sms_outbox TO service_role;
CREATE INDEX IF NOT EXISTS sms_outbox_pending_idx
  ON public.sms_outbox (created_at) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS sms_outbox_user_day_idx
  ON public.sms_outbox (user_id, created_at);

-- Wake the dispatcher when SMS rows are queued (no-op if the hook is disabled).
CREATE OR REPLACE FUNCTION public.notify_sms_dispatch() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  BEGIN
    PERFORM public.invoke_cron_hook('sms-dispatch');
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.notify_sms_dispatch() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS sms_outbox_dispatch ON public.sms_outbox;
CREATE TRIGGER sms_outbox_dispatch AFTER INSERT ON public.sms_outbox
  FOR EACH STATEMENT EXECUTE FUNCTION public.notify_sms_dispatch();

-- 3. Alert evaluation --------------------------------------------------------
CREATE OR REPLACE FUNCTION public.bn_digits(_v numeric)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT translate(trim(to_char(round(_v, 2), 'FM9999999990.99')) , '0123456789', '০১২৩৪৫৬৭৮৯')
$$;
-- to_char leaves a trailing '.' for whole numbers.
CREATE OR REPLACE FUNCTION public.bn_price(_v numeric)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT rtrim(public.bn_digits(_v), '.')
$$;

-- Returns how many alerts fired. Called by the price triggers below.
CREATE OR REPLACE FUNCTION public.evaluate_price_alerts(
  p_product text,
  p_district text,
  p_price numeric,
  p_previous numeric,
  p_unit text,
  p_ref uuid,
  p_source text,
  p_exclude_user uuid DEFAULT NULL
) RETURNS int
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  a record;
  v_change numeric;
  v_hit boolean;
  v_title text;
  v_body text;
  v_sms text;
  v_fired int := 0;
  v_src text := CASE WHEN p_source = 'community' THEN 'কৃষক রিপোর্ট' ELSE 'সরকারি DAM' END;
BEGIN
  IF p_price IS NULL OR p_price <= 0 THEN RETURN 0; END IF;
  v_change := CASE WHEN p_previous > 0
                   THEN round((p_price - p_previous) / p_previous * 100, 1) END;

  FOR a IN
    SELECT * FROM public.price_alerts
     WHERE is_active
       AND district = p_district
       AND lower(trim(product_name)) = lower(trim(p_product))
       AND (p_exclude_user IS NULL OR user_id <> p_exclude_user)
     FOR UPDATE SKIP LOCKED
  LOOP
    v_hit := false;
    IF a.target_price IS NOT NULL THEN
      -- Target alerts compare like-for-like units only.
      IF p_unit = a.unit THEN
        v_hit := CASE a.direction
          WHEN 'up'   THEN p_price >= a.target_price
          WHEN 'down' THEN p_price <= a.target_price
          ELSE p_previous IS NOT NULL
               AND sign(p_previous - a.target_price) <> sign(p_price - a.target_price)
        END;
      END IF;
    ELSIF v_change IS NOT NULL THEN
      v_hit := CASE a.direction
        WHEN 'up'   THEN v_change >= a.alert_threshold
        WHEN 'down' THEN -v_change >= a.alert_threshold
        ELSE abs(v_change) >= a.alert_threshold
      END;
    END IF;

    -- Remember the latest seen price even when nothing fires.
    UPDATE public.price_alerts SET last_price = p_price WHERE id = a.id;
    CONTINUE WHEN NOT v_hit;
    -- One notification per alert every 12 hours at most.
    CONTINUE WHEN a.last_triggered IS NOT NULL AND a.last_triggered >= now() - interval '12 hours';

    IF a.target_price IS NOT NULL THEN
      v_title := CASE WHEN p_price >= a.target_price
                      THEN 'দাম লক্ষ্যে পৌঁছেছে 📈' ELSE 'দাম লক্ষ্যে নেমেছে 📉' END;
      v_body := a.product_name || ' (' || a.district || '): এখন ' || public.bn_price(p_price)
             || ' টাকা/' || p_unit || '। আপনার লক্ষ্য ছিল ' || public.bn_price(a.target_price)
             || ' টাকা। উৎস: ' || v_src;
    ELSE
      v_title := CASE WHEN v_change > 0 THEN 'দাম বেড়েছে 📈' ELSE 'দাম কমেছে 📉' END;
      v_body := a.product_name || ' (' || a.district || '): ' || public.bn_price(p_previous)
             || ' → ' || public.bn_price(p_price) || ' টাকা/' || p_unit || ' ('
             || public.bn_price(abs(v_change)) || '% '
             || CASE WHEN v_change > 0 THEN 'বেড়েছে' ELSE 'কমেছে' END
             || ')। উৎস: ' || v_src;
    END IF;

    INSERT INTO public.notifications (user_id, type, title, body, ref_id, ref_type)
    VALUES (a.user_id, 'price_alert', v_title, v_body, p_ref, 'price');

    UPDATE public.price_alerts SET last_triggered = now() WHERE id = a.id;
    v_fired := v_fired + 1;

    -- SMS: at most 3 per farmer per Dhaka day.
    IF a.sms_enabled AND (
      SELECT count(*) FROM public.sms_outbox
       WHERE user_id = a.user_id
         AND created_at >= (date_trunc('day', now() AT TIME ZONE 'Asia/Dhaka') AT TIME ZONE 'Asia/Dhaka')
    ) < 3 THEN
      v_sms := 'কৃষক বন্ধু: ' || a.product_name || ' ' || a.district || ' '
            || public.bn_price(p_price) || '৳/' || p_unit
            || CASE WHEN v_change IS NOT NULL
                    THEN ' (' || CASE WHEN v_change > 0 THEN '+' ELSE '-' END
                         || public.bn_price(abs(v_change)) || '%)'
                    ELSE '' END;
      INSERT INTO public.sms_outbox (user_id, kind, body, ref_id)
      VALUES (a.user_id, 'price_alert', left(v_sms, 320), p_ref);
    END IF;
  END LOOP;

  RETURN v_fired;
END $$;
REVOKE EXECUTE ON FUNCTION public.evaluate_price_alerts(text, text, numeric, numeric, text, uuid, text, uuid)
  FROM PUBLIC, anon, authenticated;

-- 4. Hook into new prices ----------------------------------------------------
CREATE OR REPLACE FUNCTION public.price_alerts_on_community_price()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  BEGIN
    PERFORM public.evaluate_price_alerts(
      NEW.product_name, NEW.district, NEW.price, NEW.previous_price,
      NEW.unit, NEW.id, 'community', NEW.user_id);
  EXCEPTION WHEN OTHERS THEN
    -- An alert problem must never block a farmer's price report.
    RAISE WARNING 'price alert evaluation failed: %', SQLERRM;
  END;
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.price_alerts_on_community_price() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_price_alerts_community ON public.prices;
CREATE TRIGGER trg_price_alerts_community AFTER INSERT ON public.prices
  FOR EACH ROW EXECUTE FUNCTION public.price_alerts_on_community_price();

CREATE OR REPLACE FUNCTION public.price_alerts_on_govt_price()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_prev numeric;
BEGIN
  SELECT g.price_avg INTO v_prev
    FROM public.govt_prices g
   WHERE g.district = NEW.district
     AND lower(trim(g.product_name)) = lower(trim(NEW.product_name))
     AND g.price_type = NEW.price_type
     AND g.unit = NEW.unit
     AND g.price_date < NEW.price_date
   ORDER BY g.price_date DESC
   LIMIT 1;
  BEGIN
    PERFORM public.evaluate_price_alerts(
      NEW.product_name, NEW.district, NEW.price_avg, v_prev,
      NEW.unit, NEW.id, COALESCE(NEW.source, 'DAM'), NULL);
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'price alert evaluation failed: %', SQLERRM;
  END;
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.price_alerts_on_govt_price() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_price_alerts_govt ON public.govt_prices;
CREATE TRIGGER trg_price_alerts_govt AFTER INSERT ON public.govt_prices
  FOR EACH ROW EXECUTE FUNCTION public.price_alerts_on_govt_price();
