-- Permite apagar PINs de bônus sem violar FK em user_registration_bonus
-- Quando um PIN for removido, pin_id na tabela de bônus do usuário vira NULL
ALTER TABLE public.user_registration_bonus
DROP CONSTRAINT IF EXISTS user_registration_bonus_pin_id_fkey;

ALTER TABLE public.user_registration_bonus
ADD CONSTRAINT user_registration_bonus_pin_id_fkey
FOREIGN KEY (pin_id)
REFERENCES public.registration_bonus_pins(id)
ON DELETE SET NULL;