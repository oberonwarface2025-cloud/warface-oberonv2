
-- Add nick column to user_registration_bonus for per-nick tracking
ALTER TABLE public.user_registration_bonus ADD COLUMN IF NOT EXISTS nick TEXT;

-- Create bonus_logs table for full audit trail
CREATE TABLE IF NOT EXISTS public.bonus_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  nick TEXT NOT NULL,
  purchase_id UUID,
  bonus_pin_id UUID,
  bonus_pin_code TEXT,
  action TEXT NOT NULL, -- 'granted', 'blocked_nick_used', 'blocked_no_pins', 'blocked_not_first_purchase'
  details TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- RLS for bonus_logs
ALTER TABLE public.bonus_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage bonus logs" ON public.bonus_logs
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can view their own bonus logs" ON public.bonus_logs
  FOR SELECT USING (auth.uid() = user_id);

-- Update handle_new_user to NOT auto-assign PINs anymore (bonus is now on first purchase)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Create profile
  INSERT INTO public.profiles (id, email, nick)
  VALUES (new.id, new.email, new.raw_user_meta_data ->> 'nick');
  
  -- Create user role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (new.id, 'user');
  
  -- Bonus is now granted on first purchase, not on registration
  
  RETURN new;
END;
$function$;
