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
    const { shopPlanId, selectedWeapons, testWithBonus } = body

    if (!shopPlanId) {
      return new Response(JSON.stringify({ error: 'shopPlanId obrigatório' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    // Get plan
    const { data: shopPlan, error: planError } = await supabaseAdmin
      .from('shop_plans')
      .select('*')
      .eq('id', shopPlanId)
      .single()

    if (planError || !shopPlan) {
      return new Response(JSON.stringify({ error: 'Plano não encontrado' }), { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    // Get user profile
    const { data: userProfile } = await supabaseAdmin
      .from('profiles')
      .select('nick, email')
      .eq('id', user.id)
      .maybeSingle()

    const playerNick = userProfile?.nick || 'Não informado'
    const playerEmail = userProfile?.email || ''

    // ========== SAME FLOW AS MERCADOPAGO WEBHOOK ==========

    // 1. Create purchase
    const { data: purchase, error: purchaseError } = await supabaseAdmin
      .from('purchases')
      .insert({
        user_id: user.id,
        shop_plan_id: shopPlanId,
        payment_status: 'approved',
        is_test: true,
        payment_id: `GM_TEST_${Date.now()}`,
        price_paid: 0,
      })
      .select()
      .single()

    if (purchaseError) {
      console.error('Error creating purchase:', purchaseError)
      return new Response(JSON.stringify({ error: 'Erro ao criar compra' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    console.log(`GM Test Purchase created: ${purchase.id} for plan ${shopPlan.name}`)

    // 2. Assign PINs (same logic as webhook)
    const isWeaponOnlyPlan = shopPlan.plan_type?.startsWith('weapon_') ||
      (shopPlan.has_permanent_weapons && shopPlan.cash_amount === 0 && shopPlan.crown_amount === 0 && shopPlan.gp_amount === 0)

    const assignedPins: string[] = []
    const assignedPinsDetails: Array<{ pinCode: string; currencyType: string }> = []

    if (!isWeaponOnlyPlan) {
      const currenciesToAssign: string[] = []
      if (shopPlan.cash_amount > 0) currenciesToAssign.push('CASH')
      if (shopPlan.crown_amount > 0) currenciesToAssign.push('CROWN')
      if (shopPlan.gp_amount > 0) currenciesToAssign.push('GP')

      console.log('Currencies to assign:', currenciesToAssign)

      for (const currencyType of currenciesToAssign) {
        const { data: availablePins, error: pinError } = await supabaseAdmin
          .from('cash_pins')
          .select('*')
          .eq('shop_plan_id', shopPlanId)
          .eq('currency_type', currencyType)
          .eq('is_used', false)
          .limit(1)

        if (pinError || !availablePins || availablePins.length === 0) {
          console.error(`No ${currencyType} PINs available for plan ${shopPlanId}`)
          continue
        }

        const selectedPin = availablePins[0]

        const { error: updatePinError } = await supabaseAdmin
          .from('cash_pins')
          .update({
            is_used: true,
            purchased_by: user.id,
            purchased_at: new Date().toISOString(),
          })
          .eq('id', selectedPin.id)

        if (updatePinError) {
          console.error(`Error updating ${currencyType} PIN:`, updatePinError)
          continue
        }

        const { error: linkError } = await supabaseAdmin
          .from('purchase_pins')
          .insert({ purchase_id: purchase.id, cash_pin_id: selectedPin.id })

        if (linkError) {
          console.error(`Error linking ${currencyType} PIN to purchase:`, linkError)
        }

        assignedPins.push(selectedPin.id)
        assignedPinsDetails.push({ pinCode: selectedPin.pin_code, currencyType })
        console.log(`Assigned ${currencyType} PIN: ${selectedPin.id}`)
      }

      if (assignedPins.length === 0 && currenciesToAssign.length > 0) {
        await supabaseAdmin
          .from('purchases')
          .update({ payment_status: 'error_no_pins', updated_at: new Date().toISOString() })
          .eq('id', purchase.id)
        return new Response(JSON.stringify({ error: 'Sem PINs disponíveis' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
      }

      // Update purchase with first PIN reference
      if (assignedPins.length > 0) {
        await supabaseAdmin
          .from('purchases')
          .update({ cash_pin_id: assignedPins[0] })
          .eq('id', purchase.id)
      }
    }

    // 3. Sponsor subscription
    if (shopPlan.plan_type === 'sponsor') {
      const expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + 30)
      await supabaseAdmin.from('sponsor_subscriptions').insert({
        user_id: user.id,
        shop_plan_id: shopPlanId,
        purchase_id: purchase.id,
        status: 'active',
        started_at: new Date().toISOString(),
        expires_at: expiresAt.toISOString(),
        weapons_selected: selectedWeapons && selectedWeapons.length > 0 ? selectedWeapons : null,
        weapons_claimed: selectedWeapons && selectedWeapons.length > 0,
      })
      console.log('Sponsor subscription created')
    }

    // 4. Weapon request
    let weaponRequestId: string | null = null
    if (shopPlan.has_permanent_weapons && selectedWeapons && selectedWeapons.length > 0) {
      const { data: weaponRequest } = await supabaseAdmin
        .from('weapon_requests')
        .insert([{
          user_id: user.id,
          purchase_id: purchase.id,
          shop_plan_id: shopPlanId,
          weapon_count: shopPlan.weapon_count,
          weapons_selected: selectedWeapons,
          status: 'pending',
        }])
        .select()
        .single()
      weaponRequestId = weaponRequest?.id || null
    }

    // 5. Send Telegram notification (SAME as webhook)
    const telegramBotToken = Deno.env.get('TELEGRAM_BOT_TOKEN')
    const telegramChatId = Deno.env.get('TELEGRAM_CHAT_ID')

    if (telegramBotToken && telegramChatId) {
      const date = new Date()
      const formattedDate = date.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric' })
      const formattedTime = date.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', second: '2-digit' })

      const currenciesInfo: string[] = []
      if (shopPlan.cash_amount > 0) currenciesInfo.push(`💵 Cash: ${shopPlan.cash_amount}`)
      if (shopPlan.crown_amount > 0) currenciesInfo.push(`👑 Crown: ${shopPlan.crown_amount}`)
      if (shopPlan.gp_amount > 0) currenciesInfo.push(`🪙 GP: ${shopPlan.gp_amount}`)

      // For sales group: only a simple note about weapons
      let weaponsNote = ''
      if (shopPlan.has_permanent_weapons && selectedWeapons && selectedWeapons.length > 0) {
        const permCount = selectedWeapons.filter((w: any) => !w.isTemporary).length
        const tempCount = selectedWeapons.filter((w: any) => w.isTemporary).length
        weaponsNote = `\n🔫 *Armas:* ${permCount} permanentes + ${tempCount} temporárias - Ver grupo de armas\n`
      }

      let pinsSection = ''
      if (assignedPinsDetails.length > 0) {
        const pinsList = assignedPinsDetails.map((p) => `  • ${p.currencyType}: \`${p.pinCode}\``).join('\n')
        pinsSection = `\n🔑 *PINs Atribuídos:*\n${pinsList}\n`
      }

      // 5b. Process first purchase bonus BEFORE sending notification
      let bonusSection = ''
      if (testWithBonus && playerNick && playerNick !== 'Não informado') {
        console.log('Processing first purchase bonus for GM test. Nick:', playerNick)

        const { data: existingBonusByNick } = await supabaseAdmin
          .from('bonus_logs')
          .select('id')
          .eq('nick', playerNick)
          .eq('action', 'granted')
          .limit(1)

        if (existingBonusByNick && existingBonusByNick.length > 0) {
          console.log('GM test override: nick already had bonus, granting again for test')
          await supabaseAdmin.from('bonus_logs').insert({
            user_id: user.id,
            nick: playerNick,
            purchase_id: purchase.id,
            action: 'gm_override_nick_used',
            details: `Teste GM: nick "${playerNick}" já tinha bônus, override aplicado para validação`,
          })
        }

        const { data: availableBonusPin } = await supabaseAdmin
          .from('registration_bonus_pins')
          .select('*')
          .eq('is_assigned', false)
          .limit(1)

        if (!availableBonusPin || availableBonusPin.length === 0) {
          console.log('No bonus PINs available')
          await supabaseAdmin.from('bonus_logs').insert({
            user_id: user.id,
            nick: playerNick,
            purchase_id: purchase.id,
            action: 'blocked_no_pins',
            details: 'Sem PINs de bônus disponíveis (teste GM)',
          })
        } else {
          const pin = availableBonusPin[0]

          const { error: assignBonusPinError } = await supabaseAdmin
            .from('registration_bonus_pins')
            .update({
              is_assigned: true,
              assigned_to: user.id,
              assigned_at: new Date().toISOString(),
            })
            .eq('id', pin.id)
            .eq('is_assigned', false)

          if (assignBonusPinError) {
            console.error('Error assigning bonus PIN:', assignBonusPinError)
          } else {
            const { data: existingUserBonus } = await supabaseAdmin
              .from('user_registration_bonus')
              .select('id')
              .eq('user_id', user.id)
              .maybeSingle()

            if (existingUserBonus?.id) {
              await supabaseAdmin
                .from('user_registration_bonus')
                .update({ pin_id: pin.id, nick: playerNick, claimed_at: new Date().toISOString() })
                .eq('user_id', user.id)
            } else {
              await supabaseAdmin
                .from('user_registration_bonus')
                .insert({ user_id: user.id, pin_id: pin.id, nick: playerNick, claimed_at: new Date().toISOString() })
            }

            await supabaseAdmin.from('bonus_logs').insert({
              user_id: user.id,
              nick: playerNick,
              purchase_id: purchase.id,
              bonus_pin_id: pin.id,
              bonus_pin_code: pin.pin_code,
              action: 'granted',
              details: `Bônus 30k concedido na primeira compra (teste GM). PIN: ${pin.pin_code}`,
            })

            assignedPinsDetails.push({ pinCode: pin.pin_code, currencyType: 'BONUS 30K' })
            bonusSection = `\n🎁 *Bônus 1ª Compra:* ✅ Concedido\n🔑 PIN Bônus: \`${pin.pin_code}\`\n`
            console.log('First purchase bonus granted. PIN:', pin.pin_code)
          }
        }
      }

      // Rebuild pinsSection after bonus may have been added
      let finalPinsSection = ''
      if (assignedPinsDetails.length > 0) {
        const pinsList = assignedPinsDetails.map((p) => `  • ${p.currencyType}: \`${p.pinCode}\``).join('\n')
        finalPinsSection = `\n🔑 *PINs Atribuídos:*\n${pinsList}\n`
      }

      const message = `
🎮 *COMPRA DE TESTE (GM)* 🧪

📦 *Produto:* ${shopPlan.name}
💰 *Valor:* R$ 0,00 (teste)

🎁 *Conteúdo do Pacote:*
${currenciesInfo.length > 0 ? currenciesInfo.join('\n') : 'Sem moedas'}
${finalPinsSection}${weaponsNote}${bonusSection}
👤 *Nick:* ${playerNick}
📧 *Email:* ${playerEmail}
🧪 Teste Admin

📅 *Data:* ${formattedDate}
⏰ *Hora:* ${formattedTime}
      `.trim()

      const telegramPayload: Record<string, unknown> = {
        chat_id: telegramChatId,
        text: message,
        parse_mode: 'Markdown',
      }

      // NO button in sales group - weapons go to separate group

      try {
        const telegramResponse = await fetch(`https://api.telegram.org/bot${telegramBotToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(telegramPayload),
        })
        const responseData = await telegramResponse.json()
        if (!telegramResponse.ok) {
          console.error('Telegram error:', responseData)
        } else {
          console.log('Telegram notification sent')
        }
      } catch (tgErr) {
        console.error('Telegram error:', tgErr)
      }

      // Send WEAPON details to WEAPONS GROUP (separate message with button)
      if (shopPlan.has_permanent_weapons && selectedWeapons && selectedWeapons.length > 0 && weaponRequestId) {
        const weaponsChatId = Deno.env.get('TELEGRAM_WEAPONS_CHAT_ID')?.trim()
        if (weaponsChatId) {
          const permanentWeapons = selectedWeapons.filter((w: any) => !w.isTemporary)
          const temporaryWeapons = selectedWeapons.filter((w: any) => w.isTemporary)

          const formatWeapons = (weapons: any[]) =>
            weapons
              .map((w: any, i: number) => {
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
🔫 *PEDIDO DE ARMAS (TESTE GM)* 🔫

📦 *Produto:* ${shopPlan.name}
👤 *Nick:* ${playerNick}

${permanentSection}${temporarySection}

📅 *Data:* ${formattedDate}
⏰ *Hora:* ${formattedTime}
          `.trim()

          try {
            const weaponResponse = await fetch(`https://api.telegram.org/bot${telegramBotToken}/sendMessage`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                chat_id: weaponsChatId,
                text: weaponMessage,
                parse_mode: 'Markdown',
                reply_markup: {
                  inline_keyboard: [[{
                    text: '✅ Confirmar Entrega das Armas',
                    callback_data: `confirm_delivery:${weaponRequestId}`
                  }]]
                }
              }),
            })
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
          console.log('TELEGRAM_WEAPONS_CHAT_ID not configured')
        }
      }
    }

    // 7. Auto-activate PINs - ALWAYS for GM test (includes bonus when granted)
    if (assignedPinsDetails.length > 0 && playerNick && playerNick !== 'Não informado') {
      console.log('Activating PINs for GM test purchase. Nick:', playerNick)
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
          if (item.key === 'game_server_url' && item.value) gameServerUrl = item.value
          if (item.key === 'game_server_token' && item.value) gameServerToken = item.value
          if (item.key === 'game_server_activation_enabled' && item.value === 'true') gameServerEnabled = true
          if (item.key === 'telegram_activate_bot_token' && item.value) activateBotToken = item.value
          if (item.key === 'telegram_activate_chat_id' && item.value) activateChatId = item.value
        })

        if (!activateBotToken) activateBotToken = Deno.env.get('TELEGRAM_ACTIVATE_BOT_TOKEN') || ''
        if (!activateChatId) activateChatId = Deno.env.get('TELEGRAM_ACTIVATE_CHAT_ID') || ''
        if (!gameServerToken) gameServerToken = Deno.env.get('GAME_SERVER_TOKEN') || ''

        const hasGameServer = gameServerEnabled && gameServerUrl
        const hasBotAPI = activateBotToken && activateChatId

        if (hasGameServer) {
          console.log('Using Game Server HTTP API for activation:', gameServerUrl)
          for (const pin of assignedPinsDetails) {
            try {
              console.log(`Sending HTTP activation for PIN: ${pin.pinCode}`)
              const command = `/activatepin ${playerNick} ${pin.pinCode}`
              const httpResponse = await fetch(gameServerUrl, {
                method: 'POST',
                headers: buildActivationHeaders(gameServerToken),
                body: buildActivationBody(command, playerNick, pin.pinCode, gameServerToken),
              })

              if (httpResponse.ok) {
                console.log('Game server activation succeeded for PIN:', pin.pinCode)
              } else {
                const errorText = await httpResponse.text()
                console.error(`Game server activation failed for PIN ${pin.pinCode}: HTTP ${httpResponse.status} - ${errorText}`)

                if (hasBotAPI) {
                  console.log('Falling back to Bot API for PIN:', pin.pinCode)
                  const command = `/activatepin ${playerNick} ${pin.pinCode}`
                  await fetch(`https://api.telegram.org/bot${activateBotToken}/sendMessage`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ chat_id: activateChatId, text: command }),
                  })
                }
              }
            } catch (httpErr) {
              console.error('HTTP activation error for PIN:', pin.pinCode, httpErr)
              if (hasBotAPI) {
                const command = `/activatepin ${playerNick} ${pin.pinCode}`
                await fetch(`https://api.telegram.org/bot${activateBotToken}/sendMessage`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ chat_id: activateChatId, text: command }),
                })
              }
            }
          }
        } else if (hasBotAPI) {
          console.log('Using Bot API for activation')
          for (const pin of assignedPinsDetails) {
            const command = `/activatepin ${playerNick} ${pin.pinCode}`
            console.log('Sending activate command:', command)
            const activateResponse = await fetch(`https://api.telegram.org/bot${activateBotToken}/sendMessage`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ chat_id: activateChatId, text: command }),
            })
            const activateResult = await activateResponse.json()
            if (!activateResponse.ok) {
              console.error('Failed to send activate command:', activateResult)
            } else {
              console.log('Activate command sent for PIN:', pin.pinCode)
            }
          }
        } else {
          console.log('No activation method configured')
        }
      } catch (activateError) {
        console.error('Error during auto-activation:', activateError)
      }
    }

    // Return result
    return new Response(JSON.stringify({
      success: true,
      purchaseId: purchase.id,
      assignedPins: assignedPinsDetails,
      message: `Compra de teste realizada com sucesso para ${playerNick}!`
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })

  } catch (error: unknown) {
    console.error('Error in gm-test-purchase:', error)
    return new Response(JSON.stringify({ error: String(error) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
