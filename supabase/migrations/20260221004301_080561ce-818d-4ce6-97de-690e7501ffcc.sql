
-- Create raffle bans table
CREATE TABLE public.raffle_bans (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  ban_type TEXT NOT NULL DEFAULT 'silent', -- 'silent' or 'blocked'
  reason TEXT,
  banned_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Unique constraint per user (one ban per user)
ALTER TABLE public.raffle_bans ADD CONSTRAINT raffle_bans_user_id_unique UNIQUE (user_id);

-- Enable RLS
ALTER TABLE public.raffle_bans ENABLE ROW LEVEL SECURITY;

-- Admins can manage raffle bans
CREATE POLICY "Admins can manage raffle bans"
ON public.raffle_bans
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Users can check if they are banned (needed for blocking inscription)
CREATE POLICY "Users can view their own ban"
ON public.raffle_bans
FOR SELECT
USING (auth.uid() = user_id);
