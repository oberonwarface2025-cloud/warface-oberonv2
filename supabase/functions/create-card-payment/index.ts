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

    // Get user from token
    const authHeader = req.headers.get('Authorization')!
    const token = authHeader.replace('Bearer ', '')
    
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token)
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { shopPlanId, couponCode } = await req.json()

    if (!shopPlanId) {
      return new Response(
        JSON.stringify({ error: 'Shop plan ID is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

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

      discountPercent = coupon.discount_percent
      appliedCouponId = coupon.id
      console.log(`Applying coupon ${couponCode}: ${discountPercent}% discount`)
    }

    // Calculate final price with discount
    const originalPrice = Number(shopPlan.price)
    const discountAmount = (originalPrice * discountPercent) / 100
    const finalPrice = Math.max(originalPrice - discountAmount, 0.01)

    console.log(`Price calculation: Original=${originalPrice}, Discount=${discountPercent}%, Final=${finalPrice}`)

    // Determine which currency types the plan needs
    const requiredCurrencies: string[] = [];
    if (shopPlan.cash_amount > 0) requiredCurrencies.push('CASH');
    if (shopPlan.crown_amount > 0) requiredCurrencies.push('CROWN');
    if (shopPlan.gp_amount > 0) requiredCurrencies.push('GP');

    // Check if there are available PINs for each required currency
    for (const currency of requiredCurrencies) {
      const { data: availablePins, error: pinsError } = await supabaseAdmin
        .from('cash_pins')
        .select('id')
        .eq('shop_plan_id', shopPlanId)
        .eq('currency_type', currency)
        .eq('is_used', false)
        .limit(1)

      if (pinsError || !availablePins || availablePins.length === 0) {
        return new Response(
          JSON.stringify({ error: `No ${currency} PINs available for this package` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
    }

    // Get Mercado Pago access token from database
    const { data: mpSetting } = await supabaseAdmin
      .from('site_settings')
      .select('value')
      .eq('key', 'mercadopago_access_token')
      .single()

    const mpAccessToken = mpSetting?.value || Deno.env.get('MERCADOPAGO_ACCESS_TOKEN')
    
    if (!mpAccessToken) {
      return new Response(
        JSON.stringify({ error: 'Mercado Pago access token not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Build description based on currencies
    const descParts: string[] = [];
    if (shopPlan.cash_amount > 0) descParts.push(`${shopPlan.cash_amount} Cash`);
    if (shopPlan.crown_amount > 0) descParts.push(`${shopPlan.crown_amount} Crown`);
    if (shopPlan.gp_amount > 0) descParts.push(`${shopPlan.gp_amount} GP`);

    const itemTitle = discountPercent > 0 
      ? `${shopPlan.name} - ${descParts.join(' + ')} (${discountPercent}% OFF)`
      : `${shopPlan.name} - ${descParts.join(' + ')}`

    // Create a preference for credit card checkout
    const preferenceData = {
      items: [
        {
          id: shopPlanId,
          title: itemTitle,
          description: shopPlan.description || `Pacote de ${descParts.join(' + ')}`,
          quantity: 1,
          currency_id: 'BRL',
          unit_price: Number(finalPrice.toFixed(2)),
        }
      ],
      payer: {
        email: user.email,
      },
      external_reference: appliedCouponId 
        ? `${user.id}|${shopPlanId}|${appliedCouponId}` 
        : `${user.id}|${shopPlanId}`,
      notification_url: `${Deno.env.get('SUPABASE_URL')}/functions/v1/mercadopago-webhook`,
      back_urls: {
        success: `${Deno.env.get('SUPABASE_URL')?.replace('supabase.co', 'lovable.app').replace(/^https:\/\/[^.]+\./, 'https://')}/my-purchases`,
        failure: `${Deno.env.get('SUPABASE_URL')?.replace('supabase.co', 'lovable.app').replace(/^https:\/\/[^.]+\./, 'https://')}/shop`,
        pending: `${Deno.env.get('SUPABASE_URL')?.replace('supabase.co', 'lovable.app').replace(/^https:\/\/[^.]+\./, 'https://')}/my-purchases`,
      },
      auto_return: 'approved',
      payment_methods: {
        excluded_payment_types: [
          { id: 'ticket' },
          { id: 'atm' },
        ],
        installments: 12,
      },
    }

    console.log('Creating card preference:', preferenceData)

    const mpResponse = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${mpAccessToken}`,
      },
      body: JSON.stringify(preferenceData),
    })

    const mpData = await mpResponse.json()

    if (!mpResponse.ok) {
      console.error('Mercado Pago error:', mpData)
      return new Response(
        JSON.stringify({ error: 'Failed to create payment preference', details: mpData }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('Card preference created:', mpData.id)

    // Create purchase record with preference ID
    const { data: purchase, error: purchaseError } = await supabaseAdmin
      .from('purchases')
      .insert({
        user_id: user.id,
        shop_plan_id: shopPlanId,
        payment_id: mpData.id, // Preference ID (will be updated to payment ID when payment is made)
        payment_status: 'pending',
      })
      .select()
      .single()

    if (purchaseError) {
      console.error('Error creating purchase:', purchaseError)
      return new Response(
        JSON.stringify({ error: 'Failed to create purchase record' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    return new Response(
      JSON.stringify({
        success: true,
        purchaseId: purchase.id,
        preferenceId: mpData.id,
        checkoutUrl: mpData.init_point,
        sandboxUrl: mpData.sandbox_init_point,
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