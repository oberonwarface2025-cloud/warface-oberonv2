
-- Add simple plan settings to migration_settings
ALTER TABLE migration_settings
ADD COLUMN simple_plan_enabled boolean DEFAULT true,
ADD COLUMN simple_plan_name text DEFAULT 'Migração Simples',
ADD COLUMN simple_plan_price numeric DEFAULT 0,
ADD COLUMN simple_weapon_count integer DEFAULT 5,
ADD COLUMN simple_pistol_count integer DEFAULT 1,
ADD COLUMN simple_knife_count integer DEFAULT 1,
ADD COLUMN simple_ribbon_count integer DEFAULT 3,
ADD COLUMN general_plan_enabled boolean DEFAULT true,
ADD COLUMN general_plan_name text DEFAULT 'Migração Geral';

-- Add plan_type and extra item counts to migration_orders
ALTER TABLE migration_orders
ADD COLUMN plan_type text DEFAULT 'general',
ADD COLUMN pistol_count integer DEFAULT 0,
ADD COLUMN knife_count integer DEFAULT 0;

-- Create discount tiers table for volume pricing
CREATE TABLE migration_discount_tiers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  min_weapons integer NOT NULL DEFAULT 0,
  max_weapons integer,
  price_per_weapon numeric NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE migration_discount_tiers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage discount tiers" ON migration_discount_tiers FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Anyone can view discount tiers" ON migration_discount_tiers FOR SELECT USING (true);
