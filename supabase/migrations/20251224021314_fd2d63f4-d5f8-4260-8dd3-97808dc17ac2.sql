-- Create weapon_requests table to track pending weapon selections
CREATE TABLE public.weapon_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  purchase_id UUID NOT NULL,
  shop_plan_id UUID NOT NULL,
  weapon_count INTEGER NOT NULL DEFAULT 1,
  weapons_selected JSONB DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(purchase_id)
);

-- Enable RLS
ALTER TABLE public.weapon_requests ENABLE ROW LEVEL SECURITY;

-- Users can view their own weapon requests
CREATE POLICY "Users can view their own weapon requests"
ON public.weapon_requests
FOR SELECT
USING (auth.uid() = user_id);

-- Admins can view all weapon requests
CREATE POLICY "Admins can view all weapon requests"
ON public.weapon_requests
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Admins can manage all weapon requests
CREATE POLICY "Admins can manage weapon requests"
ON public.weapon_requests
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));