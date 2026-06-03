import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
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

// Function to log notification attempt
async function logNotification(
  supabaseAdmin: any,
  purchaseId: string,
  status: 'pending' | 'success' | 'failed',
  messagePreview: string,
  errorMessage?: string,
  telegramResponse?: unknown
) {
  try {
    await supabaseAdmin
      .from('telegram_notification_logs')
      .insert({
        purchase_id: purchaseId,
        notification_type: 'sale',
        status,
        message_preview: messagePreview.substring(0, 500),
        error_message: errorMessage || null,
        telegram_response: telegramResponse || null,
        sent_at: status !== 'pending' ? new Date().toISOString() : null
      })
    console.log(`Notification logged: ${status} for purchase ${purchaseId}`)
  } catch (error) {
    console.error('Error logging notification:', error)
  }
}

// Function to send Telegram notification
async function sendTelegramNotification(
  supabaseAdmin: any,
  purchaseId: string,
  data: {
  planName: string
  price: number
  playerNick: string
  playerEmail: string
  cashAmount: number
  crownAmount: number
  gpAmount: number
  paymentMethod: string
  purchaseDate: string
  hasWeapons: boolean
  weaponCount: number
  selectedWeapons: Array<{ name: string; category: string; order_index?: number | null; isTemporary?: boolean }> | null
  assignedPins: Array<{ pinCode: string; currencyType: string }> | null
  weaponRequestId?: string | null
  bonusGranted?: boolean
  bonusPinCode?: string | null
}) {
  const telegramBotToken = Deno.env.get('TELEGRAM_BOT_TOKEN')
  const telegramChatId = Deno.env.get('TELEGRAM_CHAT_ID')

  if (!telegramBotToken || !telegramChatId) {
    console.log('Telegram not configured, skipping notification')
    await logNotification(supabaseAdmin, purchaseId, 'failed', 'Telegram not configured', 'TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not set')
    return
  }

  try {
    const escapeMarkdown = (value: string) =>
      value.replace(/([_*`\[\]~>#+\-=|{}.!\\()])/g, '\\$1')

    // Format date for Brazil timezone
    const date = new Date(data.purchaseDate)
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
    const paymentMethodDisplay = data.paymentMethod === 'pix' ? '💸 PIX' : '💳 Cartão'

    // Build currencies info
    const currenciesInfo: string[] = []
    if (data.cashAmount > 0) currenciesInfo.push(`💵 Cash: ${data.cashAmount.toLocaleString('pt-BR')}`)
    if (data.crownAmount > 0) currenciesInfo.push(`👑 Crown: ${data.crownAmount.toLocaleString('pt-BR')}`)
    if (data.gpAmount > 0) currenciesInfo.push(`🪙 GP: ${data.gpAmount.toLocaleString('pt-BR')}`)

    // For sales group: only show a simple note about weapons, no details
    let weaponsNote = ''
    if (data.hasWeapons) {
      const permanentCount = data.selectedWeapons?.filter((w) => !w.isTemporary).length ?? 0
      const temporaryCount = data.selectedWeapons?.filter((w) => w.isTemporary).length ?? 0
      weaponsNote = `\n🔫 *Armas:* ${permanentCount} permanentes + ${temporaryCount} temporárias - Ver grupo de armas\n`
    }

    // Build PINs info
    let pinsSection = ''
    if (data.assignedPins && data.assignedPins.length > 0) {
      const pinsList = data.assignedPins
        .map((p) => `  • ${escapeMarkdown(p.currencyType)}: \`${escapeMarkdown(p.pinCode)}\``)
        .join('\n')
      pinsSection = `
🔑 *PINs Atribuídos:*
${pinsList}
`
    }

    // Build bonus section
    let bonusSection = ''
    if (data.bonusGranted && data.bonusPinCode) {
      bonusSection = `
🎁 *Bônus 1ª Compra:* ✅ Concedido
🔑 PIN Bônus: \`${escapeMarkdown(data.bonusPinCode)}\`
`
    } else if (data.bonusGranted === false) {
      bonusSection = ''
    }

    // Sales group message: NO weapon details, NO confirmation button
    const message = `
🎮 *NOVA VENDA APROVADA!* 🎮

📦 *Produto:* ${escapeMarkdown(data.planName)}
💰 *Valor:* R$ ${data.price.toFixed(2)}

🎁 *Conteúdo do Pacote:*
${currenciesInfo.length > 0 ? currenciesInfo.join('\n') : 'Sem moedas'}
${pinsSection}${weaponsNote}${bonusSection}
👤 *Nick:* ${escapeMarkdown(data.playerNick)}
📧 *Email:* ${escapeMarkdown(data.playerEmail)}
${paymentMethodDisplay}

📅 *Data:* ${formattedDate}
⏰ *Hora:* ${formattedTime}

✅ Pagamento confirmado com sucesso!
    `.trim()

    // Log pending notification
    await logNotification(supabaseAdmin, purchaseId, 'pending', message)

    // Send to SALES group (no button, no weapon details)
    let telegramResponse = await fetch(
      `https://api.telegram.org/bot${telegramBotToken}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: telegramChatId,
          text: message,
          parse_mode: 'MarkdownV2',
        }),
      }
    )

    let responseData = await telegramResponse.json()

    // Fallback to plain text if markdown formatting fails
    if (!telegramResponse.ok) {
      console.warn('MarkdownV2 failed, retrying plain text:', responseData)
      const plainMessage = message.replace(/[*_`\\]/g, '')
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
      responseData = await telegramResponse.json()
    }

    if (!telegramResponse.ok) {
      console.error('Telegram API error:', responseData)
      await logNotification(supabaseAdmin, purchaseId, 'failed', message, JSON.stringify(responseData), responseData)
    } else {
      console.log('Sales notification sent to sales group (no weapons)')
      await logNotification(supabaseAdmin, purchaseId, 'success', message, undefined, responseData)
    }

    // Send WEAPON details to WEAPONS GROUP (separate message with button)
    if (data.hasWeapons && data.selectedWeapons && data.selectedWeapons.length > 0 && data.weaponRequestId) {
      const weaponsChatId = Deno.env.get('TELEGRAM_WEAPONS_CHAT_ID')?.trim()
      if (weaponsChatId) {
        const permanentWeapons = data.selectedWeapons.filter((w) => !w.isTemporary)
        const temporaryWeapons = data.selectedWeapons.filter((w) => w.isTemporary)

        const formatWeapons = (weapons: Array<{ name: string; category: string; order_index?: number | null }>) =>
          weapons
            .map((w, i) => {
              const positionLabel = w.order_index != null ? `(*${w.order_index}*) - ` : ''
              return `  ${i + 1}. ${positionLabel}${w.name} (${w.category})`
            })
            .join('\n')

        const permanentSection = permanentWeapons.length > 0
          ? `🔫 *Armas Permanentes (${permanentWeapons.length}):*\n${formatWeapons(permanentWeapons)}`
          : '🔫 *Armas Permanentes:* Nenhuma selecionada'

        const temporarySection = temporaryWeapons.length > 0
          ? `\n\n⏳ *Armas Temporárias (${temporaryWeapons.length}):*\n${formatWeapons(temporaryWeapons)}`
          : '\n\n⏳ *Armas Temporárias:* Nenhuma selecionada'

        const weaponMessage = `
🔫 *PEDIDO DE ARMAS* 🔫

📦 *Produto:* ${data.planName}
👤 *Nick:* ${data.playerNick}

${permanentSection}${temporarySection}

📅 *Data:* ${formattedDate}
⏰ *Hora:* ${formattedTime}
        `.trim()

        const weaponPayload: Record<string, unknown> = {
          chat_id: weaponsChatId,
          text: weaponMessage,
          parse_mode: 'Markdown',
          reply_markup: {
            inline_keyboard: [[{
              text: '✅ Confirmar Entrega das Armas',
              callback_data: `confirm_delivery:${data.weaponRequestId}`
            }]]
          }
        }

        try {
          const weaponResponse = await fetch(
            `https://api.telegram.org/bot${telegramBotToken}/sendMessage`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(weaponPayload),
            }
          )
          const weaponResult = await weaponResponse.json()
          if (!weaponResponse.ok) {
            console.error('Error sending weapon notification to weapons group:', weaponResult)
          } else {
            console.log('Weapon notification sent to weapons group:', weaponsChatId)
          }
        } catch (weaponErr) {
          console.error('Error sending weapon notification:', weaponErr)
        }
      } else {
        console.log('TELEGRAM_WEAPONS_CHAT_ID not configured, weapon notification skipped')
      }
    }
  } catch (error) {
    console.error('Error sending Telegram notification:', error)
    await logNotification(supabaseAdmin, purchaseId, 'failed', 'Error sending notification', String(error))
  }
}

// Function to check low stock and send alert
async function checkLowStockAlert(supabaseAdmin: any) {
  const LOW_STOCK_THRESHOLD = 3

  try {
    // Get all active shop plans
    const { data: shopPlans, error: plansError } = await supabaseAdmin
      .from('shop_plans')
      .select('id, name, cash_amount, crown_amount, gp_amount, plan_type, has_permanent_weapons')
      .eq('is_active', true)

    if (plansError || !shopPlans) {
      console.error('Error fetching shop plans for stock check:', plansError)
      return
    }

    const lowStockAlerts: string[] = []

    for (const plan of shopPlans) {
      // Skip weapon-only plans
      const isWeaponOnlyPlan = plan.plan_type?.startsWith('weapon_') || 
        (plan.has_permanent_weapons && plan.cash_amount === 0 && plan.crown_amount === 0 && plan.gp_amount === 0)
      
      if (isWeaponOnlyPlan) continue

      // Check each currency type
      const currenciesToCheck: string[] = []
      if (plan.cash_amount > 0) currenciesToCheck.push('CASH')
      if (plan.crown_amount > 0) currenciesToCheck.push('CROWN')
      if (plan.gp_amount > 0) currenciesToCheck.push('GP')

      for (const currencyType of currenciesToCheck) {
        const { count, error: countError } = await supabaseAdmin
          .from('cash_pins')
          .select('id', { count: 'exact', head: true })
          .eq('shop_plan_id', plan.id)
          .eq('currency_type', currencyType)
          .eq('is_used', false)

        if (countError) {
          console.error(`Error counting ${currencyType} pins for plan ${plan.name}:`, countError)
          continue
        }

        if (count !== null && count <= LOW_STOCK_THRESHOLD) {
          lowStockAlerts.push(`⚠️ *${plan.name}* - ${currencyType}: ${count} PINs restantes`)
          console.log(`Low stock alert: ${plan.name} - ${currencyType}: ${count} PINs`)
        }
      }
    }

    // Send Telegram alert if there are low stock items
    if (lowStockAlerts.length > 0) {
      const telegramBotToken = Deno.env.get('TELEGRAM_BOT_TOKEN')
      const telegramChatId = Deno.env.get('TELEGRAM_CHAT_ID')

      if (!telegramBotToken || !telegramChatId) {
        console.log('Telegram not configured for low stock alert')
        return
      }

      const message = `
🚨 *ALERTA DE ESTOQUE BAIXO!* 🚨

Os seguintes pacotes estão com estoque baixo (≤${LOW_STOCK_THRESHOLD} PINs):

${lowStockAlerts.join('\n')}

📦 Por favor, reabasteça o estoque!
      `.trim()

      let response = await fetch(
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

      if (!response.ok) {
        console.warn('Markdown failed for low stock alert, retrying plain text')
        const plainMessage = message.replace(/[*_`\\]/g, '')
        response = await fetch(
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

      if (response.ok) {
        console.log('Low stock alert sent to Telegram')
      } else {
        const errorData = await response.json()
        console.error('Error sending low stock alert:', errorData)
      }
    }
  } catch (error) {
    console.error('Error checking low stock:', error)
  }
}

// Process first-purchase bonus: assign a 30k bonus PIN on first valid purchase
// Returns { granted: boolean, pinCode?: string }
async function processFirstPurchaseBonus(
  supabaseAdmin: any,
  purchase: any,
  userProfile: any,
  assignedPinsDetails: Array<{ pinCode: string; currencyType: string }>
): Promise<{ granted: boolean; pinCode?: string }> {
  try {
    const userId = purchase.user_id
    const nick = userProfile?.nick?.trim()

    if (!nick) {
      console.log('First purchase bonus: no nick set, skipping')
      await supabaseAdmin.from('bonus_logs').insert({
        user_id: userId,
        nick: 'N/A',
        purchase_id: purchase.id,
        action: 'blocked_no_nick',
        details: 'Usuário não informou nick do jogo'
      })
      return { granted: false }
    }

    // Check if registration bonus system is enabled
    const { data: bonusSettings } = await supabaseAdmin
      .from('registration_bonus_settings')
      .select('is_enabled')
      .eq('id', '00000000-0000-0000-0000-000000000001')
      .maybeSingle()

    if (!bonusSettings?.is_enabled) {
      console.log('First purchase bonus: system disabled')
      return { granted: false }
    }

    // Check if this nick already received a bonus (from ANY user) - MUST be before first purchase check
    // so fraud attempts are always logged regardless of purchase history
    const { data: existingBonusByNick } = await supabaseAdmin
      .from('user_registration_bonus')
      .select('id, user_id')
      .eq('nick', nick)
      .not('pin_id', 'is', null)
      .maybeSingle()

    if (existingBonusByNick && existingBonusByNick.user_id !== userId) {
      // Fetch emails of both users for the fraud report
      const { data: originalProfile } = await supabaseAdmin
        .from('profiles')
        .select('email, nick')
        .eq('id', existingBonusByNick.user_id)
        .maybeSingle()
      
      const { data: fraudProfile } = await supabaseAdmin
        .from('profiles')
        .select('email, nick')
        .eq('id', userId)
        .maybeSingle()

      const originalEmail = originalProfile?.email || existingBonusByNick.user_id
      const fraudEmail = fraudProfile?.email || userId

      console.log(`First purchase bonus: nick "${nick}" already received bonus from user ${existingBonusByNick.user_id} (${originalEmail}) - FRAUD ATTEMPT by ${userId} (${fraudEmail})`)
      
      const fraudDetails = `Tentativa de burla: nick "${nick}" já recebeu bônus pelo email ${originalEmail}. Tentativa feita pelo email ${fraudEmail}`
      
      await supabaseAdmin.from('bonus_logs').insert({
        user_id: userId,
        nick: nick,
        purchase_id: purchase.id,
        action: 'blocked_nick_used',
        details: fraudDetails
      })

      // Send Telegram fraud alert
      try {
        const telegramBotToken = Deno.env.get('TELEGRAM_BOT_TOKEN')
        const telegramChatId = Deno.env.get('TELEGRAM_CHAT_ID')
        if (telegramBotToken && telegramChatId) {
          const fraudMessage = `🚨 *TENTATIVA DE BURLA DETECTADA*\n\n` +
            `🎮 *Nick:* \`${nick}\`\n` +
            `✅ *Email que recebeu o bônus:* ${originalEmail}\n` +
            `❌ *Email que tentou burlar:* ${fraudEmail}\n\n` +
            `⚠️ O sistema bloqueou automaticamente a tentativa de receber o bônus de primeira compra novamente.`
          
          await fetch(`https://api.telegram.org/bot${telegramBotToken}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: telegramChatId,
              text: fraudMessage,
              parse_mode: 'Markdown'
            })
          })
          console.log('Telegram fraud alert sent')
        }
      } catch (telegramError) {
        console.error('Error sending Telegram fraud alert:', telegramError)
      }

      // Create a blocked record in user_registration_bonus so admins can see the fraud attempt
      const { data: existingRecord } = await supabaseAdmin
        .from('user_registration_bonus')
        .select('id')
        .eq('user_id', userId)
        .maybeSingle()

      if (existingRecord) {
        await supabaseAdmin
          .from('user_registration_bonus')
          .update({ 
            is_blocked: true, 
            block_reason: fraudDetails,
            nick: nick,
            claimed_at: new Date().toISOString()
          })
          .eq('id', existingRecord.id)
      } else {
        await supabaseAdmin
          .from('user_registration_bonus')
          .insert({ 
            user_id: userId, 
            nick: nick, 
            is_blocked: true, 
            block_reason: fraudDetails,
            claimed_at: new Date().toISOString()
          })
      }

      return { granted: false }
    }

    // Check if this user already has approved purchases BEFORE this one
    const { count: previousPurchases } = await supabaseAdmin
      .from('purchases')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('payment_status', 'approved')
      .neq('id', purchase.id)

    if (previousPurchases && previousPurchases > 0) {
      console.log(`First purchase bonus: user already has ${previousPurchases} previous purchases, skipping`)
      await supabaseAdmin.from('bonus_logs').insert({
        user_id: userId,
        nick: nick,
        purchase_id: purchase.id,
        action: 'blocked_not_first_purchase',
        details: `Usuário já possui ${previousPurchases} compra(s) anterior(es)`
      })
      return { granted: false }
    }

    // Find an available bonus PIN (30k)
    const { data: availablePin } = await supabaseAdmin
      .from('registration_bonus_pins')
      .select('*')
      .eq('is_assigned', false)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle()

    if (!availablePin) {
      console.log('First purchase bonus: no available bonus PINs')
      await supabaseAdmin.from('bonus_logs').insert({
        user_id: userId,
        nick: nick,
        purchase_id: purchase.id,
        action: 'blocked_no_pins',
        details: 'Sem PINs de bônus disponíveis no estoque'
      })
      return { granted: false }
    }

    // Assign the bonus PIN
    await supabaseAdmin
      .from('registration_bonus_pins')
      .update({ is_assigned: true, assigned_to: userId, assigned_at: new Date().toISOString() })
      .eq('id', availablePin.id)

    // Create/update user_registration_bonus record with nick
    const { data: existingRecord } = await supabaseAdmin
      .from('user_registration_bonus')
      .select('id')
      .eq('user_id', userId)
      .maybeSingle()

    if (existingRecord) {
      await supabaseAdmin
        .from('user_registration_bonus')
        .update({ pin_id: availablePin.id, nick: nick, claimed_at: new Date().toISOString() })
        .eq('id', existingRecord.id)
    } else {
      await supabaseAdmin
        .from('user_registration_bonus')
        .insert({ user_id: userId, pin_id: availablePin.id, nick: nick, claimed_at: new Date().toISOString() })
    }

    // Log success
    await supabaseAdmin.from('bonus_logs').insert({
      user_id: userId,
      nick: nick,
      purchase_id: purchase.id,
      bonus_pin_id: availablePin.id,
      bonus_pin_code: availablePin.pin_code,
      action: 'granted',
      details: `Bônus de primeira compra concedido. PIN: ${availablePin.pin_code} (Cash: ${availablePin.cash_amount}, GP: ${availablePin.gp_amount}, Crown: ${availablePin.crown_amount})`
    })

    console.log(`First purchase bonus granted! PIN: ${availablePin.pin_code} to nick: ${nick}`)

    // Auto-activate the bonus PIN if activation is configured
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

      const command = `/activatepin ${nick} ${availablePin.pin_code}`

      if (gameServerEnabled && gameServerUrl) {
        const httpResponse = await fetch(gameServerUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${gameServerToken}` },
          body: JSON.stringify({ command, nick, pin: availablePin.pin_code }),
        })
        if (httpResponse.ok) {
          console.log('Bonus PIN auto-activated via game server')
        } else if (activateBotToken && activateChatId) {
          await fetch(`https://api.telegram.org/bot${activateBotToken}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: activateChatId, text: command }),
          })
        }
      } else if (activateBotToken && activateChatId) {
        await fetch(`https://api.telegram.org/bot${activateBotToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: activateChatId, text: command }),
        })
        console.log('Bonus PIN auto-activated via Bot API')
      }
    } catch (activateErr) {
      console.error('Error auto-activating bonus PIN:', activateErr)
    }

    return { granted: true, pinCode: availablePin.pin_code }

  } catch (error) {
    console.error('Error processing first purchase bonus:', error)
    return { granted: false }
  }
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

    const body = await req.json()
    console.log('Webhook received:', JSON.stringify(body))

    // Mercado Pago sends notifications with action and data.id
    if (body.action === 'payment.updated' || body.action === 'payment.created') {
      const paymentId = body.data?.id

      if (!paymentId) {
        console.log('No payment ID in webhook')
        return new Response('OK', { status: 200, headers: corsHeaders })
      }

      // Get Mercado Pago access token from database
      const { data: mpSetting } = await supabaseAdmin
        .from('site_settings')
        .select('value')
        .eq('key', 'mercadopago_access_token')
        .maybeSingle()

      const mpAccessToken = mpSetting?.value || Deno.env.get('MERCADOPAGO_ACCESS_TOKEN')
      
      if (!mpAccessToken) {
        console.error('Mercado Pago access token not configured')
        return new Response('Error', { status: 500, headers: corsHeaders })
      }

      const mpResponse = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
        headers: {
          'Authorization': `Bearer ${mpAccessToken}`,
        },
      })

      if (!mpResponse.ok) {
        console.error('Error fetching payment from MP:', await mpResponse.text())
        return new Response('Error', { status: 500, headers: corsHeaders })
      }

      const paymentData = await mpResponse.json()
      console.log('Payment status:', paymentData.status)

      // Determine payment method
      const paymentMethod = paymentData.payment_method_id === 'pix' ? 'pix' : 'card'

      // Check if this is a migration order
      const externalRefRaw = paymentData.external_reference || '';
      if (typeof externalRefRaw === 'string' && externalRefRaw.startsWith('migration_')) {
        const migrationOrderId = externalRefRaw.replace('migration_', '');
        console.log('Processing migration order:', migrationOrderId);
        
        if (paymentData.status === 'approved') {
          await supabaseAdmin
            .from('migration_orders')
            .update({ 
              payment_status: 'approved',
              payment_id: String(paymentId),
              updated_at: new Date().toISOString()
            })
            .eq('id', migrationOrderId);
          console.log('Migration order approved:', migrationOrderId);
        }
        
        return new Response('OK', { status: 200, headers: corsHeaders });
      }

      // Find the purchase by payment_id or external_reference
      let purchase = null;

      // First try to find by payment_id (for PIX payments)
      const { data: pixPurchase, error: pixError } = await supabaseAdmin
        .from('purchases')
        .select('*, shop_plans(*)')
        .eq('payment_id', String(paymentId))
        .maybeSingle()

      if (!pixError && pixPurchase) {
        purchase = pixPurchase;
        console.log('Found purchase by payment_id:', purchase.id)
      } else {
        // For card payments or new PIX format, try to parse external_reference as JSON
        const externalRef = paymentData.external_reference;
        console.log('Trying external_reference:', externalRef)
        if (externalRef) {
          let userId: string | undefined;
          let shopPlanId: string | undefined;
          let quantity = 1;
          
          const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
          
          // Try to parse as JSON first (new format)
          try {
            const parsed = JSON.parse(externalRef);
            
            // Strict type and format validation
            if (typeof parsed.userId === 'string' && uuidRegex.test(parsed.userId)) {
              userId = parsed.userId;
            }
            if (typeof parsed.shopPlanId === 'string' && uuidRegex.test(parsed.shopPlanId)) {
              shopPlanId = parsed.shopPlanId;
            }
            if (typeof parsed.quantity === 'number' && Number.isInteger(parsed.quantity) && parsed.quantity >= 1 && parsed.quantity <= 100) {
              quantity = parsed.quantity;
            }
          } catch {
            // Fallback to old pipe-separated format
            const parts = externalRef.split('|');
            if (parts.length >= 2) {
              if (uuidRegex.test(parts[0])) userId = parts[0];
              if (uuidRegex.test(parts[1])) shopPlanId = parts[1];
            }
          }
          
          if (userId && shopPlanId) {
            // Find the most recent pending purchase for this user and plan
            const { data: cardPurchases, error: cardError } = await supabaseAdmin
              .from('purchases')
              .select('*, shop_plans(*)')
              .eq('user_id', userId)
              .eq('shop_plan_id', shopPlanId)
              .eq('payment_status', 'pending')
              .order('created_at', { ascending: false })
              .limit(1)

            if (!cardError && cardPurchases && cardPurchases.length > 0) {
              purchase = cardPurchases[0];
              // Store quantity in purchase object for later use
              (purchase as any)._quantity = quantity;
              console.log('Found purchase by external_reference:', purchase.id, 'quantity:', quantity)
              // Update the purchase with the actual payment ID
              await supabaseAdmin
                .from('purchases')
                .update({ payment_id: String(paymentId) })
                .eq('id', purchase.id);
            }
          }
        }
      }

      if (!purchase) {
        console.log('Purchase not found for payment:', paymentId)
        return new Response('OK', { status: 200, headers: corsHeaders })
      }

      // Get user profile for nick
      const { data: userProfile } = await supabaseAdmin
        .from('profiles')
        .select('nick, email')
        .eq('id', purchase.user_id)
        .maybeSingle()

      // If payment is approved and purchase not yet completed
      if (paymentData.status === 'approved' && purchase.payment_status !== 'approved') {
        console.log('Payment approved, processing...')

        const shopPlan = purchase.shop_plans;
        console.log(`Plan: ${shopPlan.name}, type: ${shopPlan.plan_type}, cash: ${shopPlan.cash_amount}, crown: ${shopPlan.crown_amount}, gp: ${shopPlan.gp_amount}`);

        // Check if this is a weapon-only plan (no PINs needed)
        const isWeaponOnlyPlan = shopPlan.plan_type?.startsWith('weapon_') || 
          (shopPlan.has_permanent_weapons && shopPlan.cash_amount === 0 && shopPlan.crown_amount === 0 && shopPlan.gp_amount === 0);

        const assignedPins: string[] = [];
        const assignedPinsDetails: Array<{ pinCode: string; currencyType: string }> = [];

        // Only process PINs if this is NOT a weapon-only plan
        if (!isWeaponOnlyPlan) {
          // Get quantity from purchase (stored during external_reference parsing)
          const purchaseQuantity = (purchase as any)._quantity || 1;
          console.log('Processing purchase with quantity:', purchaseQuantity);

          // Determine which currency types the plan has
          const currenciesToAssign: string[] = [];
          if (shopPlan.cash_amount > 0) currenciesToAssign.push('CASH');
          if (shopPlan.crown_amount > 0) currenciesToAssign.push('CROWN');
          if (shopPlan.gp_amount > 0) currenciesToAssign.push('GP');

          console.log('Currencies to assign:', currenciesToAssign, 'x', purchaseQuantity);

          // For each currency type, assign the required number of PINs
          for (const currencyType of currenciesToAssign) {
            const { data: availablePins, error: pinError } = await supabaseAdmin
              .from('cash_pins')
              .select('*')
              .eq('shop_plan_id', purchase.shop_plan_id)
              .eq('currency_type', currencyType)
              .eq('is_used', false)
              .limit(purchaseQuantity)

            if (pinError || !availablePins || availablePins.length < purchaseQuantity) {
              console.error(`Not enough ${currencyType} PINs for plan ${purchase.shop_plan_id}. Need: ${purchaseQuantity}, Have: ${availablePins?.length || 0}`);
              continue;
            }

            // Assign each PIN
            for (const selectedPin of availablePins) {
              // Mark PIN as used and assign to user
              const { error: updatePinError } = await supabaseAdmin
                .from('cash_pins')
                .update({
                  is_used: true,
                  purchased_by: purchase.user_id,
                  purchased_at: new Date().toISOString(),
                })
                .eq('id', selectedPin.id)

              if (updatePinError) {
                console.error(`Error updating ${currencyType} PIN:`, updatePinError);
                continue;
              }

              // Link PIN to purchase via purchase_pins table
              const { error: linkError } = await supabaseAdmin
                .from('purchase_pins')
                .insert({
                  purchase_id: purchase.id,
                  cash_pin_id: selectedPin.id
                });

              if (linkError) {
                console.error(`Error linking ${currencyType} PIN to purchase:`, linkError);
              }

              assignedPins.push(selectedPin.id);
              assignedPinsDetails.push({ pinCode: selectedPin.pin_code, currencyType: currencyType });
              console.log(`Assigned ${currencyType} PIN: ${selectedPin.id}`);
            }
          }

          if (assignedPins.length === 0 && currenciesToAssign.length > 0) {
            // No PINs were assigned but were expected
            await supabaseAdmin
              .from('purchases')
              .update({ 
                payment_status: 'error_no_pins',
                updated_at: new Date().toISOString()
              })
              .eq('id', purchase.id)
            return new Response('OK', { status: 200, headers: corsHeaders })
          }
        } else {
          console.log('Weapon-only plan detected - skipping PIN assignment');
        }

        // Update purchase with approved status
        const paidAmount = Number(paymentData.transaction_amount ?? 0)
        const updateData: any = {
          payment_status: 'approved',
          updated_at: new Date().toISOString(),
          ...(paidAmount > 0 ? { price_paid: paidAmount } : {}),
        };
        
        // Only set cash_pin_id if we have assigned PINs
        if (assignedPins.length > 0) {
          updateData.cash_pin_id = assignedPins[0];
        }

        const { error: updatePurchaseError } = await supabaseAdmin
          .from('purchases')
          .update(updateData)
          .eq('id', purchase.id)

        if (updatePurchaseError) {
          console.error('Error updating purchase:', updatePurchaseError)
        }

        // Ensure sponsor subscription lifecycle is correct (activation/renewal)
        if (shopPlan.plan_type === 'sponsor' || shopPlan.plan_type === 'sponsor_renewal') {
          try {
            const nowIso = new Date().toISOString()
            const nowDate = new Date(nowIso)

            // Find the main sponsor plan id (for subscriptions)
            let mainSponsorPlanId = shopPlan.plan_type === 'sponsor' ? purchase.shop_plan_id : null
            if (!mainSponsorPlanId) {
              // If paying with sponsor_renewal plan, find the main sponsor plan
              const { data: mainPlan } = await supabaseAdmin
                .from('shop_plans')
                .select('id')
                .eq('plan_type', 'sponsor')
                .maybeSingle()
              mainSponsorPlanId = mainPlan?.id || purchase.shop_plan_id
            }

            const { data: existingSubscription } = await supabaseAdmin
              .from('sponsor_subscriptions')
              .select('id, expires_at, status')
              .eq('user_id', purchase.user_id)
              .eq('shop_plan_id', mainSponsorPlanId)
              .order('expires_at', { ascending: false })
              .limit(1)
              .maybeSingle()

            const addOneMonth = (dateInput: string | Date) => {
              const d = new Date(dateInput)
              d.setMonth(d.getMonth() + 1)
              return d.toISOString()
            }

            if (!existingSubscription) {
              const expiresAt = addOneMonth(nowIso)
              const { error: sponsorInsertError } = await supabaseAdmin
                .from('sponsor_subscriptions')
                .insert({
                  user_id: purchase.user_id,
                  shop_plan_id: mainSponsorPlanId,
                  purchase_id: purchase.id,
                  started_at: nowIso,
                  expires_at: expiresAt,
                  status: 'active',
                })

              if (sponsorInsertError) {
                console.error('Error creating sponsor subscription:', sponsorInsertError)
              } else {
                console.log('Sponsor subscription created (activation):', purchase.user_id)
              }
            } else {
              const baseDate = new Date(existingSubscription.expires_at) > nowDate
                ? existingSubscription.expires_at
                : nowIso
              const newExpiresAt = addOneMonth(baseDate)

              const { error: sponsorUpdateError } = await supabaseAdmin
                .from('sponsor_subscriptions')
                .update({
                  status: 'active',
                  renewed_at: nowIso,
                  expires_at: newExpiresAt,
                  purchase_id: purchase.id,
                  updated_at: nowIso,
                  weapons_claimed: false,
                  weapons_selected: [],
                })
                .eq('id', existingSubscription.id)

              if (sponsorUpdateError) {
                console.error('Error updating sponsor subscription:', sponsorUpdateError)
              } else {
                console.log('Sponsor subscription renewed (weapons_claimed reset):', existingSubscription.id)
              }
            }
          } catch (sponsorErr) {
            console.error('Error processing sponsor subscription:', sponsorErr)
          }
        }

        console.log(`Purchase completed. PINs: ${assignedPins.length}, Weapon plan: ${isWeaponOnlyPlan}`);

        // Fetch weapon request if plan has permanent weapons
        let selectedWeapons: Array<{ name: string; category: string; order_index?: number | null; isTemporary?: boolean }> | null = null;
        let weaponRequestId: string | null = null;
        if (shopPlan.has_permanent_weapons || isWeaponOnlyPlan) {
          const { data: weaponRequest } = await supabaseAdmin
            .from('weapon_requests')
            .select('id, weapons_selected')
            .eq('purchase_id', purchase.id)
            .maybeSingle();
          
          if (weaponRequest) {
            weaponRequestId = weaponRequest.id;
            if (weaponRequest.weapons_selected) {
              selectedWeapons = weaponRequest.weapons_selected as Array<{ name: string; category: string; order_index?: number | null; isTemporary?: boolean }>;
            }
            console.log('Found weapon request:', weaponRequestId, 'with weapons:', selectedWeapons?.length);
          }
        }

        const purchaseQuantity = (purchase as any)._quantity || 1;
        const paidPrice = Number(purchase.price_paid ?? paymentData.transaction_amount ?? 0)
        const planPrice = paidPrice > 0 ? paidPrice : Number(shopPlan.price) * purchaseQuantity
        
        // Send Telegram notification for ALL sales
        const playerNick = userProfile?.nick || 'Não informado'
        const playerEmail = userProfile?.email || 'Não informado'
        
        const quantityLabel = purchaseQuantity > 1 ? ` (${purchaseQuantity}x)` : ''

        // === FIRST PURCHASE BONUS LOGIC (before notification so we can include in message) ===
        const bonusResult = await processFirstPurchaseBonus(supabaseAdmin, purchase, userProfile, assignedPinsDetails)
        
        await sendTelegramNotification(supabaseAdmin, purchase.id, {
          planName: shopPlan.name + quantityLabel,
          price: planPrice,
          playerNick: playerNick,
          playerEmail: playerEmail,
          cashAmount: (shopPlan.cash_amount || 0) * purchaseQuantity,
          crownAmount: (shopPlan.crown_amount || 0) * purchaseQuantity,
          gpAmount: (shopPlan.gp_amount || 0) * purchaseQuantity,
          paymentMethod: paymentMethod,
          purchaseDate: new Date().toISOString(),
          hasWeapons: shopPlan.has_permanent_weapons || isWeaponOnlyPlan,
          weaponCount: shopPlan.weapon_count || 0,
          selectedWeapons: selectedWeapons,
          assignedPins: assignedPinsDetails.length > 0 ? assignedPinsDetails : null,
          weaponRequestId: weaponRequestId,
          bonusGranted: bonusResult.granted,
          bonusPinCode: bonusResult.pinCode || null
        })
        console.log('Telegram notification sent for purchase with weaponRequestId:', weaponRequestId, 'quantity:', purchaseQuantity)

        const activationPrice = Number(shopPlan.activation_price || 0)
        const sponsorPaidAmount = Number(paymentData.transaction_amount ?? purchase.price_paid ?? 0)
        const isSponsorActivationPurchase = shopPlan.plan_type === 'sponsor' && activationPrice > 0 && sponsorPaidAmount >= activationPrice

        // Auto-activate PINs if enabled OR if this is a sponsor activation purchase
        if ((shopPlan.auto_activate || isSponsorActivationPurchase) && assignedPinsDetails.length > 0 && playerNick && playerNick !== 'Não informado') {
          console.log('Auto-activate enabled for plan:', shopPlan.name, 'Sending activation commands...')
          try {
            // Read activation settings from database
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
              if (item.key === 'game_server_url' && item.value) gameServerUrl = item.value
              if (item.key === 'game_server_token' && item.value) gameServerToken = item.value
              if (item.key === 'game_server_activation_enabled' && item.value === 'true') gameServerEnabled = true
              if (item.key === 'telegram_activate_bot_token' && item.value) activateBotToken = item.value
              if (item.key === 'telegram_activate_chat_id' && item.value) activateChatId = item.value
            })

            if (!activateBotToken) activateBotToken = Deno.env.get('TELEGRAM_ACTIVATE_BOT_TOKEN') || ''
            if (!activateChatId) activateChatId = Deno.env.get('TELEGRAM_ACTIVATE_CHAT_ID') || ''

            const hasGameServer = gameServerEnabled && gameServerUrl
            const hasBotAPI = activateBotToken && activateChatId

            if (hasGameServer) {
              // Use direct HTTP call to game server
              console.log('Using Game Server HTTP API for activation:', gameServerUrl)
              for (const pin of assignedPinsDetails) {
                try {
                  console.log(`Sending HTTP activation for PIN: ${pin.pinCode}`)
                  const httpResponse = await fetch(gameServerUrl, {
                    method: 'POST',
                    headers: { 
                      'Content-Type': 'application/json',
                      'Authorization': `Bearer ${gameServerToken}`,
                    },
                    body: JSON.stringify({
                      command: `/activatepin ${playerNick} ${pin.pinCode}`,
                      nick: playerNick,
                      pin: pin.pinCode,
                    }),
                  })
                  
                  if (httpResponse.ok) {
                    console.log('Game server activation succeeded for PIN:', pin.pinCode)
                  } else {
                    const errorText = await httpResponse.text()
                    console.error(`Game server activation failed for PIN ${pin.pinCode}: HTTP ${httpResponse.status} - ${errorText}`)
                    
                    // Fallback to Bot API
                    if (hasBotAPI) {
                      console.log('Falling back to Bot API for PIN:', pin.pinCode)
                      const command = `/activatepin ${playerNick} ${pin.pinCode}`
                      const activateResponse = await fetch(
                        `https://api.telegram.org/bot${activateBotToken}/sendMessage`,
                        {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ chat_id: activateChatId, text: command }),
                        }
                      )
                      const activateResult = await activateResponse.json()
                      if (!activateResponse.ok) {
                        console.error('Bot API fallback also failed:', activateResult)
                      } else {
                        console.log('Bot API fallback succeeded for PIN:', pin.pinCode)
                      }
                    }
                  }
                } catch (httpErr) {
                  console.error('HTTP activation error for PIN:', pin.pinCode, httpErr)
                  // Fallback to Bot API
                  if (hasBotAPI) {
                    const command = `/activatepin ${playerNick} ${pin.pinCode}`
                    const activateResponse = await fetch(
                      `https://api.telegram.org/bot${activateBotToken}/sendMessage`,
                      {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ chat_id: activateChatId, text: command }),
                      }
                    )
                    const activateResult = await activateResponse.json()
                    if (!activateResponse.ok) {
                      console.error('Bot API fallback failed:', activateResult)
                    }
                  }
                }
              }
            } else if (hasBotAPI) {
              // Legacy: Use Bot API
              console.log('Using Bot API for activation (Game Server HTTP not enabled)')
              for (const pin of assignedPinsDetails) {
                const command = `/activatepin ${playerNick} ${pin.pinCode}`
                console.log('Sending activate command:', command)

                const activateResponse = await fetch(
                  `https://api.telegram.org/bot${activateBotToken}/sendMessage`,
                  {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      chat_id: activateChatId,
                      text: command,
                    }),
                  }
                )
                const activateResult = await activateResponse.json()
                if (!activateResponse.ok) {
                  console.error('Failed to send activate command:', activateResult)
                } else {
                  console.log('Activate command sent successfully for PIN:', pin.pinCode)
                }
              }
            } else {
              console.log('No activation method configured, skipping auto-activation')
            }
          } catch (activateError) {
            console.error('Error during auto-activation:', activateError)
          }
        }

        // Check for low stock after successful purchase
        await checkLowStockAlert(supabaseAdmin)

      } else if (paymentData.status !== 'approved') {
        // Update purchase status
        await supabaseAdmin
          .from('purchases')
          .update({
            payment_status: paymentData.status,
            updated_at: new Date().toISOString(),
          })
          .eq('id', purchase.id)
      }
    }

    return new Response('OK', { status: 200, headers: corsHeaders })
  } catch (error: unknown) {
    console.error('Webhook error:', error)
    return new Response('Error', { status: 500, headers: corsHeaders })
  }
})
