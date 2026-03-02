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
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Check if this is a forced test
    let isForceTest = false
    try {
      const body = await req.json()
      isForceTest = body?.forceTest === true
    } catch {
      // No body, proceed normally
    }

    const LOW_STOCK_THRESHOLD = 3

    const { data: shopPlans, error: plansError } = await supabaseAdmin
      .from('shop_plans')
      .select('id, name, cash_amount, crown_amount, gp_amount, plan_type, has_permanent_weapons')
      .eq('is_active', true)

    if (plansError || !shopPlans) {
      throw new Error(`Error fetching shop plans: ${plansError?.message}`)
    }

    const lowStockAlerts: string[] = []

    for (const plan of shopPlans) {
      const isWeaponOnlyPlan = plan.plan_type?.startsWith('weapon_') || 
        (plan.has_permanent_weapons && plan.cash_amount === 0 && plan.crown_amount === 0 && plan.gp_amount === 0)
      
      if (isWeaponOnlyPlan) continue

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

        if (countError) continue

        if (count !== null && count <= LOW_STOCK_THRESHOLD) {
          lowStockAlerts.push(`⚠️ *${plan.name}* - ${currencyType}: ${count} PINs restantes`)
        }
      }
    }

    // If force test, add fake alerts
    if (isForceTest && lowStockAlerts.length === 0) {
      lowStockAlerts.push('⚠️ *Pacote Teste* - CASH: 2 PINs restantes')
      lowStockAlerts.push('⚠️ *Pacote Diamante* - CROWN: 1 PINs restantes')
    }

    if (lowStockAlerts.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: 'Todos os pacotes estão com estoque suficiente!', alerts: [] }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Create stock alert record
    const { data: alertRecord, error: insertError } = await supabaseAdmin
      .from('stock_alerts')
      .insert({ alerts: lowStockAlerts, status: 'pending' })
      .select('id')
      .single()

    if (insertError) {
      console.error('Error creating stock alert record:', insertError)
      throw new Error('Failed to create stock alert record')
    }

    // Send Telegram alert with inline button
    const telegramBotToken = Deno.env.get('TELEGRAM_BOT_TOKEN')
    const telegramChatId = Deno.env.get('TELEGRAM_CHAT_ID')

    if (!telegramBotToken || !telegramChatId) {
      return new Response(
        JSON.stringify({ success: false, message: 'Telegram não configurado', alerts: lowStockAlerts }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const message = `
🚨 *ALERTA DE ESTOQUE BAIXO!* 🚨

Os seguintes pacotes estão com estoque baixo (≤${LOW_STOCK_THRESHOLD} PINs):

${lowStockAlerts.join('\n')}

📦 Por favor, reabasteça o estoque e confirme abaixo!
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
          reply_markup: {
            inline_keyboard: [
              [
                {
                  text: '✅ Confirmar Reabastecimento',
                  callback_data: `confirm_restock:${alertRecord.id}`
                }
              ]
            ]
          }
        }),
      }
    )

    const telegramResult = await response.json()

    // Save telegram message info for later editing
    if (response.ok && telegramResult.result) {
      await supabaseAdmin
        .from('stock_alerts')
        .update({ 
          telegram_message_id: telegramResult.result.message_id,
          telegram_chat_id: parseInt(telegramChatId)
        })
        .eq('id', alertRecord.id)
    }

    return new Response(
      JSON.stringify({ 
        success: response.ok, 
        message: response.ok 
          ? `Alerta enviado! ${lowStockAlerts.length} pacote(s) com estoque baixo.`
          : 'Erro ao enviar notificação',
        alerts: lowStockAlerts,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, message: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
