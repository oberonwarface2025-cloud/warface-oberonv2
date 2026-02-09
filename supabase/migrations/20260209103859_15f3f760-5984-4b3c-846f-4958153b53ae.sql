-- Table for registration bonus settings
CREATE TABLE public.registration_bonus_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  is_enabled boolean NOT NULL DEFAULT false,
  welcome_message text DEFAULT 'Parabéns! Você recebeu um bônus de boas-vindas!',
  updated_at timestamp with time zone DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id)
);

-- Insert default settings
INSERT INTO public.registration_bonus_settings (id, is_enabled) 
VALUES ('00000000-0000-0000-0000-000000000001', false);

-- Table for registration bonus PINs (pool of PINs to be assigned)
CREATE TABLE public.registration_bonus_pins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pin_code text NOT NULL UNIQUE,
  cash_amount integer NOT NULL DEFAULT 0,
  gp_amount integer NOT NULL DEFAULT 0,
  crown_amount integer NOT NULL DEFAULT 0,
  is_assigned boolean NOT NULL DEFAULT false,
  assigned_to uuid REFERENCES auth.users(id),
  assigned_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Table to track user bonus claims (prevents multi-claiming)
CREATE TABLE public.user_registration_bonus (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  pin_id uuid REFERENCES public.registration_bonus_pins(id),
  phone_verified boolean NOT NULL DEFAULT false,
  phone_number text,
  claimed_at timestamp with time zone DEFAULT now()
);

-- Index for faster lookups
CREATE INDEX idx_registration_bonus_pins_assigned ON public.registration_bonus_pins(is_assigned);
CREATE INDEX idx_user_registration_bonus_phone ON public.user_registration_bonus(phone_number);

-- Enable RLS
ALTER TABLE public.registration_bonus_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registration_bonus_pins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_registration_bonus ENABLE ROW LEVEL SECURITY;

-- RLS Policies for registration_bonus_settings
CREATE POLICY "Anyone can view bonus settings"
ON public.registration_bonus_settings FOR SELECT
USING (true);

CREATE POLICY "Admins can update bonus settings"
ON public.registration_bonus_settings FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for registration_bonus_pins
CREATE POLICY "Admins can manage bonus pins"
ON public.registration_bonus_pins FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view their own assigned pin"
ON public.registration_bonus_pins FOR SELECT
USING (assigned_to = auth.uid());

-- RLS Policies for user_registration_bonus
CREATE POLICY "Admins can view all bonus claims"
ON public.user_registration_bonus FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view and update their own bonus"
ON public.user_registration_bonus FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own bonus claim"
ON public.user_registration_bonus FOR INSERT
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own bonus"
ON public.user_registration_bonus FOR UPDATE
USING (user_id = auth.uid());