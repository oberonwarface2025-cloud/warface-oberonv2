-- Add confirmed column to raffle_packages for admin confirmation before releasing PIN
ALTER TABLE public.raffle_packages 
ADD COLUMN IF NOT EXISTS pin_confirmed boolean NOT NULL DEFAULT false;

-- Enable realtime for raffle_packages to notify winners
ALTER PUBLICATION supabase_realtime ADD TABLE public.raffle_packages;