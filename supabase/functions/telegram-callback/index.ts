import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface TelegramCallbackQuery {
  id: string
  from: {
    id: number
    first_name: string
    username?: string
  }
  message?: {
    message_id: number
    chat: {
      id: number
    }
    text?: string
    date: number
  }
  data?: string
}

interface TelegramUpdate {
  update_id: number
  callback_query?: TelegramCallbackQuery
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const telegramBotToken = Deno.env.get('TELEGRAM_BOT_TOKEN')
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

    if (!telegramBotToken) {
      console.error('Telegram bot token not configured')
      return new Response(JSON.stringify({ error: 'Telegram not configured' }), { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    if (!supabaseUrl || !supabaseServiceRoleKey) {
      console.error('Supabase credentials not configured')
      return new Response(JSON.stringify({ error: 'Supabase not configured' }), { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey)

    const update: TelegramUpdate = await req.json()
    console.log('Received Telegram update:', JSON.stringify(update))

    // Handle callback query (button press)
    if (update.callback_query) {
      const callbackQuery = update.callback_query
      const callbackData = callbackQuery.data

      // Check if this is a delivery confirmation callback
      if (callbackData?.startsWith('confirm_delivery:')) {
        const weaponRequestId = callbackData.replace('confirm_delivery:', '')
        console.log('Processing delivery confirmation for weapon request:', weaponRequestId)

        // Update weapon request status in database
        const { data: weaponRequest, error: updateError } = await supabase
          .from('weapon_requests')
          .update({ 
            status: 'completed',
            completed_at: new Date().toISOString()
          })
          .eq('id', weaponRequestId)
          .select()
          .single()

        if (updateError) {
          console.error('Error updating weapon request:', updateError)
          
          // Answer the callback to remove loading state
          await fetch(`https://api.telegram.org/bot${telegramBotToken}/answerCallbackQuery`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              callback_query_id: callbackQuery.id,
              text: '❌ Erro ao confirmar entrega. Tente novamente.',
              show_alert: true
            })
          })

          return new Response(JSON.stringify({ ok: true }), {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          })
        }

        console.log('Weapon request updated:', weaponRequest)

        // Format completion date
        const completedAt = new Date()
        const formattedDate = completedAt.toLocaleDateString('pt-BR', { 
          timeZone: 'America/Sao_Paulo',
          day: '2-digit',
          month: '2-digit',
          year: 'numeric'
        })
        const formattedTime = completedAt.toLocaleTimeString('pt-BR', { 
          timeZone: 'America/Sao_Paulo',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        })

        // Get the original message and add "ENTREGUE" mark
        if (callbackQuery.message) {
          const originalText = callbackQuery.message.text || ''
          
          // Replace header to show delivered status
          let updatedText = originalText.replace(
            '🔫 PEDIDO DE ARMAS',
            '🔫 PEDIDO DE ARMAS ✅ ENTREGUE'
          ).replace(
            '🔫 PEDIDO DE ARMA',
            '🔫 PEDIDO DE ARMA ✅ ENTREGUE'
          )

          // Add delivery confirmation footer
          updatedText += `\n\n✅ *Entregue em ${formattedDate} às ${formattedTime}*`
          updatedText += `\n👤 Por: ${callbackQuery.from.first_name}${callbackQuery.from.username ? ` (@${callbackQuery.from.username})` : ''}`

          // Edit the message to remove the button and show delivered status
          await fetch(`https://api.telegram.org/bot${telegramBotToken}/editMessageText`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: callbackQuery.message.chat.id,
              message_id: callbackQuery.message.message_id,
              text: updatedText,
              parse_mode: 'Markdown'
            })
          })

          // Answer the callback query
          await fetch(`https://api.telegram.org/bot${telegramBotToken}/answerCallbackQuery`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              callback_query_id: callbackQuery.id,
              text: '✅ Entrega confirmada com sucesso!',
              show_alert: false
            })
          })
        }
      }

      // Handle restock confirmation callback
      if (callbackData?.startsWith('confirm_restock:')) {
        const alertId = callbackData.replace('confirm_restock:', '')
        console.log('Processing restock confirmation for alert:', alertId)

        const { data: alertData, error: alertError } = await supabase
          .from('stock_alerts')
          .update({ 
            status: 'confirmed',
            confirmed_at: new Date().toISOString(),
            confirmed_by: `${callbackQuery.from.first_name}${callbackQuery.from.username ? ` (@${callbackQuery.from.username})` : ''}`
          })
          .eq('id', alertId)
          .eq('status', 'pending')
          .select()
          .single()

        if (alertError) {
          console.error('Error confirming restock:', alertError)
          
          await fetch(`https://api.telegram.org/bot${telegramBotToken}/answerCallbackQuery`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              callback_query_id: callbackQuery.id,
              text: '⚠️ Este alerta já foi confirmado anteriormente.',
              show_alert: true
            })
          })

          return new Response(JSON.stringify({ ok: true }), {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          })
        }

        const confirmedAt = new Date()
        const formattedDate = confirmedAt.toLocaleDateString('pt-BR', { 
          timeZone: 'America/Sao_Paulo',
          day: '2-digit', month: '2-digit', year: 'numeric'
        })
        const formattedTime = confirmedAt.toLocaleTimeString('pt-BR', { 
          timeZone: 'America/Sao_Paulo',
          hour: '2-digit', minute: '2-digit', second: '2-digit'
        })

        if (callbackQuery.message) {
          const originalText = callbackQuery.message.text || ''
          
          let updatedText = originalText.replace(
            '🚨 *ALERTA DE ESTOQUE BAIXO!* 🚨',
            '🚨 *ALERTA DE ESTOQUE BAIXO!* ✅ REABASTECIDO'
          )

          updatedText += `\n\n✅ *Reabastecido em ${formattedDate} às ${formattedTime}*`
          updatedText += `\n👤 Por: ${callbackQuery.from.first_name}${callbackQuery.from.username ? ` (@${callbackQuery.from.username})` : ''}`

          await fetch(`https://api.telegram.org/bot${telegramBotToken}/editMessageText`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: callbackQuery.message.chat.id,
              message_id: callbackQuery.message.message_id,
              text: updatedText,
              parse_mode: 'Markdown'
            })
          })

          await fetch(`https://api.telegram.org/bot${telegramBotToken}/answerCallbackQuery`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              callback_query_id: callbackQuery.id,
              text: '✅ Reabastecimento confirmado com sucesso!',
              show_alert: false
            })
          })
        }
      }
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (error: unknown) {
    console.error('Error processing Telegram callback:', error)
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
