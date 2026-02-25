
-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Admins can manage bonus pins" ON public.registration_bonus_pins;
DROP POLICY IF EXISTS "Users can view their own assigned pin" ON public.registration_bonus_pins;

-- Recreate as PERMISSIVE policies
CREATE POLICY "Admins can manage bonus pins"
  ON public.registration_bonus_pins
  FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can view their own assigned pin"
  ON public.registration_bonus_pins
  FOR SELECT
  USING (assigned_to = auth.uid());
