
ALTER TABLE public.shop_plans 
ADD COLUMN temp_weapon_count integer NOT NULL DEFAULT 0,
ADD COLUMN renewal_weapon_count integer NOT NULL DEFAULT 0;
