-- Enable realtime for site_settings to propagate theme changes
ALTER PUBLICATION supabase_realtime ADD TABLE public.site_settings;