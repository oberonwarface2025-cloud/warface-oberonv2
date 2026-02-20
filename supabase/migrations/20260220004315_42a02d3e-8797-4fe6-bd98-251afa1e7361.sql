-- Add is_hidden field to raffle_participants for silent exclusion from draws
ALTER TABLE public.raffle_participants 
ADD COLUMN IF NOT EXISTS is_hidden boolean NOT NULL DEFAULT false;