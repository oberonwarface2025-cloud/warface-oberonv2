-- Add expires_at column to bans table for temporary bans
ALTER TABLE public.bans 
ADD COLUMN expires_at timestamp with time zone DEFAULT NULL;

-- Add is_permanent column to indicate if ban is permanent
ALTER TABLE public.bans 
ADD COLUMN is_permanent boolean DEFAULT true;