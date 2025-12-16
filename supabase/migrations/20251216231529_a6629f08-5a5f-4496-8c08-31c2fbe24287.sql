-- Site settings table for global theme
CREATE TABLE public.site_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  value text NOT NULL,
  updated_at timestamp with time zone DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id)
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view site settings" ON public.site_settings
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage site settings" ON public.site_settings
  FOR ALL USING (has_role(auth.uid(), 'admin'));

-- Insert default theme
INSERT INTO public.site_settings (key, value) VALUES ('theme', 'combat');

-- Bans table
CREATE TABLE public.bans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nick text NOT NULL,
  reason text NOT NULL,
  banned_at timestamp with time zone DEFAULT now(),
  status text NOT NULL DEFAULT 'active',
  created_by uuid REFERENCES auth.users(id),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.bans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view bans" ON public.bans
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage bans" ON public.bans
  FOR ALL USING (has_role(auth.uid(), 'admin'));

-- Shop plans table
CREATE TABLE public.shop_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  cash_amount integer NOT NULL,
  price decimal(10,2) NOT NULL,
  description text,
  is_active boolean DEFAULT true,
  order_index integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.shop_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active shop plans" ON public.shop_plans
  FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can manage shop plans" ON public.shop_plans
  FOR ALL USING (has_role(auth.uid(), 'admin'));

-- EULA content table
CREATE TABLE public.eula_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL DEFAULT 'Termos de Uso e Regras',
  content text NOT NULL,
  updated_at timestamp with time zone DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id)
);

ALTER TABLE public.eula_content ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view EULA" ON public.eula_content
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage EULA" ON public.eula_content
  FOR ALL USING (has_role(auth.uid(), 'admin'));

-- Insert default EULA
INSERT INTO public.eula_content (title, content) VALUES (
  'Termos de Uso e Regras',
  '# Termos de Uso

## 1. Aceitação dos Termos
Ao acessar e usar este serviço, você concorda com estes termos.

## 2. Regras de Conduta
- Respeite outros jogadores
- Não use hacks, cheats ou programas ilegais
- Não compartilhe sua conta
- Não faça spam ou flood no chat

## 3. Punições
Violações das regras podem resultar em:
- Aviso
- Suspensão temporária
- Banimento permanente

## 4. Privacidade
Seus dados são protegidos conforme nossa política de privacidade.

## 5. Alterações
Reservamo-nos o direito de alterar estes termos a qualquer momento.'
);