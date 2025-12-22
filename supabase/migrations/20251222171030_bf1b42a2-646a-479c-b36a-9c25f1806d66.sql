-- Permitir que usuários autenticados vejam PINs disponíveis para contagem de estoque
CREATE POLICY "Authenticated users can view available pins count"
ON public.cash_pins
FOR SELECT
TO authenticated
USING (is_used = false);