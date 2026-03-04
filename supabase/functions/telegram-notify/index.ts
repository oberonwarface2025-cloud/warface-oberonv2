const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface NotificationData {
  planName: string
  price: number
  playerNick: string
  paymentMethod: string
  purchaseDate: string
  cashAmount?: number
  crownAmount?: number
  gpAmount?: number
  assignedPins?: Array<{ pinCode: string; currencyType: string }>
  hasWeapons?: boolean
  weaponCount?: number
  selectedWeapons?: Array<{ name: string; category: string }>
  isTest?: boolean
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const telegramBotToken = Deno.env.get('TELEGRAM_BOT_TOKEN')
    const telegramChatId = Deno.env.get('TELEGRAM_CHAT_ID')

    if (!telegramBotToken || !telegramChatId) {
      console.error('Telegram credentials not configured')
      return new Response(JSON.stringify({ error: 'Telegram not configured' }), { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    const body: NotificationData = await req.json()
    console.log('Sending Telegram notification:', JSON.stringify(body))

    const { 
      planName, 
      price, 
      playerNick, 
      paymentMethod, 
      purchaseDate,
      cashAmount,
      crownAmount,
      gpAmount,
      assignedPins,
      hasWeapons,
      weaponCount,
      selectedWeapons,
      isTest
    } = body

    // Format date for Brazil timezone
    const date = new Date(purchaseDate)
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

    // Build currencies info
    const currenciesInfo: string[] = []
    if (cashAmount && cashAmount > 0) {
      currenciesInfo.push(`💵 *Cash:* ${cashAmount.toLocaleString('pt-BR')}`)
    }
    if (crownAmount && crownAmount > 0) {
      currenciesInfo.push(`👑 *Crown:* ${crownAmount.toLocaleString('pt-BR')}`)
    }
    if (gpAmount && gpAmount > 0) {
      currenciesInfo.push(`🪙 *GP:* ${gpAmount.toLocaleString('pt-BR')}`)
    }

    // Build PINs section
    let pinsSection = ''
    if (assignedPins && assignedPins.length > 0) {
      const pinsList = assignedPins
        .map((p) => {
          // Escape underscores in pin codes for Markdown
          const safePin = p.pinCode.replace(/_/g, '\\_')
          return `  • ${p.currencyType}: \`${safePin}\``
        })
        .join('\n')
      pinsSection = `
🔑 *PINs Atribuídos:*
${pinsList}
`
    }

    // Build weapons section
    let weaponsSection = ''
    if (hasWeapons && selectedWeapons && selectedWeapons.length > 0) {
      const weaponsList = selectedWeapons
        .map((w, i) => `  ${i + 1}. ${w.name} (${w.category})`)
        .join('\n')
      weaponsSection = `
🔫 *Armas Permanentes (${selectedWeapons.length}/${weaponCount || selectedWeapons.length}):*
${weaponsList}
`
    } else if (hasWeapons && weaponCount && weaponCount > 0) {
      weaponsSection = `
🔫 *Armas Permanentes:* ${weaponCount} arma(s) - Aguardando seleção
`
    }

    // Format payment method for display
    let paymentMethodDisplay = ''
    if (paymentMethod === 'pix') {
      paymentMethodDisplay = '💸 PIX'
    } else if (paymentMethod === 'teste' || paymentMethod === 'test') {
      paymentMethodDisplay = '🧪 Teste Admin'
    } else {
      paymentMethodDisplay = '💳 Cartão'
    }

    const testLabel = isTest ? ' _(TESTE)_' : ''

    // Create clean and beautiful message
    const message = `
🎮 *NOVA VENDA*${testLabel}

📦 *Produto:* ${planName}
💰 *Valor:* R$ ${price.toFixed(2)}
${currenciesInfo.length > 0 ? '\n🎁 *Conteúdo:*\n' + currenciesInfo.join('\n') : ''}
${pinsSection}${weaponsSection}
👤 *Jogador:* ${playerNick}
${paymentMethodDisplay}

📅 ${formattedDate} às ${formattedTime}
    `.trim()

    // Send message to Telegram - try Markdown first, fallback to plain text
    let telegramResponse = await fetch(
      `https://api.telegram.org/bot${telegramBotToken}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: telegramChatId,
          text: message,
          parse_mode: 'Markdown',
        }),
      }
    )

    // If Markdown fails, retry without parse_mode
    if (!telegramResponse.ok) {
      const errResult = await telegramResponse.json()
      console.error('Markdown failed, retrying plain text:', errResult)
      
      // Strip markdown formatting for plain text fallback
      const plainMessage = message.replace(/\*/g, '').replace(/`/g, '')
      
      telegramResponse = await fetch(
        `https://api.telegram.org/bot${telegramBotToken}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: telegramChatId,
            text: plainMessage,
          }),
        }
      )
    }

    const telegramResult = await telegramResponse.json()
    
    if (!telegramResponse.ok) {
      console.error('Telegram API error:', telegramResult)
      return new Response(JSON.stringify({ error: 'Failed to send Telegram message', details: telegramResult }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    console.log('Telegram notification sent successfully')

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error: unknown) {
    console.error('Error sending Telegram notification:', error)
    return new Response(JSON.stringify({ error: String(error) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
