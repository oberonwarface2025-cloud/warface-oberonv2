
CREATE TABLE public.gm_package_pins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pin_code text NOT NULL,
  currency_type text NOT NULL DEFAULT 'CASH',
  winner_name text,
  sent_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  created_by uuid
);

ALTER TABLE public.gm_package_pins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage gm package pins"
ON public.gm_package_pins
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
