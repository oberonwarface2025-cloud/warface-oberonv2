
-- Add loyalty discount and loyalty months fields to shop_plans
ALTER TABLE public.shop_plans ADD COLUMN IF NOT EXISTS loyalty_months integer DEFAULT 12;
ALTER TABLE public.shop_plans ADD COLUMN IF NOT EXISTS loyalty_discount_percent numeric DEFAULT 0;
