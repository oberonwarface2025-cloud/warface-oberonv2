-- Table to store PINs for each shop plan
CREATE TABLE public.cash_pins (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  shop_plan_id UUID NOT NULL REFERENCES public.shop_plans(id) ON DELETE CASCADE,
  pin_code TEXT NOT NULL,
  is_used BOOLEAN NOT NULL DEFAULT false,
  purchased_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  purchased_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Table to track purchases
CREATE TABLE public.purchases (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shop_plan_id UUID NOT NULL REFERENCES public.shop_plans(id) ON DELETE CASCADE,
  cash_pin_id UUID REFERENCES public.cash_pins(id) ON DELETE SET NULL,
  payment_id TEXT,
  payment_status TEXT NOT NULL DEFAULT 'pending',
  qr_code TEXT,
  qr_code_base64 TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.cash_pins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;

-- RLS policies for cash_pins
CREATE POLICY "Admins can manage cash pins"
ON public.cash_pins
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'))
WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view their purchased pins"
ON public.cash_pins
FOR SELECT
TO authenticated
USING (purchased_by = auth.uid());

-- RLS policies for purchases
CREATE POLICY "Admins can view all purchases"
ON public.purchases
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view their own purchases"
ON public.purchases
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Users can create their own purchases"
ON public.purchases
FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Service role can update purchases"
ON public.purchases
FOR UPDATE
TO authenticated
USING (user_id = auth.uid());

-- Create index for faster queries
CREATE INDEX idx_cash_pins_shop_plan ON public.cash_pins(shop_plan_id);
CREATE INDEX idx_cash_pins_available ON public.cash_pins(shop_plan_id, is_used) WHERE is_used = false;
CREATE INDEX idx_purchases_user ON public.purchases(user_id);
CREATE INDEX idx_purchases_payment ON public.purchases(payment_id);