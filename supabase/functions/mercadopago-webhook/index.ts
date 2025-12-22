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
        .single()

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

      // Find the purchase by payment_id or external_reference
      let purchase = null;

      // First try to find by payment_id (for PIX payments)
      const { data: pixPurchase, error: pixError } = await supabaseAdmin
        .from('purchases')
        .select('*, shop_plans(*)')
        .eq('payment_id', String(paymentId))
        .single()

      if (!pixError && pixPurchase) {
        purchase = pixPurchase;
      } else {
        // For card payments, try to find by external_reference (user_id|shop_plan_id)
        const externalRef = paymentData.external_reference;
        if (externalRef) {
          const [userId, shopPlanId] = externalRef.split('|');
          if (userId && shopPlanId) {
            // Find the most recent pending purchase for this user and plan
            const { data: cardPurchase, error: cardError } = await supabaseAdmin
              .from('purchases')
              .select('*, shop_plans(*)')
              .eq('user_id', userId)
              .eq('shop_plan_id', shopPlanId)
              .eq('payment_status', 'pending')
              .order('created_at', { ascending: false })
              .limit(1)
              .single()

            if (!cardError && cardPurchase) {
              purchase = cardPurchase;
              // Update the purchase with the actual payment ID
              await supabaseAdmin
                .from('purchases')
                .update({ payment_id: String(paymentId) })
                .eq('id', cardPurchase.id);
            }
          }
        }
      }

      if (!purchase) {
        console.log('Purchase not found for payment:', paymentId)
        return new Response('OK', { status: 200, headers: corsHeaders })
      }

      // If payment is approved and purchase not yet completed
      if (paymentData.status === 'approved' && purchase.payment_status !== 'approved') {
        console.log('Payment approved, assigning PIN(s)...')

        const shopPlan = purchase.shop_plans;
        console.log(`Plan: ${shopPlan.name}, cash: ${shopPlan.cash_amount}, crown: ${shopPlan.crown_amount}, gp: ${shopPlan.gp_amount}`);

        // Determine which currency types the plan has
        const currenciesToAssign: string[] = [];
        if (shopPlan.cash_amount > 0) currenciesToAssign.push('CASH');
        if (shopPlan.crown_amount > 0) currenciesToAssign.push('CROWN');
        if (shopPlan.gp_amount > 0) currenciesToAssign.push('GP');

        console.log('Currencies to assign:', currenciesToAssign);

        const assignedPins: string[] = [];

        for (const currencyType of currenciesToAssign) {
          const { data: availablePin, error: pinError } = await supabaseAdmin
            .from('cash_pins')
            .select('*')
            .eq('shop_plan_id', purchase.shop_plan_id)
            .eq('currency_type', currencyType)
            .eq('is_used', false)
            .limit(1)

          if (pinError || !availablePin || availablePin.length === 0) {
            console.error(`No available ${currencyType} PIN for plan ${purchase.shop_plan_id}`);
            continue;
          }

          const selectedPin = availablePin[0];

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
          console.log(`Assigned ${currencyType} PIN: ${selectedPin.id}`);
        }

        if (assignedPins.length === 0) {
          // No PINs were assigned
          await supabaseAdmin
            .from('purchases')
            .update({ 
              payment_status: 'error_no_pins',
              updated_at: new Date().toISOString()
            })
            .eq('id', purchase.id)
          return new Response('OK', { status: 200, headers: corsHeaders })
        }

        // Update purchase with approved status and first PIN (for backward compatibility)
        const { error: updatePurchaseError } = await supabaseAdmin
          .from('purchases')
          .update({
            payment_status: 'approved',
            cash_pin_id: assignedPins[0], // Keep first PIN for backward compatibility
            updated_at: new Date().toISOString(),
          })
          .eq('id', purchase.id)

        if (updatePurchaseError) {
          console.error('Error updating purchase:', updatePurchaseError)
        }

        console.log(`Purchase completed with ${assignedPins.length} PIN(s)`);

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