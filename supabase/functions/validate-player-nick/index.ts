import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

async function getServerConfig() {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const supabase = createClient(supabaseUrl, supabaseKey)

  const { data } = await supabase
    .from('site_settings')
    .select('key, value')
    .in('key', [
      'game_server_url',
      'game_server_token',
      'game_server_activation_enabled',
    ])

  let gameServerUrl = ''
  let gameServerToken = ''
  let gameServerEnabled = false

  data?.forEach((item: { key: string; value: string }) => {
    if (item.key === 'game_server_url' && item.value) gameServerUrl = item.value
    if (item.key === 'game_server_token' && item.value) gameServerToken = item.value
    if (item.key === 'game_server_activation_enabled' && item.value === 'true') gameServerEnabled = true
  })

  return { gameServerUrl, gameServerToken, gameServerEnabled }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const { nick } = await req.json()

    if (!nick || nick.trim().length < 3) {
      return new Response(JSON.stringify({ valid: false, error: 'Nick inválido' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const config = await getServerConfig()

    if (!config.gameServerEnabled || !config.gameServerUrl) {
      // If game server is not configured, skip validation (allow purchase)
      return new Response(JSON.stringify({ valid: true, message: 'Validação do servidor não configurada' }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Build validation URL - replace activatepin with validateplayer in the base URL
    const baseUrl = config.gameServerUrl.replace(/\/activatepin\/?$/, '')
    const validateUrl = `${baseUrl}/validateplayer`

    console.log(`Validating player nick: ${nick.trim()} at ${validateUrl}`)

    const response = await fetch(validateUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.gameServerToken}`,
      },
      body: JSON.stringify({ nick: nick.trim() }),
    })

    const result = await response.json().catch(() => null)

    if (!response.ok) {
      const errorMsg = result?.message || result?.error || `Jogador "${nick.trim()}" não encontrado no servidor`
      console.log(`Player validation failed: ${errorMsg}`)
      return new Response(JSON.stringify({ valid: false, error: errorMsg }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    console.log(`Player "${nick.trim()}" validated successfully`)
    return new Response(JSON.stringify({ valid: true, message: 'Jogador encontrado' }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Error validating player nick:', error)
    // On error, allow purchase (don't block due to server issues)
    return new Response(JSON.stringify({ valid: true, message: 'Erro na validação, prosseguindo' }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
