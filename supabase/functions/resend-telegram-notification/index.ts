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

    // Verify admin user
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { 
        status: 401, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token)
    
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { 
        status: 401, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    // Check if user is admin
    const { data: roleData } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .maybeSingle()

    if (!roleData) {
      return new Response(JSON.stringify({ error: 'Forbidden - Admin only' }), { 
        status: 403, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    const { purchaseId } = await req.json()
    
    if (!purchaseId) {
      return new Response(JSON.stringify({ error: 'Purchase ID required' }), { 
        status: 400, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    console.log('Resending notification for purchase:', purchaseId)

    // Fetch purchase with related data
    const { data: purchase, error: purchaseError } = await supabaseAdmin
      .from('purchases')
      .select('*, shop_plans(*)')
      .eq('id', purchaseId)
      .single()

    if (purchaseError || !purchase) {
      console.error('Purchase not found:', purchaseError)
      return new Response(JSON.stringify({ error: 'Purchase not found' }), { 
        status: 404, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    // Get user profile
    const { data: userProfile } = await supabaseAdmin
      .from('profiles')
      .select('nick, email')
      .eq('id', purchase.user_id)
      .maybeSingle()

    // Get assigned PINs
    const { data: purchasePins } = await supabaseAdmin
      .from('purchase_pins')
      .select('cash_pin_id, cash_pins(pin_code, currency_type)')
      .eq('purchase_id', purchaseId)

    const assignedPinsDetails: Array<{ pinCode: string; currencyType: string }> = []
    if (purchasePins) {
      for (const pp of purchasePins) {
        const pins = pp.cash_pins as any
        if (pins && pins.pin_code) {
          assignedPinsDetails.push({ pinCode: pins.pin_code, currencyType: pins.currency_type })
        }
      }
    }

    // Get bonus info for this purchase
    let bonusPinCode: string | null = null
    const { data: bonusLog } = await supabaseAdmin
      .from('bonus_logs')
      .select('bonus_pin_code')
      .eq('purchase_id', purchaseId)
      .eq('action', 'granted')
      .maybeSingle()
    
    if (bonusLog?.bonus_pin_code) {
      bonusPinCode = bonusLog.bonus_pin_code
    }

    // Get weapon request if applicable
    let selectedWeapons: Array<{ name: string; category: string; order_index?: number | null; isTemporary?: boolean }> | null = null
    let weaponRequestId: string | null = null
    
    const shopPlan = purchase.shop_plans
    const isWeaponOnlyPlan = shopPlan.plan_type?.startsWith('weapon_') || 
      (shopPlan.has_permanent_weapons && shopPlan.cash_amount === 0 && shopPlan.crown_amount === 0 && shopPlan.gp_amount === 0)

    if (shopPlan.has_permanent_weapons || isWeaponOnlyPlan) {
      const { data: weaponRequest } = await supabaseAdmin
        .from('weapon_requests')
        .select('id, weapons_selected')
        .eq('purchase_id', purchaseId)
        .maybeSingle()
      
      if (weaponRequest) {
        weaponRequestId = weaponRequest.id
        if (weaponRequest.weapons_selected) {
          selectedWeapons = weaponRequest.weapons_selected as Array<{ name: string; category: string; order_index?: number | null; isTemporary?: boolean }>
        }
      }
    }

    // Determine payment method
    const paymentMethod = purchase.qr_code ? 'pix' : 'card'

    // Send Telegram notification
    const telegramBotToken = Deno.env.get('TELEGRAM_BOT_TOKEN')
    const telegramChatId = Deno.env.get('TELEGRAM_CHAT_ID')

    if (!telegramBotToken || !telegramChatId) {
      return new Response(JSON.stringify({ error: 'Telegram not configured' }), { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    // Format date for Brazil timezone
    const date = new Date(purchase.created_at)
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

    const paymentMethodDisplay = paymentMethod === 'pix' ? '💸 PIX' : '💳 Cartão'

    // Build currencies info
    const currenciesInfo: string[] = []
    if (shopPlan.cash_amount > 0) currenciesInfo.push(`💵 Cash: ${shopPlan.cash_amount.toLocaleString('pt-BR')}`)
    if (shopPlan.crown_amount > 0) currenciesInfo.push(`👑 Crown: ${shopPlan.crown_amount.toLocaleString('pt-BR')}`)
    if (shopPlan.gp_amount > 0) currenciesInfo.push(`🪙 GP: ${shopPlan.gp_amount.toLocaleString('pt-BR')}`)

    // Build weapons section
    let weaponsSection = ''
    if ((shopPlan.has_permanent_weapons || isWeaponOnlyPlan) && selectedWeapons && selectedWeapons.length > 0) {
      const permanentWeapons = selectedWeapons.filter((w) => !w.isTemporary)
      const temporaryWeapons = selectedWeapons.filter((w) => w.isTemporary)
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

      weaponsSection = `\n${permanentSection}${temporarySection}\n`
    } else if (shopPlan.has_permanent_weapons || isWeaponOnlyPlan) {
      weaponsSection = `
🔫 *Armas Permanentes:* ${shopPlan.weapon_count} arma(s) - Aguardando seleção
⏳ *Armas Temporárias:* ${shopPlan.temp_weapon_count || 0} arma(s)
`
    }

    // Build PINs section
    let pinsSection = ''
    if (assignedPinsDetails.length > 0) {
      const pinsList = assignedPinsDetails
        .map((p) => `  • ${p.currencyType}: \`${p.pinCode}\``)
        .join('\n')
      pinsSection = `
🔑 *PINs Atribuídos:*
${pinsList}
`
    }

    // Build bonus section
    let bonusSection = ''
    if (bonusPinCode) {
      bonusSection = `
🎁 *Bônus 1ª Compra:* ✅ Concedido
🔑 PIN Bônus: \`${bonusPinCode}\`
`
    }

    const paidPrice = Number(purchase.price_paid ?? 0)
    const fallbackPrice = shopPlan.plan_type === 'sponsor'
      ? Number(shopPlan.activation_price || shopPlan.price)
      : Number(shopPlan.price)

    const message = `
🔄 *REENVIO DE NOTIFICAÇÃO* 🔄

📦 *Produto:* ${shopPlan.name}
💰 *Valor:* R$ ${(paidPrice > 0 ? paidPrice : fallbackPrice).toFixed(2)}

🎁 *Conteúdo do Pacote:*
${currenciesInfo.length > 0 ? currenciesInfo.join('\n') : 'Sem moedas'}
${pinsSection}${weaponsSection}${bonusSection}
👤 *Nick:* ${userProfile?.nick || 'Não informado'}
📧 *Email:* ${userProfile?.email || 'Não informado'}
${paymentMethodDisplay}

📅 *Data Original:* ${formattedDate}
⏰ *Hora:* ${formattedTime}

✅ Status: ${purchase.payment_status}
    `.trim()

    // Prepare inline keyboard
    let replyMarkup = undefined
    if ((shopPlan.has_permanent_weapons || isWeaponOnlyPlan) && weaponRequestId) {
      replyMarkup = {
        inline_keyboard: [
          [
            {
              text: '✅ Confirmar Entrega das Armas',
              callback_data: `confirm_delivery:${weaponRequestId}`
            }
          ]
        ]
      }
    }

    // Send to sales group
    const telegramPayload: Record<string, unknown> = {
      chat_id: telegramChatId,
      text: message,
      parse_mode: 'Markdown',
    }

    const telegramResponse = await fetch(
      `https://api.telegram.org/bot${telegramBotToken}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(telegramPayload),
      }
    )

    const responseData = await telegramResponse.json()

    // Also resend to weapons group with temporary/permanent sections
    if ((shopPlan.has_permanent_weapons || isWeaponOnlyPlan) && selectedWeapons && selectedWeapons.length > 0 && weaponRequestId) {
      const weaponsChatId = Deno.env.get('TELEGRAM_WEAPONS_CHAT_ID')?.trim()
      if (weaponsChatId) {
        const permanentWeapons = selectedWeapons.filter((w) => !w.isTemporary)
        const temporaryWeapons = selectedWeapons.filter((w) => w.isTemporary)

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
🔄 *REENVIO - PEDIDO DE ARMAS* 🔄

📦 *Produto:* ${shopPlan.name}
👤 *Nick:* ${userProfile?.nick || 'Não informado'}

${permanentSection}${temporarySection}

📅 *Data Original:* ${formattedDate}
⏰ *Hora:* ${formattedTime}
        `.trim()

        await fetch(
          `https://api.telegram.org/bot${telegramBotToken}/sendMessage`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: weaponsChatId,
              text: weaponMessage,
              parse_mode: 'Markdown',
              ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
            }),
          }
        )
      }
    }

    // Log the resend
    await supabaseAdmin
      .from('telegram_notification_logs')
      .insert({
        purchase_id: purchaseId,
        notification_type: 'resend',
        status: telegramResponse.ok ? 'success' : 'failed',
        message_preview: message.substring(0, 500),
        error_message: telegramResponse.ok ? null : JSON.stringify(responseData),
        telegram_response: responseData,
        sent_at: new Date().toISOString()
      })

    if (!telegramResponse.ok) {
      console.error('Telegram API error:', responseData)
      return new Response(JSON.stringify({ error: 'Failed to send notification', details: responseData }), { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    console.log('Notification resent successfully')
    return new Response(JSON.stringify({ success: true, message: 'Notification sent' }), { 
      status: 200, 
      headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
    })

  } catch (error) {
    console.error('Error:', error)
    return new Response(JSON.stringify({ error: String(error) }), { 
      status: 500, 
      headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
    })
  }
})
