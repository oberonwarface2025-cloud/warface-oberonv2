-- Add crown_amount and gp_amount columns to shop_plans
ALTER TABLE public.shop_plans 
ADD COLUMN crown_amount integer NOT NULL DEFAULT 0,
ADD COLUMN gp_amount integer NOT NULL DEFAULT 0;