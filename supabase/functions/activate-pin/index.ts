const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface ActivatePinRequest {
  playerNick: string
  pinCodes: Array<{ pinCode: string; currencyType: string }>
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const botToken = Deno.env.get('TELEGRAM_ACTIVATE_BOT_TOKEN')
    const chatId = Deno.env.get('TELEGRAM_ACTIVATE_CHAT_ID')

    if (!botToken || !chatId) {
      console.error('Telegram activate bot credentials not configured')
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

    const results: Array<{ pinCode: string; success: boolean; error?: string }> = []

    for (const pin of pinCodes) {
      const command = `/activatepin ${playerNick} ${pin.pinCode}`
      console.log(`Sending command: ${command}`)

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
          console.error(`Failed to send command for PIN ${pin.pinCode}:`, telegramResult)
          results.push({ pinCode: pin.pinCode, success: false, error: telegramResult.description })
        } else {
          console.log(`Command sent successfully for PIN ${pin.pinCode}`)
          results.push({ pinCode: pin.pinCode, success: true })
        }
      } catch (err) {
        console.error(`Error sending command for PIN ${pin.pinCode}:`, err)
        results.push({ pinCode: pin.pinCode, success: false, error: String(err) })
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
