const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface ExpenseNotificationData {
  title: string
  amount: number
  dueDate: string
  category: string
  isRecurring: boolean
  recurrenceType?: string
  daysUntilDue?: number
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const telegramBotToken = Deno.env.get('TELEGRAM_BOT_TOKEN')
    // Chat ID do grupo de despesas (separado do grupo de vendas)
    const telegramChatId = '5048597181'

    if (!telegramBotToken) {
      console.error('Telegram bot token not configured')
      return new Response(JSON.stringify({ error: 'Telegram not configured' }), { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    const body: ExpenseNotificationData = await req.json()
    console.log('Sending expense notification:', JSON.stringify(body))

    const { 
      title, 
      amount, 
      dueDate, 
      category,
      isRecurring,
      recurrenceType,
      daysUntilDue
    } = body

    // Format date for Brazil timezone
    const date = new Date(dueDate)
    const formattedDate = date.toLocaleDateString('pt-BR', { 
      timeZone: 'America/Sao_Paulo',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })

    // Determine urgency emoji based on days until due
    let urgencyEmoji = '📋'
    let urgencyText = ''
    if (daysUntilDue !== undefined) {
      if (daysUntilDue <= 0) {
        urgencyEmoji = '🚨'
        urgencyText = daysUntilDue === 0 ? '*VENCE HOJE!*' : `*VENCIDO HÁ ${Math.abs(daysUntilDue)} DIA(S)!*`
      } else if (daysUntilDue <= 3) {
        urgencyEmoji = '⚠️'
        urgencyText = `*Vence em ${daysUntilDue} dia(s)*`
      } else if (daysUntilDue <= 7) {
        urgencyEmoji = '📅'
        urgencyText = `Vence em ${daysUntilDue} dias`
      }
    }

    // Format recurrence info
    let recurrenceInfo = ''
    if (isRecurring && recurrenceType) {
      const recurrenceMap: Record<string, string> = {
        'monthly': 'Mensal',
        'weekly': 'Semanal',
        'yearly': 'Anual',
        'quarterly': 'Trimestral'
      }
      recurrenceInfo = `\n🔄 *Recorrência:* ${recurrenceMap[recurrenceType] || recurrenceType}`
    }

    // Create clean message
    const message = `
${urgencyEmoji} *LEMBRETE DE DESPESA*

📝 *${title}*
💰 *Valor:* R$ ${amount.toFixed(2)}
📁 *Categoria:* ${category}
📅 *Vencimento:* ${formattedDate}
${urgencyText ? `\n${urgencyText}` : ''}${recurrenceInfo}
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

    console.log('Expense notification sent successfully')

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error: unknown) {
    console.error('Error sending expense notification:', error)
    return new Response(JSON.stringify({ error: String(error) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
