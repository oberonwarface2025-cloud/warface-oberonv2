-- Add featured columns to weapons table
ALTER TABLE public.weapons 
ADD COLUMN is_featured boolean NOT NULL DEFAULT false,
ADD COLUMN featured_order integer NOT NULL DEFAULT 0;

-- Create index for featured weapons query
CREATE INDEX idx_weapons_featured ON public.weapons (is_featured, featured_order) WHERE is_featured = true;