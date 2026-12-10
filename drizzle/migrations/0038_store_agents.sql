-- Store agents / dealers on commission.
-- An agent is an app user with a short code. An order carries an agent when the
-- farmer types the agent's code at checkout, or when an agent places the order
-- for a farmer from their own account. Commission = percent of (subtotal -
-- discount), without delivery. It is "pending" until the order is delivered,
-- then "earned"; a cancelled order voids it. Admin records payouts; the balance
-- is earned minus paid.

CREATE TABLE public.store_agents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  code text NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9]{4,12}$'),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 80),
  phone text,
  district text,
  commission_pct numeric(4,2) NOT NULL DEFAULT 5 CHECK (commission_pct BETWEEN 0 AND 20),
  is_active boolean NOT NULL DEFAULT true,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.store_agent_payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id uuid NOT NULL REFERENCES public.store_agents(id) ON DELETE CASCADE,
  amount integer NOT NULL CHECK (amount > 0),
  method text NOT NULL DEFAULT 'bkash' CHECK (method IN ('bkash','nagad','cash','bank')),
  reference text CHECK (reference IS NULL OR char_length(reference) <= 60),
  note text CHECK (note IS NULL OR char_length(note) <= 300),
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX store_agent_payouts_agent_idx ON public.store_agent_payouts(agent_id, created_at DESC);

ALTER TABLE public.store_orders
  ADD COLUMN IF NOT EXISTS agent_id uuid REFERENCES public.store_agents(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS commission integer NOT NULL DEFAULT 0 CHECK (commission >= 0),
  ADD COLUMN IF NOT EXISTS commission_status text
    CHECK (commission_status IS NULL OR commission_status IN ('pending','earned','void'));
CREATE INDEX IF NOT EXISTS store_orders_agent_idx ON public.store_orders(agent_id, created_at DESC)
  WHERE agent_id IS NOT NULL;

GRANT SELECT ON public.store_agents, public.store_agent_payouts TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.store_agents, public.store_agent_payouts TO authenticated;
GRANT ALL ON public.store_agents, public.store_agent_payouts TO service_role;
ALTER TABLE public.store_agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_agent_payouts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own or admin agent" ON public.store_agents FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "admin agents" ON public.store_agents FOR ALL TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "own or admin payouts" ON public.store_agent_payouts FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))
    OR agent_id IN (SELECT id FROM public.store_agents WHERE user_id = (select auth.uid())));
CREATE POLICY "admin payouts" ON public.store_agent_payouts FOR ALL TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

-- Codes are stored upper-case.
CREATE FUNCTION public.store_agent_normalize() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.code := upper(btrim(NEW.code));
  NEW.name := btrim(NEW.name);
  RETURN NEW;
END $$;
CREATE TRIGGER trg_store_agent_normalize BEFORE INSERT OR UPDATE ON public.store_agents
  FOR EACH ROW EXECUTE FUNCTION public.store_agent_normalize();

-- ── Order with an agent ──────────────────────────────────────────────────────
-- Same as place_store_order plus p_agent_code. Places the order through the
-- existing function, then attaches the agent and the commission.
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
  p_source text,
  p_agent_code text
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_agent public.store_agents%ROWTYPE;
  v_res jsonb;
  v_o public.store_orders%ROWTYPE;
  v_comm integer;
BEGIN
  IF NULLIF(btrim(coalesce(p_agent_code, '')), '') IS NOT NULL THEN
    SELECT * INTO v_agent FROM public.store_agents
      WHERE code = upper(btrim(p_agent_code)) AND is_active;
    IF NOT FOUND THEN RAISE EXCEPTION 'bad agent code'; END IF;
  END IF;

  v_res := public.place_store_order(p_items, p_name, p_phone, p_district, p_upazila, p_address,
    p_note, p_payment_method, p_trx_id, p_payer_phone, p_source);

  IF v_agent.id IS NOT NULL THEN
    SELECT * INTO v_o FROM public.store_orders WHERE id = (v_res->>'id')::uuid;
    v_comm := floor((v_o.subtotal - v_o.discount) * v_agent.commission_pct / 100.0)::integer;
    UPDATE public.store_orders SET agent_id = v_agent.id, commission = v_comm,
        commission_status = 'pending'
      WHERE id = v_o.id;
    IF v_agent.user_id <> auth.uid() THEN
      INSERT INTO public.notifications (user_id, type, title, body, ref_id, ref_type)
        VALUES (v_agent.user_id, 'store_agent', 'আপনার কোডে নতুন অর্ডার #' || v_o.order_no,
          v_o.district || ' · কমিশন ৳' || v_comm || ' (পণ্য পৌঁছালে যোগ হবে)',
          v_o.id::text, 'store_agent');
    END IF;
    v_res := v_res || jsonb_build_object('agent', v_agent.name, 'commission', v_comm);
  END IF;
  RETURN v_res;
END $$;
REVOKE ALL ON FUNCTION public.place_store_order(jsonb,text,text,text,text,text,text,text,text,text,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.place_store_order(jsonb,text,text,text,text,text,text,text,text,text,text,text) TO authenticated;

-- Commission follows the order status (whoever changes it).
CREATE FUNCTION public.store_order_commission() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_agent public.store_agents%ROWTYPE;
BEGIN
  IF NEW.agent_id IS NULL OR NEW.status = OLD.status THEN RETURN NEW; END IF;
  IF NEW.status = 'delivered' AND NEW.commission_status = 'pending' THEN
    NEW.commission_status := 'earned';
    SELECT * INTO v_agent FROM public.store_agents WHERE id = NEW.agent_id;
    IF FOUND AND NEW.commission > 0 THEN
      INSERT INTO public.notifications (user_id, type, title, body, ref_id, ref_type)
        VALUES (v_agent.user_id, 'store_agent', 'কমিশন যোগ হয়েছে: ৳' || NEW.commission,
          'অর্ডার #' || NEW.order_no || ' পৌঁছেছে।', NEW.id::text, 'store_agent');
    END IF;
  ELSIF NEW.status = 'cancelled' AND NEW.commission_status = 'pending' THEN
    NEW.commission_status := 'void';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_store_order_commission BEFORE UPDATE OF status ON public.store_orders
  FOR EACH ROW EXECUTE FUNCTION public.store_order_commission();

-- ── Agent's own dashboard (no farmer phone/address) ─────────────────────────
CREATE FUNCTION public.my_store_agent_dashboard() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_a public.store_agents%ROWTYPE;
BEGIN
  SELECT * INTO v_a FROM public.store_agents WHERE user_id = auth.uid();
  IF NOT FOUND THEN RETURN NULL; END IF;
  RETURN jsonb_build_object(
    'agent', jsonb_build_object('code', v_a.code, 'name', v_a.name,
      'commission_pct', v_a.commission_pct, 'is_active', v_a.is_active),
    'pending', (SELECT coalesce(sum(commission),0) FROM public.store_orders
      WHERE agent_id = v_a.id AND commission_status = 'pending'),
    'earned', (SELECT coalesce(sum(commission),0) FROM public.store_orders
      WHERE agent_id = v_a.id AND commission_status = 'earned'),
    'paid', (SELECT coalesce(sum(amount),0) FROM public.store_agent_payouts WHERE agent_id = v_a.id),
    'orders', coalesce((SELECT jsonb_agg(x ORDER BY x.created_at DESC) FROM (
      SELECT o.order_no, o.created_at, o.district, o.customer_name, o.total, o.status,
        o.commission, o.commission_status, (o.user_id = v_a.user_id) AS by_me
      FROM public.store_orders o WHERE o.agent_id = v_a.id
      ORDER BY o.created_at DESC LIMIT 100) x), '[]'::jsonb),
    'payouts', coalesce((SELECT jsonb_agg(p ORDER BY p.created_at DESC) FROM (
      SELECT amount, method, reference, created_at FROM public.store_agent_payouts
      WHERE agent_id = v_a.id ORDER BY created_at DESC LIMIT 50) p), '[]'::jsonb)
  );
END $$;
REVOKE ALL ON FUNCTION public.my_store_agent_dashboard() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_store_agent_dashboard() TO authenticated;

-- ── Admin: balances for every agent ──────────────────────────────────────────
CREATE FUNCTION public.admin_store_agent_balances()
RETURNS TABLE (agent_id uuid, orders bigint, sales bigint, pending bigint, earned bigint, paid bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501'; END IF;
  RETURN QUERY
  SELECT a.id,
    (SELECT count(*) FROM public.store_orders o WHERE o.agent_id = a.id AND o.status <> 'cancelled'),
    (SELECT coalesce(sum(o.total),0)::bigint FROM public.store_orders o WHERE o.agent_id = a.id AND o.status = 'delivered'),
    (SELECT coalesce(sum(o.commission),0)::bigint FROM public.store_orders o WHERE o.agent_id = a.id AND o.commission_status = 'pending'),
    (SELECT coalesce(sum(o.commission),0)::bigint FROM public.store_orders o WHERE o.agent_id = a.id AND o.commission_status = 'earned'),
    (SELECT coalesce(sum(p.amount),0)::bigint FROM public.store_agent_payouts p WHERE p.agent_id = a.id)
  FROM public.store_agents a;
END $$;
REVOKE ALL ON FUNCTION public.admin_store_agent_balances() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_store_agent_balances() TO authenticated;

-- A payout can't exceed what the agent has earned and not been paid.
CREATE FUNCTION public.store_agent_payout_check() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_bal bigint; v_user uuid;
BEGIN
  PERFORM 1 FROM public.store_agents WHERE id = NEW.agent_id FOR UPDATE; -- one payout at a time
  SELECT
    (SELECT coalesce(sum(commission),0) FROM public.store_orders WHERE agent_id = NEW.agent_id AND commission_status = 'earned')
    - (SELECT coalesce(sum(amount),0) FROM public.store_agent_payouts WHERE agent_id = NEW.agent_id)
    INTO v_bal;
  IF NEW.amount > v_bal THEN RAISE EXCEPTION 'payout over balance'; END IF;
  NEW.created_by := auth.uid();
  SELECT user_id INTO v_user FROM public.store_agents WHERE id = NEW.agent_id;
  INSERT INTO public.notifications (user_id, type, title, body, ref_id, ref_type)
    VALUES (v_user, 'store_agent', 'কমিশন পাঠানো হয়েছে: ৳' || NEW.amount,
      CASE NEW.method WHEN 'bkash' THEN 'বিকাশে' WHEN 'nagad' THEN 'নগদে' WHEN 'bank' THEN 'ব্যাংকে' ELSE 'হাতে হাতে' END
        || coalesce(' · ' || NEW.reference, ''), NEW.agent_id::text, 'store_agent');
  RETURN NEW;
END $$;
CREATE TRIGGER trg_store_agent_payout_check BEFORE INSERT ON public.store_agent_payouts
  FOR EACH ROW EXECUTE FUNCTION public.store_agent_payout_check();
