
-- Tabela de sessões da Sala Premiada
CREATE TABLE public.prize_room_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'open',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.prize_room_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage prize room sessions" ON public.prize_room_sessions
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Anyone can view open sessions" ON public.prize_room_sessions
  FOR SELECT TO authenticated
  USING (status IN ('open', 'closed'));

-- Tabela de participantes da Sala Premiada
CREATE TABLE public.prize_room_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.prize_room_sessions(id) ON DELETE CASCADE,
  nick text NOT NULL,
  user_id uuid,
  is_manual boolean NOT NULL DEFAULT false,
  added_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(session_id, nick)
);

ALTER TABLE public.prize_room_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage prize room participants" ON public.prize_room_participants
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Anyone can view participants" ON public.prize_room_participants
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM prize_room_sessions WHERE id = prize_room_participants.session_id AND status IN ('open', 'closed')
  ));
