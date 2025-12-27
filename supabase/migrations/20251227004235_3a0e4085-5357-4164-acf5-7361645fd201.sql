-- Add weapon_type column to weapons table for categorization (Gold, Custom, Variadas)
ALTER TABLE public.weapons ADD COLUMN IF NOT EXISTS weapon_type text NOT NULL DEFAULT 'variadas';

-- Add plan_type column to shop_plans to identify weapon-only plans
ALTER TABLE public.shop_plans ADD COLUMN IF NOT EXISTS plan_type text NOT NULL DEFAULT 'cash';

-- Create index for efficient filtering
CREATE INDEX IF NOT EXISTS idx_weapons_weapon_type ON public.weapons(weapon_type);
CREATE INDEX IF NOT EXISTS idx_shop_plans_plan_type ON public.shop_plans(plan_type);

-- Insert default weapon plans (Gold, Custom, Variadas)
INSERT INTO public.shop_plans (name, cash_amount, crown_amount, gp_amount, price, description, is_active, order_index, has_permanent_weapons, weapon_count, plan_type)
VALUES 
  ('Arma Gold', 0, 0, 0, 50.00, 'Escolha sua arma Gold permanente', true, 100, true, 1, 'weapon_gold'),
  ('Arma Custom', 0, 0, 0, 40.00, 'Escolha sua arma Custom permanente', true, 101, true, 1, 'weapon_custom'),
  ('Arma Variada', 0, 0, 0, 30.00, 'Escolha sua arma permanente de qualquer classe', true, 102, true, 1, 'weapon_variadas')
ON CONFLICT DO NOTHING;