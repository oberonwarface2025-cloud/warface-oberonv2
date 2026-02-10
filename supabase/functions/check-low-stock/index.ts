import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const LOW_STOCK_THRESHOLD = 3

    // Get all active shop plans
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

    if (lowStockAlerts.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: 'Todos os pacotes estão com estoque suficiente!', alerts: [] }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Send Telegram alert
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

📦 Por favor, reabasteça o estoque!

🔔 _Verificação manual pelo painel admin_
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

    const telegramResult = await response.json()

    return new Response(
      JSON.stringify({ 
        success: response.ok, 
        message: response.ok 
          ? `Alerta enviado! ${lowStockAlerts.length} pacote(s) com estoque baixo.`
          : 'Erro ao enviar notificação',
        alerts: lowStockAlerts,
        telegramResult 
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
