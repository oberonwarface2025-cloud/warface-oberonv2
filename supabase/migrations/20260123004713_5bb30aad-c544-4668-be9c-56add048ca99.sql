-- Create ban_history table for tracking all bans per user
CREATE TABLE public.ban_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nick TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('account', 'chat')),
  ban_type TEXT NOT NULL CHECK (ban_type IN ('temporary', 'permanent')),
  ban_number INTEGER NOT NULL DEFAULT 1,
  reason TEXT NOT NULL,
  duration_days INTEGER,
  banned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE,
  created_by UUID REFERENCES auth.users(id),
  admin_nick TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'removed')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.ban_history ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Anyone can view ban history"
ON public.ban_history
FOR SELECT
USING (true);

CREATE POLICY "Admins can manage ban history"
ON public.ban_history
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Create index for faster nick lookups
CREATE INDEX idx_ban_history_nick ON public.ban_history(nick);
CREATE INDEX idx_ban_history_status ON public.ban_history(status);
CREATE INDEX idx_ban_history_category ON public.ban_history(category);

-- Trigger for updated_at
CREATE TRIGGER update_ban_history_updated_at
BEFORE UPDATE ON public.ban_history
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();