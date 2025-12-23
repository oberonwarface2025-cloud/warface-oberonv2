-- Add is_test column to purchases table
ALTER TABLE public.purchases ADD COLUMN is_test BOOLEAN NOT NULL DEFAULT false;