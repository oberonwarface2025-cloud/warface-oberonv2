-- Add currency_type column to cash_pins table
ALTER TABLE public.cash_pins 
ADD COLUMN currency_type text NOT NULL DEFAULT 'CASH';

-- Add a check constraint for valid currency types
ALTER TABLE public.cash_pins 
ADD CONSTRAINT cash_pins_currency_type_check 
CHECK (currency_type IN ('GP', 'CASH', 'CROWN'));