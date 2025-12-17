-- Add leader column to clans table
ALTER TABLE public.clans ADD COLUMN leader TEXT NOT NULL DEFAULT 'Sem líder';