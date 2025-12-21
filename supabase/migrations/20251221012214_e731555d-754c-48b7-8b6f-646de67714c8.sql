-- Create purchase_pins table to support multiple PINs per purchase
CREATE TABLE public.purchase_pins (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  purchase_id UUID NOT NULL REFERENCES public.purchases(id) ON DELETE CASCADE,
  cash_pin_id UUID NOT NULL REFERENCES public.cash_pins(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(purchase_id, cash_pin_id)
);

-- Enable RLS
ALTER TABLE public.purchase_pins ENABLE ROW LEVEL SECURITY;

-- Users can view their own purchase pins
CREATE POLICY "Users can view their own purchase pins"
ON public.purchase_pins
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.purchases
    WHERE purchases.id = purchase_pins.purchase_id
    AND purchases.user_id = auth.uid()
  )
);

-- Admins can view all purchase pins
CREATE POLICY "Admins can view all purchase pins"
ON public.purchase_pins
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));