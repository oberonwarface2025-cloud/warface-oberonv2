-- Add price_paid column to store the actual price at time of purchase
ALTER TABLE public.purchases 
ADD COLUMN IF NOT EXISTS price_paid numeric;

-- Update existing purchases with current plan prices (best effort for historical data)
UPDATE public.purchases p
SET price_paid = sp.price
FROM public.shop_plans sp
WHERE p.shop_plan_id = sp.id
AND p.price_paid IS NULL;