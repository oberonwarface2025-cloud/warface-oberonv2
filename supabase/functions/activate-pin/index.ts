import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface ActivatePinRequest {
  playerNick: string
  pinCodes: Array<{ pinCode: string; currencyType: string }>
}

async function getActivationConfig() {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const supabase = createClient(supabaseUrl, supabaseKey)

  const { data } = await supabase
    .from('site_settings')
    .select('key, value')
    .in('key', [
      'telegram_activate_bot_token',
      'telegram_activate_chat_id',
      'telegram_activate_bot_username',
      'telegram_mtproto_enabled',
    ])

  let botToken = ''
  let chatId = ''
  let botUsername = ''
  let mtprotoEnabled = false

  data?.forEach((item: { key: string; value: string }) => {
    if (item.key === 'telegram_activate_bot_token' && item.value) botToken = item.value
    if (item.key === 'telegram_activate_chat_id' && item.value) chatId = item.value
    if (item.key === 'telegram_activate_bot_username' && item.value) botUsername = item.value
    if (item.key === 'telegram_mtproto_enabled' && item.value === 'true') mtprotoEnabled = true
  })

  // Fallback to env vars
  if (!botToken) botToken = Deno.env.get('TELEGRAM_ACTIVATE_BOT_TOKEN') || ''
  if (!chatId) chatId = Deno.env.get('TELEGRAM_ACTIVATE_CHAT_ID') || ''

  return { botToken, chatId, botUsername, mtprotoEnabled }
}

async function sendViaMTProto(botUsername: string, command: string): Promise<{ success: boolean; error?: string }> {
  const apiId = Deno.env.get('TELEGRAM_API_ID')
  const apiHash = Deno.env.get('TELEGRAM_API_HASH')
  const sessionString = Deno.env.get('TELEGRAM_SESSION_STRING')

  if (!apiId || !apiHash || !sessionString) {
    return { success: false, error: 'MTProto credentials not configured (API_ID, API_HASH, or SESSION_STRING missing)' }
  }

  if (!botUsername) {
    return { success: false, error: 'Bot username not configured for MTProto' }
  }

  try {
    const telegram = await import('https://esm.sh/telegram@2.26.22?target=deno')
    const sessions = await import('https://esm.sh/telegram@2.26.22/sessions?target=deno')
    const { TelegramClient } = telegram
    const { StringSession } = sessions

    const client = new TelegramClient(
      new StringSession(sessionString),
      parseInt(apiId),
      apiHash,
      { connectionRetries: 3 }
    )

    await client.connect()

    // Send message to the activation bot as a real user
    const target = botUsername.startsWith('@') ? botUsername : `@${botUsername}`
    await client.sendMessage(target, { message: command })

    await client.disconnect()

    return { success: true }
  } catch (err) {
    console.error('MTProto error:', err)
    return { success: false, error: String(err) }
  }
}

async function sendViaBotAPI(botToken: string, chatId: string, command: string): Promise<{ success: boolean; error?: string }> {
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
    const config = await getActivationConfig()

    // Check if at least one method is configured
    const hasMTProto = config.mtprotoEnabled && config.botUsername && 
      Deno.env.get('TELEGRAM_API_ID') && Deno.env.get('TELEGRAM_API_HASH') && Deno.env.get('TELEGRAM_SESSION_STRING')
    const hasBotAPI = config.botToken && config.chatId

    if (!hasMTProto && !hasBotAPI) {
      console.error('No activation method configured (neither MTProto nor Bot API)')
      return new Response(JSON.stringify({ error: 'Activate bot not configured' }), {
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

    console.log(`Activating ${pinCodes.length} PIN(s) for player: ${playerNick}`)
    console.log(`Using method: ${hasMTProto ? 'MTProto (Client API)' : 'Bot API'}`)

    const results: Array<{ pinCode: string; success: boolean; error?: string }> = []

    for (const pin of pinCodes) {
      const command = `/activatepin ${playerNick} ${pin.pinCode}`
      console.log(`Sending command: ${command}`)

      let result: { success: boolean; error?: string }

      if (hasMTProto) {
        // Use MTProto (Client API) - sends as real user to the bot
        result = await sendViaMTProto(config.botUsername, command)
        
        // Fallback to Bot API if MTProto fails and Bot API is configured
        if (!result.success && hasBotAPI) {
          console.log(`MTProto failed for PIN ${pin.pinCode}, falling back to Bot API. Error: ${result.error}`)
          result = await sendViaBotAPI(config.botToken, config.chatId, command)
        }
      } else {
        // Use Bot API (legacy method)
        result = await sendViaBotAPI(config.botToken, config.chatId, command)
      }

      if (!result.success) {
        console.error(`Failed to send command for PIN ${pin.pinCode}:`, result.error)
        results.push({ pinCode: pin.pinCode, success: false, error: result.error })
      } else {
        console.log(`Command sent successfully for PIN ${pin.pinCode}`)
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
    return new Response(JSON.stringify({ error: String(error) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
