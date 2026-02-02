-- Tabela para gerenciar assinaturas de patrocinador
CREATE TABLE public.sponsor_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shop_plan_id UUID NOT NULL REFERENCES public.shop_plans(id),
  purchase_id UUID REFERENCES public.purchases(id),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending_renewal', 'expired', 'cancelled')),
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  renewed_at TIMESTAMP WITH TIME ZONE,
  weapons_selected JSONB DEFAULT '[]'::jsonb,
  weapons_claimed BOOLEAN DEFAULT false,
  notified_7_days BOOLEAN DEFAULT false,
  notified_3_days BOOLEAN DEFAULT false,
  notified_1_day BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, shop_plan_id)
);

-- Tabela para histórico de PINs liberados para patrocinadores
CREATE TABLE public.sponsor_pins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES public.sponsor_subscriptions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  pin_code TEXT NOT NULL,
  currency_type TEXT NOT NULL DEFAULT 'CASH',
  period_start TIMESTAMP WITH TIME ZONE NOT NULL,
  period_end TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Tabela para log de notificações de renovação
CREATE TABLE public.sponsor_notification_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES public.sponsor_subscriptions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  notification_type TEXT NOT NULL CHECK (notification_type IN ('7_days', '3_days', '1_day', 'expired', 'renewed')),
  telegram_sent BOOLEAN DEFAULT false,
  whatsapp_sent BOOLEAN DEFAULT false,
  sent_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  error_message TEXT
);

-- Enable RLS
ALTER TABLE public.sponsor_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sponsor_pins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sponsor_notification_logs ENABLE ROW LEVEL SECURITY;

-- Policies for sponsor_subscriptions
CREATE POLICY "Users can view their own subscriptions"
ON public.sponsor_subscriptions FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all subscriptions"
ON public.sponsor_subscriptions FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Policies for sponsor_pins
CREATE POLICY "Users can view their own pins"
ON public.sponsor_pins FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all sponsor pins"
ON public.sponsor_pins FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Policies for sponsor_notification_logs
CREATE POLICY "Users can view their own notification logs"
ON public.sponsor_notification_logs FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Admins can view all notification logs"
ON public.sponsor_notification_logs FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Trigger para atualizar updated_at
CREATE TRIGGER update_sponsor_subscriptions_updated_at
BEFORE UPDATE ON public.sponsor_subscriptions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Função para verificar se usuário é patrocinador ativo
CREATE OR REPLACE FUNCTION public.is_active_sponsor(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.sponsor_subscriptions
    WHERE user_id = _user_id
      AND status = 'active'
      AND expires_at > now()
  )
$$;