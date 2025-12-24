-- Create function to update timestamps if it doesn't exist
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create weapons catalog table
CREATE TABLE public.weapons (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  category TEXT NOT NULL DEFAULT 'Assault',
  is_active BOOLEAN NOT NULL DEFAULT true,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.weapons ENABLE ROW LEVEL SECURITY;

-- Anyone can view active weapons
CREATE POLICY "Anyone can view active weapons"
ON public.weapons
FOR SELECT
USING (is_active = true);

-- Admins can manage weapons
CREATE POLICY "Admins can manage weapons"
ON public.weapons
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Add weapon_count to shop_plans (how many weapons user can choose)
ALTER TABLE public.shop_plans
ADD COLUMN weapon_count INTEGER NOT NULL DEFAULT 0;

-- Create trigger for updated_at
CREATE TRIGGER update_weapons_updated_at
BEFORE UPDATE ON public.weapons
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();