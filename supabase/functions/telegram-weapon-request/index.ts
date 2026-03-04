const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface WeaponInfo {
  name: string
  description?: string | null
  category?: string
  order_index?: number | null
  isTemporary?: boolean
}

interface WeaponRequestData {
  // Support single weapon (legacy) or multiple weapons
  weaponName?: string
  weaponDescription?: string
  weapons?: WeaponInfo[]
  playerNick: string
  planName: string
  planPrice?: number
  cashAmount?: number
  crownAmount?: number
  gpAmount?: number
  requestDate?: string
  isTest?: boolean
  isRenewal?: boolean
  weaponRequestId?: string // ID to link with confirmation button
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const telegramBotToken = Deno.env.get('TELEGRAM_BOT_TOKEN')
    const weaponsChatId = Deno.env.get('TELEGRAM_WEAPONS_CHAT_ID')?.trim()

    if (!telegramBotToken || !weaponsChatId) {
      console.error('Telegram weapon chat not configured')
      return new Response(JSON.stringify({ error: 'Telegram weapon chat not configured' }), { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    const body: WeaponRequestData = await req.json()
    console.log('Sending weapon request notification:', JSON.stringify(body))

    const { weaponName, weaponDescription, weapons, playerNick, planName, planPrice, cashAmount, crownAmount, gpAmount, requestDate, isTest, isRenewal, weaponRequestId } = body

    // Format date for Brazil timezone
    const date = new Date(requestDate || new Date().toISOString())
    const formattedDate = date.toLocaleDateString('pt-BR', { 
      timeZone: 'America/Sao_Paulo',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
    const formattedTime = date.toLocaleTimeString('pt-BR', { 
      timeZone: 'America/Sao_Paulo',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })

    let message: string
    const testLabel = isTest ? ' _(TESTE)_' : ''
    const renewalLabel = isRenewal ? ' _(RENOVAÇÃO)_' : ''
    const hasWeapons = (weapons && weapons.length > 0) || weaponName

    // Check if multiple weapons were sent
    if (weapons && weapons.length > 0) {
      if (isRenewal) {
        // RENEWAL: Show only weapons with catalog number, no currency info
        const weaponLines = weapons.map((w) => {
          const positionLabel = w.order_index != null ? `(*${w.order_index}*) - ` : ''
          const tempLabel = w.isTemporary ? ' ⏳' : ''
          return `• ${positionLabel}${w.name}${tempLabel}`
        }).join('\n')

        message = `
🔄 *PEDIDO DE ARMAS - RENOVAÇÃO*${testLabel}

*Jogador:* ${playerNick}
*Pacote:* ${planName}

🔫 *Armas (${weapons.length}):*
${weaponLines}

📅 ${formattedDate} às ${formattedTime}
        `.trim()
      } else {
        // Separate permanent and temporary weapons
        const permanentWeapons = weapons.filter(w => !w.isTemporary)
        const temporaryWeapons = weapons.filter(w => w.isTemporary)

        let weaponLines = ''

        if (permanentWeapons.length > 0) {
          const permLines = permanentWeapons.map((w) => {
            const positionLabel = w.order_index != null ? `(*${w.order_index}*) - ` : ''
            return `• ${positionLabel}${w.name}${w.category ? ` _(${w.category})_` : ''}`
          }).join('\n')
          weaponLines += `\n🔫 *Armas Permanentes (${permanentWeapons.length}):*\n${permLines}`
        }

        if (temporaryWeapons.length > 0) {
          const tempLines = temporaryWeapons.map((w) => {
            const positionLabel = w.order_index != null ? `(*${w.order_index}*) - ` : ''
            return `• ${positionLabel}${w.name}${w.category ? ` _(${w.category})_` : ''}`
          }).join('\n')
          weaponLines += `\n\n⏳ *Armas Temporárias (${temporaryWeapons.length}):*\n${tempLines}`
        }

        // Build currency info
        let currencyInfo = ''
        if (cashAmount && cashAmount > 0) {
          currencyInfo += `\n💰 *Cash:* ${cashAmount.toLocaleString('pt-BR')}`
        }
        if (crownAmount && crownAmount > 0) {
          currencyInfo += `\n👑 *Crowns:* ${crownAmount.toLocaleString('pt-BR')}`
        }
        if (gpAmount && gpAmount > 0) {
          currencyInfo += `\n🎖 *GP:* ${gpAmount.toLocaleString('pt-BR')}`
        }

        message = `
🔫 *PEDIDO DE ARMAS*${testLabel}

*Jogador:* ${playerNick}
*Pacote:* ${planName}${planPrice ? `\n*Valor:* R$ ${planPrice.toFixed(2)}` : ''}${currencyInfo}
${weaponLines}

📅 ${formattedDate} às ${formattedTime}
        `.trim()
      }
    } else if (weaponName) {
      // Legacy single weapon format
      message = `
🔫 *PEDIDO DE ARMA*${testLabel}

*Jogador:* ${playerNick}
*Pacote:* ${planName}
*Arma:* ${weaponName}${weaponDescription ? `\n*Obs:* ${weaponDescription}` : ''}

📅 ${formattedDate} às ${formattedTime}
      `.trim()
    } else {
      // No weapons - shouldn't happen but handle gracefully
      message = `
📦 *PEDIDO*${testLabel}

*Jogador:* ${playerNick}
*Pacote:* ${planName}

📅 ${formattedDate} às ${formattedTime}
      `.trim()
    }

    // Prepare inline keyboard (only if there are weapons and a weaponRequestId)
    let replyMarkup = undefined
    if (hasWeapons && weaponRequestId) {
      replyMarkup = {
        inline_keyboard: [
          [
            {
              text: '✅ Confirmar Entrega',
              callback_data: `confirm_delivery:${weaponRequestId}`
            }
          ]
        ]
      }
    }

    // Send message to Telegram
    const telegramPayload: Record<string, unknown> = {
      chat_id: weaponsChatId,
      text: message,
      parse_mode: 'Markdown',
    }

    if (replyMarkup) {
      telegramPayload.reply_markup = replyMarkup
    }

    const telegramResponse = await fetch(
      `https://api.telegram.org/bot${telegramBotToken}/sendMessage`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(telegramPayload),
      }
    )

    const telegramResult = await telegramResponse.json()
    
    if (!telegramResponse.ok) {
      console.error('Telegram API error:', telegramResult)
      return new Response(JSON.stringify({ error: 'Failed to send Telegram message', details: telegramResult }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    console.log('Weapon request notification sent successfully with inline button:', !!replyMarkup, 'chat_id:', weaponsChatId)

    return new Response(JSON.stringify({ success: true, hasButton: !!replyMarkup, chatId: weaponsChatId }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error: unknown) {
    console.error('Error sending weapon request notification:', error)
    return new Response(JSON.stringify({ error: String(error) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
