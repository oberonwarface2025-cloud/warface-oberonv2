-- Add RLS policy to allow anonymous users to count available pins for shop display
CREATE POLICY "Anyone can count available pins by plan"
ON public.cash_pins
FOR SELECT
USING (is_used = false);