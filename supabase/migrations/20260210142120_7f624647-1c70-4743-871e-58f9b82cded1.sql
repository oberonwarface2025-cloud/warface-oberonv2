
-- Table to track low stock alerts and their restock confirmation
CREATE TABLE public.stock_alerts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  alerts JSONB NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'pending',
  telegram_message_id BIGINT,
  telegram_chat_id BIGINT,
  confirmed_at TIMESTAMPTZ,
  confirmed_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.stock_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage stock alerts"
ON public.stock_alerts
FOR ALL
USING (public.has_role(auth.uid(), 'admin'));
