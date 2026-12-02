DROP POLICY IF EXISTS "Signed-in users can view profiles" ON public.profiles;
CREATE POLICY "Owner or active members can view profiles" ON public.profiles
FOR SELECT TO authenticated
USING (auth.uid() = id OR public.is_active_user(auth.uid()) OR public.has_role(auth.uid(), 'admin'));