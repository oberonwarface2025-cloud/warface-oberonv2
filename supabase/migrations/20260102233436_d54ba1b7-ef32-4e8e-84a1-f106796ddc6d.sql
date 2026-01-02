
-- Add phone_number to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone_number text;

-- Create table for verification codes
CREATE TABLE public.verification_codes (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  phone_number text NOT NULL,
  code text NOT NULL,
  type text NOT NULL DEFAULT 'password_reset',
  expires_at timestamp with time zone NOT NULL,
  verified_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create table for password reset history
CREATE TABLE public.password_reset_history (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  phone_number text NOT NULL,
  reset_at timestamp with time zone NOT NULL DEFAULT now(),
  ip_address text,
  user_agent text
);

-- Enable RLS
ALTER TABLE public.verification_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.password_reset_history ENABLE ROW LEVEL SECURITY;

-- RLS for verification_codes
CREATE POLICY "Users can view their own codes"
ON public.verification_codes
FOR SELECT
USING (user_id = auth.uid() OR phone_number IN (SELECT phone_number FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "Anyone can create verification codes"
ON public.verification_codes
FOR INSERT
WITH CHECK (true);

CREATE POLICY "Service role can update codes"
ON public.verification_codes
FOR UPDATE
USING (true);

-- RLS for password_reset_history
CREATE POLICY "Admins can view all password reset history"
ON public.password_reset_history
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can view their own reset history"
ON public.password_reset_history
FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Service role can insert reset history"
ON public.password_reset_history
FOR INSERT
WITH CHECK (true);

-- Create index for faster lookups
CREATE INDEX idx_verification_codes_phone ON public.verification_codes(phone_number, type, expires_at);
CREATE INDEX idx_password_reset_history_user ON public.password_reset_history(user_id, reset_at DESC);
