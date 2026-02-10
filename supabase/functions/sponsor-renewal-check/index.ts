import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { auth: { autoRefreshToken: false, persistSession: false } }
    )

    const TELEGRAM_BOT_TOKEN = Deno.env.get('TELEGRAM_BOT_TOKEN')
    const TELEGRAM_CHAT_ID = Deno.env.get('TELEGRAM_CHAT_ID')

    const now = new Date()

    // Fetch all active subscriptions
    const { data: subscriptions, error: subError } = await supabaseAdmin
      .from('sponsor_subscriptions')
      .select(`*, shop_plans (name, price)`)
      .eq('status', 'active')

    if (subError) {
      console.error('Error fetching subscriptions:', subError)
      throw subError
    }

    // Fetch profiles separately since there's no FK relationship
    const userIds = [...new Set((subscriptions || []).map(s => s.user_id))]
    const { data: profiles } = userIds.length > 0
      ? await supabaseAdmin.from('profiles').select('id, nick, email, phone_number').in('id', userIds)
      : { data: [] }
    
    const profileMap = new Map((profiles || []).map(p => [p.id, p]))

    const results = {
      checked: 0,
      notified_7_days: 0,
      notified_3_days: 0,
      notified_1_day: 0,
      expired: 0
    }

    for (const sub of subscriptions || []) {
      results.checked++
      const expiresAt = new Date(sub.expires_at)
      const daysUntilExpiry = Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      
      const profile = profileMap.get(sub.user_id)
      const playerNick = profile?.nick || profile?.email || 'Patrocinador'
      const playerPhone = profile?.phone_number || null
      const planName = (sub.shop_plans as any)?.name || 'Patrocinador'
      const planPrice = (sub.shop_plans as any)?.price || 150

      // Check for expired subscriptions
      if (daysUntilExpiry <= 0) {
        // Expire the subscription
        await supabaseAdmin
          .from('sponsor_subscriptions')
          .update({ status: 'expired' })
          .eq('id', sub.id)

        // Log notification
        await supabaseAdmin
          .from('sponsor_notification_logs')
          .insert({
            subscription_id: sub.id,
            user_id: sub.user_id,
            notification_type: 'expired',
            telegram_sent: true
          })

        // Send Telegram notification to admin
        if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
          const message = `🚨 *PATROCINADOR EXPIRADO*\n\n` +
            `👤 Player: ${playerNick}\n` +
            `📦 Plano: ${planName}\n` +
            `💰 Valor: R$ ${planPrice.toFixed(2)}\n` +
            `📅 Expirou em: ${expiresAt.toLocaleDateString('pt-BR')}\n\n` +
            `❌ Patrocínio desativado automaticamente.`

          await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: TELEGRAM_CHAT_ID,
              text: message,
              parse_mode: 'Markdown'
            })
          })
        }

        // Send WhatsApp notification to player (if phone exists)
        if (playerPhone) {
          // Here you would integrate with a WhatsApp API
          console.log(`Would send WhatsApp to ${playerPhone}: Seu patrocínio expirou!`)
        }

        results.expired++
        continue
      }

      // Check for 7-day notification
      if (daysUntilExpiry <= 7 && daysUntilExpiry > 3 && !sub.notified_7_days) {
        await sendRenewalNotification(supabaseAdmin, sub, playerNick, playerPhone, planName, planPrice, daysUntilExpiry, '7_days', TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID)
        await supabaseAdmin
          .from('sponsor_subscriptions')
          .update({ notified_7_days: true })
          .eq('id', sub.id)
        results.notified_7_days++
      }

      // Check for 3-day notification
      if (daysUntilExpiry <= 3 && daysUntilExpiry > 1 && !sub.notified_3_days) {
        await sendRenewalNotification(supabaseAdmin, sub, playerNick, playerPhone, planName, planPrice, daysUntilExpiry, '3_days', TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID)
        await supabaseAdmin
          .from('sponsor_subscriptions')
          .update({ notified_3_days: true })
          .eq('id', sub.id)
        results.notified_3_days++
      }

      // Check for 1-day notification
      if (daysUntilExpiry <= 1 && !sub.notified_1_day) {
        await sendRenewalNotification(supabaseAdmin, sub, playerNick, playerPhone, planName, planPrice, daysUntilExpiry, '1_day', TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID)
        await supabaseAdmin
          .from('sponsor_subscriptions')
          .update({ notified_1_day: true })
          .eq('id', sub.id)
        results.notified_1_day++
      }
    }

    console.log('Sponsor renewal check completed:', results)

    return new Response(
      JSON.stringify({ success: true, results }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error: unknown) {
    console.error('Error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

async function sendRenewalNotification(
  supabase: any,
  subscription: any,
  playerNick: string,
  playerPhone: string | null,
  planName: string,
  planPrice: number,
  daysRemaining: number,
  notificationType: string,
  telegramToken?: string,
  telegramChatId?: string
) {
  const urgencyEmoji = daysRemaining <= 1 ? '🚨' : daysRemaining <= 3 ? '⚠️' : '📢'
  const urgencyText = daysRemaining <= 1 ? 'URGENTE' : daysRemaining <= 3 ? 'ATENÇÃO' : 'LEMBRETE'

  // Send Telegram to admin
  if (telegramToken && telegramChatId) {
    const adminMessage = `${urgencyEmoji} *${urgencyText} - RENOVAÇÃO PATROCINADOR*\n\n` +
      `👤 Player: ${playerNick}\n` +
      `📦 Plano: ${planName}\n` +
      `💰 Valor: R$ ${planPrice.toFixed(2)}\n` +
      `⏰ Expira em: ${daysRemaining} dia(s)\n\n` +
      `📱 Telefone: ${playerPhone || 'Não cadastrado'}`

    await fetch(`https://api.telegram.org/bot${telegramToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: telegramChatId,
        text: adminMessage,
        parse_mode: 'Markdown'
      })
    })
  }

  // Send WhatsApp to player (placeholder - integrate with your WhatsApp API)
  if (playerPhone) {
    const playerMessage = `${urgencyEmoji} Olá ${playerNick}! Seu patrocínio expira em ${daysRemaining} dia(s). ` +
      `Renove agora para não perder seus benefícios VIP! Acesse: /vip`
    
    console.log(`WhatsApp notification to ${playerPhone}: ${playerMessage}`)
    // TODO: Integrate with WhatsApp Business API or similar service
  }

  // Log notification
  await supabase
    .from('sponsor_notification_logs')
    .insert({
      subscription_id: subscription.id,
      user_id: subscription.user_id,
      notification_type: notificationType,
      telegram_sent: !!(telegramToken && telegramChatId),
      whatsapp_sent: !!playerPhone
    })
}
