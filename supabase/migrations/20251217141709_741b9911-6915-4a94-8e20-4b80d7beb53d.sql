-- 1. Fix profiles table: Users can only view their own profile
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;

CREATE POLICY "Users can view their own profile" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() = id);

-- Admins can view all profiles
CREATE POLICY "Admins can view all profiles" 
ON public.profiles 
FOR SELECT 
USING (has_role(auth.uid(), 'admin'::app_role));

-- 2. Fix download_logs: Only admins can view, and validate INSERT
DROP POLICY IF EXISTS "Anyone can log downloads" ON public.download_logs;

-- Only authenticated users can log their own downloads
CREATE POLICY "Authenticated users can log their own downloads" 
ON public.download_logs 
FOR INSERT 
WITH CHECK (auth.uid() IS NOT NULL AND (user_id IS NULL OR user_id = auth.uid()));

-- 3. Fix purchases: Remove user UPDATE policy - only service role/backend should update
DROP POLICY IF EXISTS "Service role can update purchases" ON public.purchases;