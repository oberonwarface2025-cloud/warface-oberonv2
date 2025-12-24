-- Add column for permanent weapons option in shop_plans
ALTER TABLE public.shop_plans ADD COLUMN IF NOT EXISTS has_permanent_weapons BOOLEAN NOT NULL DEFAULT false;

-- Add column to track if user confirmed their nick
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS nick_confirmed BOOLEAN NOT NULL DEFAULT false;