-- Add activation_price column to shop_plans for sponsor plans
ALTER TABLE public.shop_plans 
ADD COLUMN activation_price numeric DEFAULT NULL;

-- Add comment explaining the column
COMMENT ON COLUMN public.shop_plans.activation_price IS 'One-time activation fee for sponsor plans (separate from monthly price)';