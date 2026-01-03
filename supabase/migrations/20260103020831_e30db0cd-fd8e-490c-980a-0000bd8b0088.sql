-- Add image_url column to raffles table
ALTER TABLE public.raffles ADD COLUMN IF NOT EXISTS image_url TEXT;