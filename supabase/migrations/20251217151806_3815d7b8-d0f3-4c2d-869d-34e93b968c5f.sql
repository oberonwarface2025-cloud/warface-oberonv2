-- Make tag column nullable
ALTER TABLE public.clans ALTER COLUMN tag DROP NOT NULL;