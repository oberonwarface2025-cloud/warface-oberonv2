
-- Create table to log all Telegram notifications
CREATE TABLE public.telegram_notification_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  purchase_id UUID REFERENCES public.purchases(id),
  notification_type TEXT NOT NULL DEFAULT 'sale',
  status TEXT NOT NULL DEFAULT 'pending',
  message_preview TEXT,
  error_message TEXT,
  telegram_response JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  sent_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS
ALTER TABLE public.telegram_notification_logs ENABLE ROW LEVEL SECURITY;

-- Only admins can view logs
CREATE POLICY "Admins can view notification logs"
ON public.telegram_notification_logs
FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

-- Create index for faster lookups
CREATE INDEX idx_telegram_logs_purchase_id ON public.telegram_notification_logs(purchase_id);
CREATE INDEX idx_telegram_logs_created_at ON public.telegram_notification_logs(created_at DESC);
