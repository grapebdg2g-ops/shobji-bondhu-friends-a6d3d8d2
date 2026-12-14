DROP POLICY IF EXISTS "read answers" ON public.expert_answers;
CREATE POLICY "read answers" ON public.expert_answers FOR SELECT TO authenticated
USING (user_id = (select auth.uid()) OR (select public.is_active_user((select auth.uid()))));