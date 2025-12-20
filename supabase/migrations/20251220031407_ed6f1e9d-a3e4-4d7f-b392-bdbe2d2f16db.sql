-- Add financial_access column to user_roles table
ALTER TABLE public.user_roles 
ADD COLUMN financial_access BOOLEAN NOT NULL DEFAULT false;

-- Grant financial access to the super admin email
UPDATE public.user_roles 
SET financial_access = true 
WHERE user_id IN (
  SELECT id FROM public.profiles WHERE email = 'weltomtavares01@gmail.com'
);

-- Create function to check financial access
CREATE OR REPLACE FUNCTION public.has_financial_access(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id 
      AND role = 'admin'
      AND financial_access = true
  )
$$;