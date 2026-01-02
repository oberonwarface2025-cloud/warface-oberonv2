-- Add discord_username to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS discord_username text;

-- Create raffles table
CREATE TABLE public.raffles (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'completed', 'cancelled')),
  scheduled_at timestamp with time zone,
  completed_at timestamp with time zone,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create raffle_packages table (packages in a raffle)
CREATE TABLE public.raffle_packages (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  raffle_id uuid NOT NULL REFERENCES public.raffles(id) ON DELETE CASCADE,
  shop_plan_id uuid NOT NULL REFERENCES public.shop_plans(id) ON DELETE CASCADE,
  winner_user_id uuid REFERENCES auth.users(id),
  pin_awarded_id uuid REFERENCES public.cash_pins(id),
  drawn_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create raffle_participants table
CREATE TABLE public.raffle_participants (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  raffle_id uuid NOT NULL REFERENCES public.raffles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  discord_username text NOT NULL,
  discord_verified boolean NOT NULL DEFAULT false,
  participated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(raffle_id, user_id)
);

-- Enable RLS
ALTER TABLE public.raffles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.raffle_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.raffle_participants ENABLE ROW LEVEL SECURITY;

-- RLS for raffles
CREATE POLICY "Admins can manage raffles" ON public.raffles
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Anyone can view active raffles" ON public.raffles
  FOR SELECT USING (status IN ('active', 'completed'));

-- RLS for raffle_packages
CREATE POLICY "Admins can manage raffle packages" ON public.raffle_packages
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Anyone can view raffle packages" ON public.raffle_packages
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.raffles WHERE id = raffle_id AND status IN ('active', 'completed'))
  );

-- RLS for raffle_participants
CREATE POLICY "Admins can manage participants" ON public.raffle_participants
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can participate in raffles" ON public.raffle_participants
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (SELECT 1 FROM public.raffles WHERE id = raffle_id AND status = 'active')
  );

CREATE POLICY "Anyone can view participants of active raffles" ON public.raffle_participants
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.raffles WHERE id = raffle_id AND status IN ('active', 'completed'))
  );

-- Trigger for updated_at on raffles
CREATE TRIGGER update_raffles_updated_at
  BEFORE UPDATE ON public.raffles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();