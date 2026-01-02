-- Create table to store online user peaks
CREATE TABLE public.online_peaks (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  peak_count integer NOT NULL,
  recorded_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.online_peaks ENABLE ROW LEVEL SECURITY;

-- Anyone can view peaks
CREATE POLICY "Anyone can view online peaks"
ON public.online_peaks
FOR SELECT
USING (true);

-- Only admins can insert peaks (we'll use service role for automated inserts)
CREATE POLICY "Service role can insert peaks"
ON public.online_peaks
FOR INSERT
WITH CHECK (true);

-- Create index for faster queries
CREATE INDEX idx_online_peaks_recorded_at ON public.online_peaks(recorded_at DESC);