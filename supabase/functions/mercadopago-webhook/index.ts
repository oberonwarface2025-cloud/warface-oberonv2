import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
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
  selectedWeapons: Array<{ name: string; category: string; order_index?: number | null }> | null
  assignedPins: Array<{ pinCode: string; currencyType: string }> | null
  weaponRequestId?: string | null
}) {
  const telegramBotToken = Deno.env.get('TELEGRAM_BOT_TOKEN')
  const telegramChatId = Deno.env.get('TELEGRAM_CHAT_ID')

  if (!telegramBotToken || !telegramChatId) {
    console.log('Telegram not configured, skipping notification')
    await logNotification(supabaseAdmin, purchaseId, 'failed', 'Telegram not configured', 'TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not set')
    return
  }

  try {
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

    // Build weapons info if applicable
    let weaponsSection = ''
    if (data.hasWeapons && data.selectedWeapons && data.selectedWeapons.length > 0) {
      const weaponsList = data.selectedWeapons
        .map((w, i) => {
          const positionLabel = w.order_index != null ? `(*${w.order_index}*) - ` : ''
          return `  ${i + 1}. ${positionLabel}${w.name} (${w.category})`
        })
        .join('\n')
      weaponsSection = `
🔫 *Armas Permanentes (${data.selectedWeapons.length}/${data.weaponCount}):*
${weaponsList}
`
    } else if (data.hasWeapons) {
      weaponsSection = `
🔫 *Armas Permanentes:* ${data.weaponCount} arma(s) - Aguardando seleção
`
    }

    // Build PINs info
    let pinsSection = ''
    if (data.assignedPins && data.assignedPins.length > 0) {
      const pinsList = data.assignedPins
        .map((p) => `  • ${p.currencyType}: \`${p.pinCode}\``)
        .join('\n')
      pinsSection = `
🔑 *PINs Atribuídos:*
${pinsList}
`
    }

    // Create message with emojis and formatting
    const message = `
🎮 *NOVA VENDA APROVADA!* 🎮

📦 *Produto:* ${data.planName}
💰 *Valor:* R$ ${data.price.toFixed(2)}

🎁 *Conteúdo do Pacote:*
${currenciesInfo.length > 0 ? currenciesInfo.join('\n') : 'Sem moedas'}
${pinsSection}${weaponsSection}
👤 *Nick:* ${data.playerNick}
📧 *Email:* ${data.playerEmail}
${paymentMethodDisplay}

📅 *Data:* ${formattedDate}
⏰ *Hora:* ${formattedTime}

✅ Pagamento confirmado com sucesso!
    `.trim()

    // Log pending notification
    await logNotification(supabaseAdmin, purchaseId, 'pending', message)

    // Prepare inline keyboard (only if there are weapons and a weaponRequestId)
    let replyMarkup = undefined
    if (data.hasWeapons && data.weaponRequestId) {
      replyMarkup = {
        inline_keyboard: [
          [
            {
              text: '✅ Confirmar Entrega das Armas',
              callback_data: `confirm_delivery:${data.weaponRequestId}`
            }
          ]
        ]
      }
      console.log('Adding confirmation button for weapon request:', data.weaponRequestId)
    }

    const telegramPayload: Record<string, unknown> = {
      chat_id: telegramChatId,
      text: message,
      parse_mode: 'Markdown',
    }

    if (replyMarkup) {
      telegramPayload.reply_markup = replyMarkup
    }

    const telegramResponse = await fetch(
      `https://api.telegram.org/bot${telegramBotToken}/sendMessage`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(telegramPayload),
      }
    )

    const responseData = await telegramResponse.json()

    if (!telegramResponse.ok) {
      console.error('Telegram API error:', responseData)
      await logNotification(supabaseAdmin, purchaseId, 'failed', message, JSON.stringify(responseData), responseData)
    } else {
      console.log('Telegram notification sent successfully with button:', !!replyMarkup)
      await logNotification(supabaseAdmin, purchaseId, 'success', message, undefined, responseData)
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

      const response = await fetch(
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
          
          // Try to parse as JSON first (new format)
          try {
            const parsed = JSON.parse(externalRef);
            userId = parsed.userId;
            shopPlanId = parsed.shopPlanId;
            quantity = parsed.quantity || 1;
          } catch {
            // Fallback to old pipe-separated format
            const parts = externalRef.split('|');
            userId = parts[0];
            shopPlanId = parts[1];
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
        const updateData: any = {
          payment_status: 'approved',
          updated_at: new Date().toISOString(),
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

        console.log(`Purchase completed. PINs: ${assignedPins.length}, Weapon plan: ${isWeaponOnlyPlan}`);

        // Fetch weapon request if plan has permanent weapons
        let selectedWeapons: Array<{ name: string; category: string }> | null = null;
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
              selectedWeapons = weaponRequest.weapons_selected as Array<{ name: string; category: string }>;
            }
            console.log('Found weapon request:', weaponRequestId, 'with weapons:', selectedWeapons?.length);
          }
        }

        const purchaseQuantity = (purchase as any)._quantity || 1;
        const planPrice = Number(shopPlan.price) * purchaseQuantity
        
        // Send Telegram notification for ALL sales
        const playerNick = userProfile?.nick || 'Não informado'
        const playerEmail = userProfile?.email || 'Não informado'
        
        const quantityLabel = purchaseQuantity > 1 ? ` (${purchaseQuantity}x)` : ''
        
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
          weaponRequestId: weaponRequestId
        })
        console.log('Telegram notification sent for purchase with weaponRequestId:', weaponRequestId, 'quantity:', purchaseQuantity)

        // Auto-activate PINs if plan has auto_activate enabled
        if (shopPlan.auto_activate && assignedPinsDetails.length > 0 && playerNick && playerNick !== 'Não informado') {
          console.log('Auto-activate enabled for plan:', shopPlan.name, 'Sending activation commands...')
          try {
            // Read activate bot credentials from database first, fallback to env vars
            const { data: activateSettings } = await supabaseAdmin
              .from('site_settings')
              .select('key, value')
              .in('key', ['telegram_activate_bot_token', 'telegram_activate_chat_id', 'telegram_activate_bot_username', 'telegram_mtproto_enabled'])

            let activateBotToken = ''
            let activateChatId = ''
            let activateBotUsername = ''
            let mtprotoEnabled = false
            activateSettings?.forEach((item: { key: string; value: string }) => {
              if (item.key === 'telegram_activate_bot_token' && item.value) activateBotToken = item.value
              if (item.key === 'telegram_activate_chat_id' && item.value) activateChatId = item.value
              if (item.key === 'telegram_activate_bot_username' && item.value) activateBotUsername = item.value
              if (item.key === 'telegram_mtproto_enabled' && item.value === 'true') mtprotoEnabled = true
            })
            if (!activateBotToken) activateBotToken = Deno.env.get('TELEGRAM_ACTIVATE_BOT_TOKEN') || ''
            if (!activateChatId) activateChatId = Deno.env.get('TELEGRAM_ACTIVATE_CHAT_ID') || ''

            // Check if MTProto is configured
            const hasMTProto = mtprotoEnabled && activateBotUsername &&
              Deno.env.get('TELEGRAM_API_ID') && Deno.env.get('TELEGRAM_API_HASH') && Deno.env.get('TELEGRAM_SESSION_STRING')

            if (hasMTProto) {
              // Use MTProto (Client API) - send as real user
              console.log('Using MTProto to send activation commands to bot:', activateBotUsername)
              try {
                const telegram = await import('https://esm.sh/telegram@2.26.22?target=deno')
                const sessions = await import('https://esm.sh/telegram@2.26.22/sessions?target=deno')
                const { TelegramClient } = telegram
                const { StringSession } = sessions

                const client = new TelegramClient(
                  new StringSession(Deno.env.get('TELEGRAM_SESSION_STRING')!),
                  parseInt(Deno.env.get('TELEGRAM_API_ID')!),
                  Deno.env.get('TELEGRAM_API_HASH')!,
                  { connectionRetries: 3 }
                )
                await client.connect()

                const target = activateBotUsername.startsWith('@') ? activateBotUsername : `@${activateBotUsername}`

                for (const pin of assignedPinsDetails) {
                  const command = `/activatepin ${playerNick} ${pin.pinCode}`
                  console.log('Sending activate command via MTProto:', command)
                  try {
                    await client.sendMessage(target, { message: command })
                    console.log('MTProto command sent successfully for PIN:', pin.pinCode)
                  } catch (sendErr) {
                    console.error('MTProto send failed for PIN:', pin.pinCode, sendErr)
                    // Fallback to Bot API for this PIN
                    if (activateBotToken && activateChatId) {
                      console.log('Falling back to Bot API for PIN:', pin.pinCode)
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
                }

                await client.disconnect()
              } catch (mtprotoError) {
                console.error('MTProto connection error, falling back to Bot API:', mtprotoError)
                // Full fallback to Bot API
                if (activateBotToken && activateChatId) {
                  for (const pin of assignedPinsDetails) {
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
                      console.error('Failed to send activate command (Bot API):', activateResult)
                    } else {
                      console.log('Activate command sent via Bot API for PIN:', pin.pinCode)
                    }
                  }
                }
              }
            } else if (activateBotToken && activateChatId) {
              // Legacy: Use Bot API
              console.log('Using Bot API for activation (MTProto not enabled)')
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
              console.log('Activate bot not configured, skipping auto-activation')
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
