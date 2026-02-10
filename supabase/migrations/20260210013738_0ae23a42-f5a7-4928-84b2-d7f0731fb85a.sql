
-- Table to track registration IPs and device fingerprints
CREATE TABLE public.registration_security (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  ip_address TEXT NOT NULL,
  device_fingerprint TEXT,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.registration_security ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage registration security"
  ON public.registration_security FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Service role can insert"
  ON public.registration_security FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can view their own"
  ON public.registration_security FOR SELECT
  USING (user_id = auth.uid());

-- Table for blocked/approved IPs
CREATE TABLE public.ip_allowlist (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ip_address TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'blocked', -- 'blocked' or 'allowed'
  reason TEXT,
  admin_notes TEXT,
  reviewed_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.ip_allowlist ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage ip allowlist"
  ON public.ip_allowlist FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Add bonus_blocked flag to profiles or registration_bonus
ALTER TABLE public.user_registration_bonus ADD COLUMN IF NOT EXISTS ip_address TEXT;
ALTER TABLE public.user_registration_bonus ADD COLUMN IF NOT EXISTS device_fingerprint TEXT;
ALTER TABLE public.user_registration_bonus ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.user_registration_bonus ADD COLUMN IF NOT EXISTS block_reason TEXT;

-- Index for fast IP lookups
CREATE INDEX idx_registration_security_ip ON public.registration_security(ip_address);
CREATE INDEX idx_registration_security_fingerprint ON public.registration_security(device_fingerprint);
CREATE INDEX idx_ip_allowlist_ip ON public.ip_allowlist(ip_address);
