-- Remove duplicate cash_pins keeping only the oldest one per pin_code
DELETE FROM public.cash_pins a
USING public.cash_pins b
WHERE a.pin_code = b.pin_code
  AND a.created_at > b.created_at;

-- Now remove exact duplicates (same created_at) keeping lowest id
DELETE FROM public.cash_pins a
USING public.cash_pins b
WHERE a.pin_code = b.pin_code
  AND a.id > b.id;

-- Add unique constraints
ALTER TABLE public.cash_pins ADD CONSTRAINT cash_pins_pin_code_unique UNIQUE (pin_code);
ALTER TABLE public.gm_package_pins ADD CONSTRAINT gm_package_pins_pin_code_unique UNIQUE (pin_code);
ALTER TABLE public.registration_bonus_pins ADD CONSTRAINT registration_bonus_pins_pin_code_unique UNIQUE (pin_code);