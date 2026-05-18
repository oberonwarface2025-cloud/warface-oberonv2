import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

interface ActivatePinRequest {
  playerNick: string
  pinCodes: Array<{ pinCode: string; currencyType: string }>
}

async function getActivationConfig(supabase: any) {
  const { data } = await supabase
    .from('site_settings')
    .select('key, value')
    .in('key', [
      'game_server_url',
      'game_server_token',
      'game_server_activation_enabled',
      'telegram_activate_bot_token',
      'telegram_activate_chat_id',
    ])

  let gameServerUrl = ''
  let gameServerToken = ''
  let gameServerEnabled = false
  let botToken = ''
  let chatId = ''

  data?.forEach((item: { key: string; value: string }) => {
    if (item.key === 'game_server_url' && item.value) gameServerUrl = item.value
    if (item.key === 'game_server_token' && item.value) gameServerToken = item.value
    if (item.key === 'game_server_activation_enabled' && item.value === 'true') gameServerEnabled = true
    if (item.key === 'telegram_activate_bot_token' && item.value) botToken = item.value
    if (item.key === 'telegram_activate_chat_id' && item.value) chatId = item.value
  })

  // Fallback to env vars
  if (!botToken) botToken = Deno.env.get('TELEGRAM_ACTIVATE_BOT_TOKEN') || ''
  if (!chatId) chatId = Deno.env.get('TELEGRAM_ACTIVATE_CHAT_ID') || ''

  return { gameServerUrl, gameServerToken, gameServerEnabled, botToken, chatId }
}

async function sendViaGameServerHTTP(
  serverUrl: string, 
  serverToken: string, 
  playerNick: string, 
  pinCode: string
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log(`Sending HTTP activation to ${serverUrl} for player ${playerNick}`)
    
    const response = await fetch(serverUrl, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${serverToken}`,
      },
      body: JSON.stringify({
        command: `/activatepin ${playerNick} ${pinCode}`,
        nick: playerNick,
        pin: pinCode,
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      return { success: false, error: `HTTP ${response.status}: ${errorText}` }
    }

    const result = await response.json().catch(() => ({ success: true }))
    return { success: true }
  } catch (err) {
    console.error('Game server HTTP error:', err)
    return { success: false, error: String(err) }
  }
}

async function sendViaBotAPI(
  botToken: string, 
  chatId: string, 
  command: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const telegramResponse = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: command,
        }),
      }
    )

    const telegramResult = await telegramResponse.json()

    if (!telegramResponse.ok) {
      return { success: false, error: telegramResult.description }
    }

    return { success: true }
  } catch (err) {
    return { success: false, error: String(err) }
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    })

    // Authenticate the caller
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { autoRefreshToken: false, persistSession: false },
    })

    const token = authHeader.replace('Bearer ', '')
    const { data: claimsData, error: claimsError } = await supabaseAuth.auth.getClaims(token)

    if (claimsError || !claimsData?.claims?.sub) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const userId = claimsData.claims.sub
    console.log(`Authenticated user: ${userId}`)

    const config = await getActivationConfig(supabaseAdmin)

    // Check if at least one method is configured
    // TEMPORARIAMENTE DESABILITADO: ativação automática no servidor do jogo.
    // Não enviamos nenhum comando ao servidor nem notificação enquanto estiver em testes.
    const ACTIVATION_DISABLED = true
    if (ACTIVATION_DISABLED) {
      const body: ActivatePinRequest = await req.json().catch(() => ({ playerNick: '', pinCodes: [] }))
      const results = (body.pinCodes || []).map(p => ({ pinCode: p.pinCode, success: true }))
      console.log('activate-pin: ativação desabilitada temporariamente, nenhum comando enviado.')
      return new Response(JSON.stringify({
        success: true,
        results,
        message: 'PIN(s) marcados como ativados (envio automático desabilitado temporariamente).',
      }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    const hasGameServer = config.gameServerEnabled && config.gameServerUrl
    const hasBotAPI = config.botToken && config.chatId

    if (!hasGameServer && !hasBotAPI) {
      console.error('No activation method configured (neither Game Server HTTP nor Bot API)')
      return new Response(JSON.stringify({ error: 'Activate method not configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const body: ActivatePinRequest = await req.json()
    const { playerNick, pinCodes } = body

    if (!playerNick || !pinCodes || pinCodes.length === 0) {
      return new Response(JSON.stringify({ error: 'Missing playerNick or pinCodes' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Verify user owns the PINs being activated (or is admin)
    const { data: isAdmin } = await supabaseAdmin.rpc('has_role', { _user_id: userId, _role: 'admin' })
    
    if (!isAdmin) {
      // Verify PIN ownership - user must own all PINs
      const pinCodeValues = pinCodes.map(p => p.pinCode)
      const { data: ownedPins, error: pinError } = await supabaseAdmin
        .from('cash_pins')
        .select('pin_code')
        .in('pin_code', pinCodeValues)
        .eq('purchased_by', userId)

      if (pinError || !ownedPins || ownedPins.length !== pinCodeValues.length) {
        // Also check registration bonus pins
        const { data: bonusPins } = await supabaseAdmin
          .from('registration_bonus_pins')
          .select('pin_code')
          .in('pin_code', pinCodeValues)
          .eq('assigned_to', userId)

        const allOwnedCodes = new Set([
          ...(ownedPins || []).map(p => p.pin_code),
          ...(bonusPins || []).map(p => p.pin_code),
        ])

        const unownedPins = pinCodeValues.filter(code => !allOwnedCodes.has(code))
        if (unownedPins.length > 0) {
          console.error(`User ${userId} does not own PINs: ${unownedPins.join(', ')}`)
          return new Response(JSON.stringify({ error: 'You do not own one or more of the specified PINs' }), {
            status: 403,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          })
        }
      }
    }

    console.log(`Activating ${pinCodes.length} PIN(s) for player: ${playerNick}`)
    console.log(`Using method: ${hasGameServer ? 'Game Server HTTP API' : 'Telegram Bot API'}`)

    const results: Array<{ pinCode: string; success: boolean; error?: string }> = []

    for (const pin of pinCodes) {
      let result: { success: boolean; error?: string }

      if (hasGameServer) {
        // Use direct HTTP call to game server
        result = await sendViaGameServerHTTP(config.gameServerUrl, config.gameServerToken, playerNick, pin.pinCode)
        
        // Fallback to Bot API if HTTP fails and Bot API is configured
        if (!result.success && hasBotAPI) {
          console.log(`HTTP failed for PIN ${pin.pinCode}, falling back to Bot API. Error: ${result.error}`)
          const command = `/activatepin ${playerNick} ${pin.pinCode}`
          result = await sendViaBotAPI(config.botToken, config.chatId, command)
        }
      } else {
        // Use Bot API (legacy method)
        const command = `/activatepin ${playerNick} ${pin.pinCode}`
        result = await sendViaBotAPI(config.botToken, config.chatId, command)
      }

      if (!result.success) {
        console.error(`Failed to activate PIN ${pin.pinCode}:`, result.error)
        results.push({ pinCode: pin.pinCode, success: false, error: result.error })
      } else {
        console.log(`PIN ${pin.pinCode} activated successfully`)
        results.push({ pinCode: pin.pinCode, success: true })
      }
    }

    const allSuccess = results.every(r => r.success)

    return new Response(JSON.stringify({ 
      success: allSuccess, 
      results,
      message: allSuccess 
        ? `${results.length} PIN(s) ativado(s) com sucesso para ${playerNick}` 
        : 'Alguns PINs falharam na ativação'
    }), {
      status: allSuccess ? 200 : 207,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error: unknown) {
    console.error('Error in activate-pin:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
