import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

function buildActivationHeaders(serverToken: string): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  const token = serverToken.trim()
  if (token) headers.Authorization = `Bearer ${token}`
  return headers
}

function buildActivationBody(command: string, playerNick: string, pinCode: string, serverToken: string) {
  const token = serverToken.trim()
  return JSON.stringify({
    command,
    text: command,
    message: command,
    nick: playerNick,
    playerNick,
    pin: pinCode,
    pinCode,
    ...(token ? { token } : {}),
  })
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

    // Verify admin
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Não autorizado' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token)
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Não autorizado' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    const { data: isAdmin } = await supabaseAdmin.rpc('has_role', { _user_id: user.id, _role: 'admin' })
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: 'Acesso negado' }), { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    const body = await req.json()
    const { playerNick, subscriptionId } = body

    if (!playerNick || !subscriptionId) {
      return new Response(JSON.stringify({ error: 'playerNick e subscriptionId obrigatórios' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    // Get subscription
    const { data: subscription, error: subError } = await supabaseAdmin
      .from('sponsor_subscriptions')
      .select('*, shop_plans(*)')
      .eq('id', subscriptionId)
      .single()

    if (subError || !subscription) {
      return new Response(JSON.stringify({ error: 'Assinatura não encontrada' }), { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    // Get renewal plan
    const { data: renewalPlan } = await supabaseAdmin
      .from('shop_plans')
      .select('*')
      .eq('plan_type', 'sponsor_renewal')
      .maybeSingle()

    const planToUse = renewalPlan || subscription.shop_plans
    const planId = renewalPlan?.id || subscription.shop_plan_id

    // Get user profile
    const { data: userProfile } = await supabaseAdmin
      .from('profiles')
      .select('nick, email')
      .eq('id', user.id)
      .maybeSingle()

    const playerEmail = userProfile?.email || user.email || ''

    // 1. Create test purchase
    const { data: purchase, error: purchaseError } = await supabaseAdmin
      .from('purchases')
      .insert({
        user_id: user.id,
        shop_plan_id: planId,
        payment_status: 'approved',
        is_test: true,
        payment_id: `GM_RENEWAL_TEST_${Date.now()}`,
        price_paid: 0,
      })
      .select()
      .single()

    if (purchaseError) {
      console.error('Error creating purchase:', purchaseError)
      return new Response(JSON.stringify({ error: 'Erro ao criar compra' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    console.log(`GM Test Renewal Purchase created: ${purchase.id}`)

    // 2. Assign PINs from the renewal plan
    const assignedPins: string[] = []
    const assignedPinsDetails: Array<{ pinCode: string; currencyType: string }> = []

    const currenciesToAssign: string[] = []
    if (planToUse.cash_amount > 0) currenciesToAssign.push('CASH')
    if (planToUse.crown_amount > 0) currenciesToAssign.push('CROWN')
    if (planToUse.gp_amount > 0) currenciesToAssign.push('GP')

    for (const currencyType of currenciesToAssign) {
      const { data: availablePins, error: pinError } = await supabaseAdmin
        .from('cash_pins')
        .select('*')
        .eq('shop_plan_id', planId)
        .eq('currency_type', currencyType)
        .eq('is_used', false)
        .limit(1)

      if (pinError || !availablePins || availablePins.length === 0) {
        console.error(`No ${currencyType} PINs available for renewal plan ${planId}`)
        continue
      }

      const selectedPin = availablePins[0]

      await supabaseAdmin
        .from('cash_pins')
        .update({
          is_used: true,
          purchased_by: user.id,
          purchased_at: new Date().toISOString(),
        })
        .eq('id', selectedPin.id)

      await supabaseAdmin
        .from('purchase_pins')
        .insert({ purchase_id: purchase.id, cash_pin_id: selectedPin.id })

      assignedPins.push(selectedPin.id)
      assignedPinsDetails.push({ pinCode: selectedPin.pin_code, currencyType })
      console.log(`Assigned ${currencyType} PIN: ${selectedPin.id}`)
    }

    if (assignedPins.length > 0) {
      await supabaseAdmin
        .from('purchases')
        .update({ cash_pin_id: assignedPins[0] })
        .eq('id', purchase.id)
    }

    // 3. Update subscription (renew + reset weapons)
    const nowIso = new Date().toISOString()
    const newExpires = new Date()
    const baseDate = new Date(subscription.expires_at) > new Date() ? new Date(subscription.expires_at) : new Date()
    baseDate.setMonth(baseDate.getMonth() + 1)

    // Find main sponsor plan id
    let mainSponsorPlanId = subscription.shop_plan_id
    if (renewalPlan) {
      const { data: mainPlan } = await supabaseAdmin
        .from('shop_plans')
        .select('id')
        .eq('plan_type', 'sponsor')
        .maybeSingle()
      if (mainPlan) mainSponsorPlanId = mainPlan.id
    }

    await supabaseAdmin
      .from('sponsor_subscriptions')
      .update({
        status: 'active',
        renewed_at: nowIso,
        expires_at: baseDate.toISOString(),
        purchase_id: purchase.id,
        updated_at: nowIso,
        weapons_claimed: false,
        weapons_selected: [],
      })
      .eq('id', subscriptionId)

    console.log('Subscription renewed (test)')

    // 4. Send Telegram notification to sales group
    const telegramBotToken = Deno.env.get('TELEGRAM_BOT_TOKEN')
    const telegramChatId = Deno.env.get('TELEGRAM_CHAT_ID')

    if (telegramBotToken && telegramChatId) {
      const date = new Date()
      const formattedDate = date.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric' })
      const formattedTime = date.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', second: '2-digit' })

      const currenciesInfo: string[] = []
      if (planToUse.cash_amount > 0) currenciesInfo.push(`💵 Cash: ${planToUse.cash_amount}`)
      if (planToUse.crown_amount > 0) currenciesInfo.push(`👑 Crown: ${planToUse.crown_amount}`)
      if (planToUse.gp_amount > 0) currenciesInfo.push(`🪙 GP: ${planToUse.gp_amount}`)

      let pinsSection = ''
      if (assignedPinsDetails.length > 0) {
        const pinsList = assignedPinsDetails.map((p) => `  • ${p.currencyType}: \`${p.pinCode}\``).join('\n')
        pinsSection = `\n🔑 *PINs Atribuídos:*\n${pinsList}\n`
      }

      const message = `
🔄 *RENOVAÇÃO DE TESTE (GM)* 🧪

📦 *Produto:* ${planToUse.name} (Renovação)
💰 *Valor:* R$ 0,00 (teste)

🎁 *Conteúdo do Pacote:*
${currenciesInfo.length > 0 ? currenciesInfo.join('\n') : 'Sem moedas'}
${pinsSection}
👤 *Nick:* ${playerNick}
📧 *Email:* ${playerEmail}
🧪 Teste Admin - Renovação

📅 *Data:* ${formattedDate}
⏰ *Hora:* ${formattedTime}
      `.trim()

      try {
        await fetch(`https://api.telegram.org/bot${telegramBotToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: telegramChatId,
            text: message,
            parse_mode: 'Markdown',
          }),
        })
        console.log('Telegram sales notification sent')
      } catch (tgErr) {
        console.error('Telegram error:', tgErr)
      }
    }

    // 5. Auto-activate PINs
    if (assignedPinsDetails.length > 0) {
      console.log('Auto-activating PINs for test renewal. Nick:', playerNick)
      try {
        const { data: activateSettings } = await supabaseAdmin
          .from('site_settings')
          .select('key, value')
          .in('key', ['game_server_url', 'game_server_token', 'game_server_activation_enabled', 'telegram_activate_bot_token', 'telegram_activate_chat_id'])

        let gameServerUrl = ''
        let gameServerToken = ''
        let gameServerEnabled = false
        let activateBotToken = ''
        let activateChatId = ''

        activateSettings?.forEach((item: { key: string; value: string }) => {
          if (item.key === 'game_server_url') gameServerUrl = item.value
          if (item.key === 'game_server_token') gameServerToken = item.value
          if (item.key === 'game_server_activation_enabled' && item.value === 'true') gameServerEnabled = true
          if (item.key === 'telegram_activate_bot_token') activateBotToken = item.value
          if (item.key === 'telegram_activate_chat_id') activateChatId = item.value
        })

        if (!activateBotToken) activateBotToken = Deno.env.get('TELEGRAM_ACTIVATE_BOT_TOKEN') || ''
        if (!activateChatId) activateChatId = Deno.env.get('TELEGRAM_ACTIVATE_CHAT_ID') || ''
        if (!gameServerToken) gameServerToken = Deno.env.get('GAME_SERVER_TOKEN') || ''

        for (const pin of assignedPinsDetails) {
          const command = `/activatepin ${playerNick} ${pin.pinCode}`
          let activated = false

          if (gameServerEnabled && gameServerUrl) {
            try {
              const resp = await fetch(gameServerUrl, {
                method: 'POST',
                headers: buildActivationHeaders(gameServerToken),
                body: buildActivationBody(command, playerNick, pin.pinCode, gameServerToken),
              })
              if (resp.ok) {
                activated = true
                console.log(`PIN ${pin.pinCode} activated via game server`)
              }
            } catch (e) {
              console.error('Game server activation error:', e)
            }
          }

          if (!activated && activateBotToken && activateChatId) {
            try {
              await fetch(`https://api.telegram.org/bot${activateBotToken}/sendMessage`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ chat_id: activateChatId, text: command }),
              })
              console.log(`PIN ${pin.pinCode} sent via Telegram bot`)
            } catch (e) {
              console.error('Telegram activate error:', e)
            }
          }
        }
      } catch (activateErr) {
        console.error('Error activating PINs:', activateErr)
      }
    }

    return new Response(JSON.stringify({
      success: true,
      purchaseId: purchase.id,
      pinsAssigned: assignedPinsDetails.length,
      message: `Renovação de teste realizada! ${assignedPinsDetails.length} PIN(s) atribuído(s) e ativado(s) para ${playerNick}.`
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Error in gm-test-renewal:', error)
    return new Response(JSON.stringify({ error: 'Erro interno' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
