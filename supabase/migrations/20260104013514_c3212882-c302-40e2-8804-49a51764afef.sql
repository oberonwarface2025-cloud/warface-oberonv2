-- Update RLS policy to include 'finished' status
DROP POLICY IF EXISTS "Anyone can view active raffles" ON public.raffles;

CREATE POLICY "Anyone can view active raffles" 
ON public.raffles 
FOR SELECT 
USING (status = ANY (ARRAY['active'::text, 'completed'::text, 'finished'::text]));

-- Also update raffle_packages policy
DROP POLICY IF EXISTS "Anyone can view raffle packages" ON public.raffle_packages;

CREATE POLICY "Anyone can view raffle packages" 
ON public.raffle_packages 
FOR SELECT 
USING (EXISTS ( SELECT 1
   FROM raffles
  WHERE ((raffles.id = raffle_packages.raffle_id) AND (raffles.status = ANY (ARRAY['active'::text, 'completed'::text, 'finished'::text])))));

-- Also update raffle_participants policy  
DROP POLICY IF EXISTS "Anyone can view participants of active raffles" ON public.raffle_participants;

CREATE POLICY "Anyone can view participants of active raffles" 
ON public.raffle_participants 
FOR SELECT 
USING (EXISTS ( SELECT 1
   FROM raffles
  WHERE ((raffles.id = raffle_participants.raffle_id) AND (raffles.status = ANY (ARRAY['active'::text, 'completed'::text, 'finished'::text])))));