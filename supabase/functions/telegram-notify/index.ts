import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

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

    const { planName, price, playerNick, paymentMethod, purchaseDate } = body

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

    // Format payment method for display
    const paymentMethodDisplay = paymentMethod === 'pix' ? '💸 PIX' : '💳 Cartão'

    // Create message with beautiful formatting
    const message = `
━━━━━━━━━━━━━━━━━━━━
💎 *VENDA APROVADA* 💎
━━━━━━━━━━━━━━━━━━━━

┌─────────────────────
│ 📦 *PRODUTO*
│ ${planName}
└─────────────────────

┌─────────────────────
│ 💰 *VALOR*
│ R$ ${price.toFixed(2)}
└─────────────────────

┌─────────────────────
│ 👤 *JOGADOR*
│ ${playerNick}
└─────────────────────

┌─────────────────────
│ ${paymentMethodDisplay}
└─────────────────────

┌─────────────────────
│ 📅 ${formattedDate}
│ ⏰ ${formattedTime}
└─────────────────────

✅ *Pagamento confirmado!*
━━━━━━━━━━━━━━━━━━━━
    `.trim()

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
