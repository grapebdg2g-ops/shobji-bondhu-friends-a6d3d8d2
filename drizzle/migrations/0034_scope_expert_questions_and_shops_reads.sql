DROP POLICY IF EXISTS "read questions" ON public.expert_questions;
CREATE POLICY "read questions" ON public.expert_questions FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.is_active_user((select auth.uid()))));
DROP POLICY IF EXISTS "read shops" ON public.agri_shops;
CREATE POLICY "read shops" ON public.agri_shops FOR SELECT TO authenticated
  USING (added_by = (select auth.uid()) OR (select public.is_active_user((select auth.uid()))));