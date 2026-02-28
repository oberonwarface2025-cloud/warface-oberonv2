
-- Migration settings table
CREATE TABLE public.migration_settings (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  weapon_price numeric NOT NULL DEFAULT 0,
  ribbon_price numeric NOT NULL DEFAULT 0,
  migration_days integer NOT NULL DEFAULT 7,
  is_enabled boolean NOT NULL DEFAULT true,
  discord_notice text DEFAULT 'Será necessário enviar um breve vídeo da conta no Discord para validação.',
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_by uuid
);

-- Insert default settings
INSERT INTO public.migration_settings (weapon_price, ribbon_price, migration_days)
VALUES (5.00, 3.00, 7);

-- Migration orders table
CREATE TABLE public.migration_orders (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  nick text NOT NULL,
  weapon_count integer NOT NULL DEFAULT 0,
  ribbon_count integer NOT NULL DEFAULT 0,
  total_price numeric NOT NULL DEFAULT 0,
  payment_id text,
  payment_status text NOT NULL DEFAULT 'pending',
  qr_code text,
  qr_code_base64 text,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- RLS for migration_settings
ALTER TABLE public.migration_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage migration settings"
  ON public.migration_settings FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Anyone can read migration settings"
  ON public.migration_settings FOR SELECT
  USING (true);

-- RLS for migration_orders
ALTER TABLE public.migration_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage all migration orders"
  ON public.migration_orders FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can create their own migration orders"
  ON public.migration_orders FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can view their own migration orders"
  ON public.migration_orders FOR SELECT
  USING (user_id = auth.uid());
