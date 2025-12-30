const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface WeaponInfo {
  name: string
  description?: string | null
  category?: string
}

interface WeaponRequestData {
  // Support single weapon (legacy) or multiple weapons
  weaponName?: string
  weaponDescription?: string
  weapons?: WeaponInfo[]
  playerNick: string
  planName: string
  requestDate: string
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

    const body: WeaponRequestData = await req.json()
    console.log('Sending weapon request notification:', JSON.stringify(body))

    const { weaponName, weaponDescription, weapons, playerNick, planName, requestDate } = body

    // Format date for Brazil timezone
    const date = new Date(requestDate)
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

    // Classes that should NOT send Telegram notifications
    const excludedCategories = ['Engenheiro', 'Médico', 'Medico']
    
    let message: string
    let filteredWeapons: WeaponInfo[] = []

    // Check if multiple weapons were sent
    if (weapons && weapons.length > 0) {
      // Filter out excluded categories
      filteredWeapons = weapons.filter(w => !excludedCategories.includes(w.category || ''))
      
      // If all weapons are from excluded categories, skip notification
      if (filteredWeapons.length === 0) {
        console.log('All weapons are from excluded categories (Engenheiro/Médico), skipping Telegram notification')
        return new Response(JSON.stringify({ success: true, skipped: true, reason: 'excluded_categories' }), {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }
      
      // Build weapon list with only non-excluded weapons
      const weaponLines = filteredWeapons.map((w, index) => {
        return `│ ${index + 1}. ${w.name}${w.category ? ` _(${w.category})_` : ''}`
      }).join('\n')

      message = `
━━━━━━━━━━━━━━━━━━━━
🔫 *ARMAS PERMANENTES* 🔫
━━━━━━━━━━━━━━━━━━━━

┌─────────────────────
│ 👤 *JOGADOR*
│ ${playerNick}
└─────────────────────

┌─────────────────────
│ 📦 *PACOTE*
│ ${planName}
└─────────────────────

┌─────────────────────
│ 🎯 *ARMAS (${filteredWeapons.length})*
${weaponLines}
└─────────────────────

┌─────────────────────
│ 📅 ${formattedDate}
│ ⏰ ${formattedTime}
└─────────────────────

⚠️ *Aguardando entrega!*
━━━━━━━━━━━━━━━━━━━━
      `.trim()
    } else {
      // Legacy single weapon format - check category from description or skip if it's excluded
      const descriptionLine = weaponDescription ? `\n│ 📝 ${weaponDescription}` : ''
      
      message = `
━━━━━━━━━━━━━━━━━━━━
🔫 *ARMA PERMANENTE* 🔫
━━━━━━━━━━━━━━━━━━━━

┌─────────────────────
│ 🎯 *ARMA*
│ ${weaponName}${descriptionLine}
└─────────────────────

┌─────────────────────
│ 👤 *JOGADOR*
│ ${playerNick}
└─────────────────────

┌─────────────────────
│ 📦 *PACOTE*
│ ${planName}
└─────────────────────

┌─────────────────────
│ 📅 ${formattedDate}
│ ⏰ ${formattedTime}
└─────────────────────

⚠️ *Aguardando entrega!*
━━━━━━━━━━━━━━━━━━━━
      `.trim()
    }

    // Send message to Telegram
    const telegramResponse = await fetch(
      `https://api.telegram.org/bot${telegramBotToken}/sendMessage`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: telegramChatId,
          text: message,
          parse_mode: 'Markdown',
        }),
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

    console.log('Weapon request notification sent successfully')

    return new Response(JSON.stringify({ success: true }), {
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