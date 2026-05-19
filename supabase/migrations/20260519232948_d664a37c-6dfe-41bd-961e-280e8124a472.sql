UPDATE public.site_settings SET value = '' WHERE key IN ('game_server_url', 'game_server_token');
UPDATE public.site_settings SET value = 'false' WHERE key = 'game_server_activation_enabled';