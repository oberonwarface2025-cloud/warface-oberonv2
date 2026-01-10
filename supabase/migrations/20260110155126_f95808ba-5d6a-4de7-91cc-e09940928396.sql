-- Add manual_pin column to raffle_packages for manual PINs that don't come from the shop
ALTER TABLE public.raffle_packages 
ADD COLUMN manual_pin TEXT DEFAULT NULL;

-- Add manual_pin_currency column to store the type of currency (CASH, GP, CROWN, etc.)
ALTER TABLE public.raffle_packages 
ADD COLUMN manual_pin_currency TEXT DEFAULT NULL;

-- Add is_manual column to distinguish manual packages from shop packages
ALTER TABLE public.raffle_packages 
ADD COLUMN is_manual BOOLEAN DEFAULT FALSE;

-- Add manual_description to describe manual prizes
ALTER TABLE public.raffle_packages 
ADD COLUMN manual_description TEXT DEFAULT NULL;

-- Make shop_plan_id nullable for manual packages
ALTER TABLE public.raffle_packages 
ALTER COLUMN shop_plan_id DROP NOT NULL;