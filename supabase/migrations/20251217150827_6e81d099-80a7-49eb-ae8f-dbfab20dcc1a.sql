-- Create clans table for ranking
CREATE TABLE public.clans (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  position INTEGER NOT NULL,
  name TEXT NOT NULL,
  tag TEXT NOT NULL,
  members INTEGER NOT NULL DEFAULT 0,
  wins INTEGER NOT NULL DEFAULT 0,
  score INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(position)
);

-- Enable RLS
ALTER TABLE public.clans ENABLE ROW LEVEL SECURITY;

-- Anyone can view clans
CREATE POLICY "Anyone can view clans"
ON public.clans
FOR SELECT
USING (true);

-- Admins can manage clans
CREATE POLICY "Admins can manage clans"
ON public.clans
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Insert default top 10 clans
INSERT INTO public.clans (position, name, tag, members, wins, score) VALUES
(1, 'Elite Warriors', '[EW]', 50, 1250, 98500),
(2, 'Shadow Strike', '[SS]', 45, 1180, 92300),
(3, 'Death Squad', '[DS]', 48, 1100, 88700),
(4, 'Iron Legion', '[IL]', 42, 980, 81200),
(5, 'Night Hunters', '[NH]', 40, 920, 76500),
(6, 'Alpha Team', '[AT]', 38, 870, 71800),
(7, 'Phoenix Rising', '[PR]', 35, 810, 67200),
(8, 'Steel Wolves', '[SW]', 33, 760, 62500),
(9, 'Thunder Force', '[TF]', 30, 700, 58100),
(10, 'Venom Squad', '[VS]', 28, 650, 53800);