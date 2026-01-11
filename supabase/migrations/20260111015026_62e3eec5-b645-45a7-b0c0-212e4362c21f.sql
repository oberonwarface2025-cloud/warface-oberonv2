-- Tabela para sessões de votação
CREATE TABLE public.weapon_votes_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabela para votos dos usuários
CREATE TABLE public.weapon_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.weapon_votes_sessions(id) ON DELETE CASCADE,
  weapon_id UUID NOT NULL REFERENCES public.weapons(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  voted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(session_id, weapon_id, user_id)
);

-- Enable RLS
ALTER TABLE public.weapon_votes_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weapon_votes ENABLE ROW LEVEL SECURITY;

-- Policies para weapon_votes_sessions
CREATE POLICY "Anyone can view voting sessions"
ON public.weapon_votes_sessions
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Admins can manage voting sessions"
ON public.weapon_votes_sessions
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Policies para weapon_votes
CREATE POLICY "Users can view votes"
ON public.weapon_votes
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Users can vote in open sessions"
ON public.weapon_votes
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.weapon_votes_sessions 
    WHERE id = session_id AND status = 'open'
  )
);

CREATE POLICY "Users can remove their own votes"
ON public.weapon_votes
FOR DELETE
TO authenticated
USING (user_id = auth.uid());

-- Trigger para updated_at
CREATE TRIGGER update_weapon_votes_sessions_updated_at
BEFORE UPDATE ON public.weapon_votes_sessions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();