-- Add cashback flag to shop_plans
ALTER TABLE public.shop_plans ADD COLUMN IF NOT EXISTS has_cashback boolean NOT NULL DEFAULT false;

-- Create table to track cashback progress per user
CREATE TABLE public.user_cashback_progress (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  purchase_count integer NOT NULL DEFAULT 0,
  last_cashback_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT unique_user_cashback UNIQUE (user_id)
);

-- Enable RLS
ALTER TABLE public.user_cashback_progress ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own cashback progress"
ON public.user_cashback_progress
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all cashback progress"
ON public.user_cashback_progress
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Add comment for documentation
COMMENT ON TABLE public.user_cashback_progress IS 'Tracks user purchase count for cashback rewards - every 5th purchase gets double benefits';