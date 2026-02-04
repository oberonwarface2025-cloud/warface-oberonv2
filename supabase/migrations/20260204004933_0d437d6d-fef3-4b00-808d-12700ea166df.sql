-- Create table for bot knowledge categories
CREATE TABLE public.bot_categories (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  order_index INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for bot knowledge entries
CREATE TABLE public.bot_knowledge (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  category_id UUID REFERENCES public.bot_categories(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  keywords TEXT[], -- For better search matching
  order_index INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for bot example images
CREATE TABLE public.bot_images (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  knowledge_id UUID REFERENCES public.bot_knowledge(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  caption TEXT,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for bot settings
CREATE TABLE public.bot_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  value TEXT NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_by UUID
);

-- Create table for chat conversations
CREATE TABLE public.chat_conversations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID,
  session_id TEXT NOT NULL,
  status TEXT DEFAULT 'active', -- active, resolved, escalated
  escalated_at TIMESTAMP WITH TIME ZONE,
  anydesk_code TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for chat messages
CREATE TABLE public.chat_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID REFERENCES public.chat_conversations(id) ON DELETE CASCADE NOT NULL,
  role TEXT NOT NULL, -- user, assistant
  content TEXT NOT NULL,
  images TEXT[], -- Array of image URLs shown in message
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.bot_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bot_knowledge ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bot_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bot_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

-- Bot categories policies (public read, admin write)
CREATE POLICY "Anyone can read active bot categories" 
ON public.bot_categories FOR SELECT 
USING (is_active = true);

CREATE POLICY "Admins can manage bot categories" 
ON public.bot_categories FOR ALL 
USING (public.has_role(auth.uid(), 'admin'));

-- Bot knowledge policies
CREATE POLICY "Anyone can read active bot knowledge" 
ON public.bot_knowledge FOR SELECT 
USING (is_active = true);

CREATE POLICY "Admins can manage bot knowledge" 
ON public.bot_knowledge FOR ALL 
USING (public.has_role(auth.uid(), 'admin'));

-- Bot images policies
CREATE POLICY "Anyone can read bot images" 
ON public.bot_images FOR SELECT 
USING (true);

CREATE POLICY "Admins can manage bot images" 
ON public.bot_images FOR ALL 
USING (public.has_role(auth.uid(), 'admin'));

-- Bot settings policies
CREATE POLICY "Anyone can read bot settings" 
ON public.bot_settings FOR SELECT 
USING (true);

CREATE POLICY "Admins can manage bot settings" 
ON public.bot_settings FOR ALL 
USING (public.has_role(auth.uid(), 'admin'));

-- Chat conversations policies
CREATE POLICY "Users can read own conversations" 
ON public.chat_conversations FOR SELECT 
USING (user_id = auth.uid() OR session_id = session_id);

CREATE POLICY "Anyone can create conversations" 
ON public.chat_conversations FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Anyone can update own conversations" 
ON public.chat_conversations FOR UPDATE 
USING (user_id = auth.uid() OR user_id IS NULL);

CREATE POLICY "Admins can read all conversations" 
ON public.chat_conversations FOR SELECT 
USING (public.has_role(auth.uid(), 'admin'));

-- Chat messages policies
CREATE POLICY "Users can read messages from own conversations" 
ON public.chat_messages FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM public.chat_conversations 
  WHERE id = conversation_id 
  AND (user_id = auth.uid() OR user_id IS NULL)
));

CREATE POLICY "Anyone can insert messages" 
ON public.chat_messages FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Admins can read all messages" 
ON public.chat_messages FOR SELECT 
USING (public.has_role(auth.uid(), 'admin'));

-- Create triggers for updated_at
CREATE TRIGGER update_bot_categories_updated_at
BEFORE UPDATE ON public.bot_categories
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_bot_knowledge_updated_at
BEFORE UPDATE ON public.bot_knowledge
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_bot_settings_updated_at
BEFORE UPDATE ON public.bot_settings
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_chat_conversations_updated_at
BEFORE UPDATE ON public.chat_conversations
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default settings
INSERT INTO public.bot_settings (key, value) VALUES
('discord_link', ''),
('bot_name', 'Assistente Virtual'),
('welcome_message', 'Olá! Sou o assistente virtual. Como posso ajudar você hoje?'),
('escalation_message', 'Entendo que você precisa de ajuda mais especializada. Por favor, me informe seu código AnyDesk para que nossa equipe possa te ajudar remotamente.'),
('bot_enabled', 'true');

-- Insert default categories
INSERT INTO public.bot_categories (name, description, order_index) VALUES
('Instalação', 'Problemas relacionados à instalação do jogo', 1),
('Erros', 'Erros comuns e suas soluções', 2),
('Conta', 'Problemas com conta e login', 3),
('Pagamentos', 'Dúvidas sobre compras e pagamentos', 4),
('Gameplay', 'Dúvidas sobre o jogo', 5);