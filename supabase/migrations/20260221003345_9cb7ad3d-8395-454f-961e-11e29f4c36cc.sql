-- Add raffle_access column to user_roles
ALTER TABLE public.user_roles ADD COLUMN IF NOT EXISTS raffle_access boolean NOT NULL DEFAULT false;

-- Grant raffle_access to marcoshmddaurelio@gmail.com
UPDATE public.user_roles 
SET raffle_access = true 
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'marcoshmddaurelio@gmail.com');