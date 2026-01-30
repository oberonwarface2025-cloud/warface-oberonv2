-- Tabela para controlar quem tem acesso ao painel de despesas
CREATE TABLE public.expense_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  granted_by UUID REFERENCES auth.users(id),
  granted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- Tabela para as despesas
CREATE TABLE public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  amount NUMERIC(10,2) NOT NULL,
  due_date DATE NOT NULL,
  paid_at TIMESTAMP WITH TIME ZONE,
  is_paid BOOLEAN NOT NULL DEFAULT false,
  is_recurring BOOLEAN NOT NULL DEFAULT false,
  recurrence_type TEXT, -- 'monthly', 'weekly', 'yearly'
  category TEXT NOT NULL DEFAULT 'Geral',
  notes TEXT,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Habilitar RLS
ALTER TABLE public.expense_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

-- Função para verificar acesso às despesas
CREATE OR REPLACE FUNCTION public.has_expense_access(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.expense_access WHERE user_id = _user_id
  )
$$;

-- Políticas para expense_access
CREATE POLICY "Admins com acesso podem ver todos os acessos"
ON public.expense_access FOR SELECT
USING (has_expense_access(auth.uid()));

CREATE POLICY "Apenas quem tem acesso pode gerenciar acessos"
ON public.expense_access FOR ALL
USING (has_expense_access(auth.uid()))
WITH CHECK (has_expense_access(auth.uid()));

-- Políticas para expenses
CREATE POLICY "Usuários com acesso podem ver despesas"
ON public.expenses FOR SELECT
USING (has_expense_access(auth.uid()));

CREATE POLICY "Usuários com acesso podem criar despesas"
ON public.expenses FOR INSERT
WITH CHECK (has_expense_access(auth.uid()));

CREATE POLICY "Usuários com acesso podem editar despesas"
ON public.expenses FOR UPDATE
USING (has_expense_access(auth.uid()));

CREATE POLICY "Usuários com acesso podem deletar despesas"
ON public.expenses FOR DELETE
USING (has_expense_access(auth.uid()));

-- Trigger para atualizar updated_at
CREATE TRIGGER update_expenses_updated_at
BEFORE UPDATE ON public.expenses
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();