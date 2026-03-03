
-- Fix 1: Restrict profiles SELECT - only own profile + admins (already have admin policy)
-- Drop the overly permissive "Users can view all profiles" policy if it exists
-- The existing policies "Users can view their own profile" and "Admins can view all profiles" are sufficient
DO $$
BEGIN
  -- Check and drop overly permissive policy
  IF EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'profiles' AND policyname = 'Users can view all profiles') THEN
    DROP POLICY "Users can view all profiles" ON public.profiles;
  END IF;
END $$;

-- Fix 2: Fix verification_codes SELECT policy - remove phone_number match
DROP POLICY IF EXISTS "Users can view their own codes" ON public.verification_codes;

CREATE POLICY "Users can view their own codes"
ON public.verification_codes
FOR SELECT
USING (user_id = auth.uid());
