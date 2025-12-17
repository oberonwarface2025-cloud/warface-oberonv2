-- Create download_logs table to track downloads
CREATE TABLE public.download_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  download_id UUID REFERENCES public.downloads(id) ON DELETE CASCADE NOT NULL,
  user_email TEXT,
  user_nick TEXT,
  downloaded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.download_logs ENABLE ROW LEVEL SECURITY;

-- Admins can view all download logs
CREATE POLICY "Admins can view download logs"
ON public.download_logs
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Anyone can insert download logs (for tracking)
CREATE POLICY "Anyone can log downloads"
ON public.download_logs
FOR INSERT
WITH CHECK (true);

-- Create index for faster queries
CREATE INDEX idx_download_logs_downloaded_at ON public.download_logs(downloaded_at DESC);