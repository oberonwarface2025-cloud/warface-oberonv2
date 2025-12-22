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

    const { shopPlanId } = await req.json()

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
    const { data: mpSetting, error: mpSettingError } = await supabaseAdmin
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
    
    const paymentData = {
      transaction_amount: Number(shopPlan.price),
      description: `${shopPlan.name} - ${descParts.join(' + ')}`,
      payment_method_id: 'pix',
      payer: {
        email: user.email,
      },
      notification_url: `${Deno.env.get('SUPABASE_URL')}/functions/v1/mercadopago-webhook`,
    }

    console.log('Creating PIX payment:', paymentData)

    const mpResponse = await fetch('https://api.mercadopago.com/v1/payments', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${mpAccessToken}`,
        'X-Idempotency-Key': `${user.id}-${shopPlanId}-${Date.now()}`,
      },
      body: JSON.stringify(paymentData),
    })

    const mpData = await mpResponse.json()

    if (!mpResponse.ok) {
      console.error('Mercado Pago error:', mpData)
      return new Response(
        JSON.stringify({ error: 'Failed to create payment', details: mpData }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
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
        qr_code: mpData.point_of_interaction?.transaction_data?.qr_code,
        qr_code_base64: mpData.point_of_interaction?.transaction_data?.qr_code_base64,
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
        paymentId: mpData.id,
        qrCode: mpData.point_of_interaction?.transaction_data?.qr_code,
        qrCodeBase64: mpData.point_of_interaction?.transaction_data?.qr_code_base64,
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