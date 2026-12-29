import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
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

    // Get user claims from token (compatible with signing keys)
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const token = authHeader.replace('Bearer ', '')
    const supabaseAuth = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: { headers: { Authorization: authHeader } },
        auth: { autoRefreshToken: false, persistSession: false },
      }
    )

    let userId: string | null = null
    let userEmail: string | undefined

    // 1) Try JWT claims validation (new signing-keys flow)
    const { data: claimsData, error: claimsError } = await supabaseAuth.auth.getClaims(token)
    if (!claimsError && claimsData?.claims?.sub) {
      userId = claimsData.claims.sub
      userEmail = claimsData.claims.email as string | undefined
    } else {
      console.warn('getClaims failed, falling back to getUser')

      // 2) Fallback: resolve user from token
      const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token)
      if (!userError && userData?.user?.id) {
        userId = userData.user.id
        userEmail = userData.user.email
      }
    }

    if (!userId) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const user = {
      id: userId,
      email: userEmail,
    }

    const body = await req.json()
    
    // Handle migration order
    if (body.migrationOrder) {
      const { nick, weaponCount, ribbonCount, totalPrice, pistolCount, knifeCount, planType } = body
      
      if (!nick || totalPrice <= 0) {
        return new Response(
          JSON.stringify({ error: 'Dados inválidos para migração' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      const { data: mpSetting } = await supabaseAdmin
        .from('site_settings')
        .select('value')
        .eq('key', 'mercadopago_access_token')
        .single()

      const mpAccessToken = String(mpSetting?.value || Deno.env.get('MERCADOPAGO_ACCESS_TOKEN') || '').trim().replace(/^['\"]|['\"]$/g, '')
      if (!mpAccessToken) {
        return new Response(
          JSON.stringify({ error: 'Payment gateway not configured' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Create migration order
      const { data: order, error: orderError } = await supabaseAdmin
        .from('migration_orders')
        .insert({
          user_id: user.id,
          nick,
          weapon_count: weaponCount || 0,
          ribbon_count: ribbonCount || 0,
          pistol_count: pistolCount || 0,
          knife_count: knifeCount || 0,
          plan_type: planType || 'general',
          total_price: totalPrice,
        })
        .select()
        .single()

      if (orderError) {
        return new Response(
          JSON.stringify({ error: 'Erro ao criar pedido: ' + orderError.message }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Create MercadoPago PIX payment
      const mpResponse = await fetch('https://api.mercadopago.com/v1/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${mpAccessToken}`,
          'X-Idempotency-Key': order.id,
        },
        body: JSON.stringify({
          transaction_amount: Number(totalPrice),
          description: `Migração de Conta - ${nick} (${weaponCount} armas, ${ribbonCount} fitas)`,
          payment_method_id: 'pix',
          payer: { email: user.email || 'customer@email.com' },
          external_reference: `migration_${order.id}`,
        }),
      })

      const mpData = await mpResponse.json()

      if (!mpResponse.ok) {
        return new Response(
          JSON.stringify({ error: 'Erro no gateway de pagamento' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Update order with payment info
      await supabaseAdmin
        .from('migration_orders')
        .update({
          payment_id: String(mpData.id),
          qr_code: mpData.point_of_interaction?.transaction_data?.qr_code || '',
          qr_code_base64: mpData.point_of_interaction?.transaction_data?.qr_code_base64 || '',
        })
        .eq('id', order.id)

      return new Response(
        JSON.stringify({
          order_id: order.id,
          qr_code: mpData.point_of_interaction?.transaction_data?.qr_code,
          qr_code_base64: mpData.point_of_interaction?.transaction_data?.qr_code_base64,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { shopPlanId, couponCode, selectedWeapons, quantity = 1, loyaltyMode = false } = body

    if (!shopPlanId) {
      return new Response(
        JSON.stringify({ error: 'Shop plan ID is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const purchaseQuantity = Math.min(Math.max(1, quantity), 10) // Limit 1-10

    // Get shop plan details
    const { data: shopPlan, error: planError } = await supabaseAdmin
      .from('shop_plans')
      .select('*')
      .eq('id', shopPlanId)
      .single()

    if (planError || !shopPlan) {
      return new Response(
        JSON.stringify({ error: 'Shop plan not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Validate and apply coupon discount
    let discountPercent = 0
    let appliedCouponId: string | null = null
    
    if (couponCode) {
      const { data: coupon, error: couponError } = await supabaseAdmin
        .from('discount_coupons')
        .select('*')
        .eq('code', couponCode.toUpperCase())
        .eq('is_active', true)
        .single()

      if (couponError || !coupon) {
        return new Response(
          JSON.stringify({ error: 'Cupom inválido ou não encontrado' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      if (coupon.used_count >= coupon.quantity) {
        return new Response(
          JSON.stringify({ error: 'Este cupom já foi totalmente utilizado' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Validate minimum price
      if (coupon.min_price && coupon.min_price > 0 && Number(shopPlan.price) < coupon.min_price) {
        return new Response(
          JSON.stringify({ error: `Este cupom só é válido para compras a partir de R$ ${Number(coupon.min_price).toFixed(2)}` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      discountPercent = coupon.discount_percent
      appliedCouponId = coupon.id
      console.log(`Applying coupon ${couponCode}: ${discountPercent}% discount`)
    }

    // Calculate final price based on plan type and loyalty mode
    let originalPrice: number
    
    if (shopPlan.plan_type === 'sponsor') {
      if (loyaltyMode) {
        // Loyalty: activation + (months-1) * renewal, minus loyalty discount
        const activationPrice = Number(shopPlan.activation_price || shopPlan.price)
        const renewalPrice = Number(shopPlan.price)
        const months = Number(shopPlan.loyalty_months || 12)
        const totalBeforeDiscount = activationPrice + (renewalPrice * (months - 1))
        const loyaltyDiscount = Number(shopPlan.loyalty_discount_percent || 0)
        originalPrice = totalBeforeDiscount - (totalBeforeDiscount * loyaltyDiscount / 100)
      } else {
        // First purchase uses activation price
        originalPrice = Number(shopPlan.activation_price || shopPlan.price)
      }
    } else {
      originalPrice = Number(shopPlan.price)
    }
    
    const discountAmount = (originalPrice * discountPercent) / 100
    const pricePerUnit = Math.max(originalPrice - discountAmount, 0.01)
    const finalPrice = pricePerUnit * purchaseQuantity

    console.log(`Price calculation: Original=${originalPrice}, Discount=${discountPercent}%, PricePerUnit=${pricePerUnit}, Quantity=${purchaseQuantity}, Final=${finalPrice}, LoyaltyMode=${loyaltyMode}`)

    // Check if this is a weapon-only plan (no currencies needed)
    const isWeaponOnlyPlan = shopPlan.plan_type?.startsWith('weapon_') || shopPlan.has_permanent_weapons

    // Determine which currency types the plan needs (only for non-weapon plans)
    const requiredCurrencies: string[] = [];
    if (!isWeaponOnlyPlan) {
      if (shopPlan.cash_amount > 0) requiredCurrencies.push('CASH');
      if (shopPlan.crown_amount > 0) requiredCurrencies.push('CROWN');
      if (shopPlan.gp_amount > 0) requiredCurrencies.push('GP');

      // Check if there are enough available PINs for each required currency (multiplied by quantity)
      for (const currency of requiredCurrencies) {
        const { data: availablePins, error: pinsError } = await supabaseAdmin
          .from('cash_pins')
          .select('id')
          .eq('shop_plan_id', shopPlanId)
          .eq('currency_type', currency)
          .eq('is_used', false)
          .limit(purchaseQuantity)

        if (pinsError || !availablePins || availablePins.length < purchaseQuantity) {
          return new Response(
            JSON.stringify({ error: `Not enough ${currency} PINs available for ${purchaseQuantity} packages` }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          )
        }
      }
    } else {
      console.log('Weapon plan detected - skipping PIN check')
    }

    // Get Mercado Pago access token from database
    const { data: mpSetting, error: mpSettingError } = await supabaseAdmin
      .from('site_settings')
      .select('value')
      .eq('key', 'mercadopago_access_token')
      .single()

    const mpAccessToken = String(mpSetting?.value || Deno.env.get('MERCADOPAGO_ACCESS_TOKEN') || '').trim().replace(/^['\"]|['\"]$/g, '')
    
    if (!mpAccessToken) {
      return new Response(
        JSON.stringify({ error: 'Mercado Pago access token not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Build description based on currencies and quantity
    const descParts: string[] = [];
    if (shopPlan.cash_amount > 0) descParts.push(`${shopPlan.cash_amount * purchaseQuantity} Cash`);
    if (shopPlan.crown_amount > 0) descParts.push(`${shopPlan.crown_amount * purchaseQuantity} Crown`);
    if (shopPlan.gp_amount > 0) descParts.push(`${shopPlan.gp_amount * purchaseQuantity} GP`);
    
    const quantityText = purchaseQuantity > 1 ? ` (${purchaseQuantity}x)` : ''
    const description = discountPercent > 0 
      ? `${shopPlan.name}${quantityText} - ${descParts.join(' + ')} (${discountPercent}% OFF)`
      : `${shopPlan.name}${quantityText} - ${descParts.join(' + ')}`
    
    const paymentData = {
      transaction_amount: Number(finalPrice.toFixed(2)),
      description,
      payment_method_id: 'pix',
      payer: {
        email: user.email,
      },
      external_reference: JSON.stringify({
        userId: user.id,
        shopPlanId,
        couponId: appliedCouponId,
        quantity: purchaseQuantity
      }),
      notification_url: `${Deno.env.get('SUPABASE_URL')}/functions/v1/mercadopago-webhook`,
    }

    console.log('Creating PIX payment:', paymentData)

    if (!user.email) {
      return new Response(
        JSON.stringify({ error: 'A conta autenticada não possui e-mail válido para o pagamento Pix.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const mpResponse = await fetch('https://api.mercadopago.com/v1/payments', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${String(mpAccessToken).trim()}`,
        'X-Idempotency-Key': crypto.randomUUID(),
      },
      body: JSON.stringify(paymentData),
    })

    const mpResponseText = await mpResponse.text()
    let mpData: any
    try {
      mpData = mpResponseText ? JSON.parse(mpResponseText) : {}
    } catch {
      console.error('Mercado Pago returned a non-JSON response:', mpResponse.status)
      return new Response(
        JSON.stringify({ error: 'O Mercado Pago retornou uma resposta inválida.', gateway_status: mpResponse.status }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (!mpResponse.ok) {
      // Keep gateway details in server logs; return a useful, sanitized diagnostic to the client.
      console.error('Mercado Pago PIX creation failed:', {
        status: mpResponse.status,
        message: mpData?.message,
        cause: mpData?.cause,
        error: mpData?.error,
      })
      return new Response(
        JSON.stringify({
          error: 'O Mercado Pago recusou a criação do Pix.',
          gateway_status: mpResponse.status,
          gateway_message: mpData?.message || mpData?.error || 'Erro não informado pelo gateway',
          gateway_cause: Array.isArray(mpData?.cause) ? mpData.cause : [],
        }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const transactionData = mpData?.point_of_interaction?.transaction_data
    const qrCode = transactionData?.qr_code
    const qrCodeBase64 = transactionData?.qr_code_base64

    if (!mpData?.id || !qrCode || !qrCodeBase64) {
      console.error('Mercado Pago PIX response missing QR data:', {
        paymentId: mpData?.id,
        hasQrCode: Boolean(qrCode),
        hasQrCodeBase64: Boolean(qrCodeBase64),
        status: mpData?.status,
      })
      return new Response(
        JSON.stringify({ error: 'O Mercado Pago não retornou os dados completos do QR Code Pix. Nenhuma compra foi liberada.' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('PIX payment created:', mpData.id)

    // Create purchase record
    const { data: purchase, error: purchaseError } = await supabaseAdmin
      .from('purchases')
      .insert({
        user_id: user.id,
        shop_plan_id: shopPlanId,
        payment_id: String(mpData.id),
        payment_status: 'pending',
        qr_code: qrCode,
        qr_code_base64: qrCodeBase64,
        price_paid: Number(finalPrice.toFixed(2)),
      })
      .select()
      .single()

    if (purchaseError) {
      console.error('Error creating purchase:', purchaseError)
      return new Response(
        JSON.stringify({ error: 'Não foi possível salvar a compra após criar o pagamento. Verifique os logs do Supabase.', stage: 'save_purchase', database_code: purchaseError.code || null, database_message: purchaseError.message || null }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // If plan has permanent weapons and weapons were selected, save weapon request
    if (shopPlan.has_permanent_weapons && selectedWeapons && selectedWeapons.length > 0) {
      const { error: weaponError } = await supabaseAdmin
        .from('weapon_requests')
        .insert({
          user_id: user.id,
          purchase_id: purchase.id,
          shop_plan_id: shopPlanId,
          weapon_count: shopPlan.weapon_count,
          weapons_selected: selectedWeapons,
          status: 'pending'
        })
      
      if (weaponError) {
        console.error('Error saving weapon request:', weaponError)
      } else {
        console.log('Weapon request saved:', selectedWeapons.length, 'weapons')
      }
    }

    // Increment coupon usage if applied
    if (appliedCouponId) {
      // Get current usage and increment
      const { data: currentCoupon } = await supabaseAdmin
        .from('discount_coupons')
        .select('used_count')
        .eq('id', appliedCouponId)
        .single()

      if (currentCoupon) {
        await supabaseAdmin
          .from('discount_coupons')
          .update({ 
            used_count: currentCoupon.used_count + 1, 
            updated_at: new Date().toISOString() 
          })
          .eq('id', appliedCouponId)
        
        console.log(`Coupon ${appliedCouponId} usage incremented to ${currentCoupon.used_count + 1}`)
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        purchaseId: purchase.id,
        paymentId: mpData.id,
        qrCode,
        qrCodeBase64,
        expirationDate: mpData.date_of_expiration,
      }),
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