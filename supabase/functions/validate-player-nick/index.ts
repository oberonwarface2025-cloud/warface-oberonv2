import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { nick } = await req.json();

    if (!nick || nick.trim().length < 3) {
      return new Response(
        JSON.stringify({ valid: false, message: "Nick deve ter no mínimo 3 caracteres" }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Fetch game server settings
    const { data: settings, error: settingsError } = await supabase
      .from('site_settings')
      .select('key, value')
      .in('key', ['game_server_url', 'game_server_token']);

    if (settingsError || !settings || settings.length === 0) {
      console.error('Failed to fetch server settings:', settingsError);
      // Fallback: allow purchase if we can't get settings
      return new Response(
        JSON.stringify({ valid: true, fallback: true, message: "Servidor não configurado, compra liberada" }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const serverUrl = settings.find(s => s.key === 'game_server_url')?.value;
    const serverToken = settings.find(s => s.key === 'game_server_token')?.value;

    if (!serverUrl) {
      console.error('game_server_url not configured');
      return new Response(
        JSON.stringify({ valid: true, fallback: true, message: "URL do servidor não configurada" }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Derive the validate endpoint from the activate pin URL
    // e.g. http://198.89.99.161:8080/api/activatepin -> http://198.89.99.161:8080/api/validateplayer
    const baseUrl = serverUrl.replace(/\/[^/]*$/, '');
    const validateUrl = `${baseUrl}/validateplayer`;

    console.log(`Validating nick "${nick.trim()}" at ${validateUrl}`);

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000); // 10s timeout

      const response = await fetch(validateUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: serverToken,
          nick: nick.trim(),
        }),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      const responseText = await response.text();
      console.log(`Server response status: ${response.status}, body: ${responseText}`);

      // Try to parse as JSON
      let responseData;
      try {
        responseData = JSON.parse(responseText);
      } catch {
        responseData = { raw: responseText };
      }

      // Check if the server indicates the player was NOT found
      // Common error patterns: "not found", "não encontrado", error status codes
      const isError = !response.ok || 
        responseText.toLowerCase().includes('not found') ||
        responseText.toLowerCase().includes('não encontrado') ||
        responseText.toLowerCase().includes('nao encontrado') ||
        responseText.toLowerCase().includes('player not found') ||
        responseText.toLowerCase().includes('jogador não encontrado') ||
        responseText.toLowerCase().includes('jogador nao encontrado') ||
        responseText.toLowerCase().includes('error') ||
        responseText.toLowerCase().includes('erro') ||
        responseText.toLowerCase().includes('invalid') ||
        responseText.toLowerCase().includes('inválido');

      if (isError) {
        return new Response(
          JSON.stringify({ 
            valid: false, 
            message: "Jogador não encontrado no servidor! Verifique se o nick está correto.",
            serverResponse: responseData
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Player found
      return new Response(
        JSON.stringify({ valid: true, message: "Jogador encontrado com sucesso!" }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );

    } catch (fetchError) {
      console.error('Error connecting to game server:', fetchError);
      // Fallback: allow purchase if server is unreachable
      return new Response(
        JSON.stringify({ 
          valid: true, 
          fallback: true, 
          message: "Servidor do jogo indisponível, compra liberada como fallback" 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

  } catch (error) {
    console.error('Error in validate-player-nick:', error);
    return new Response(
      JSON.stringify({ valid: true, fallback: true, message: "Erro interno, compra liberada" }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
