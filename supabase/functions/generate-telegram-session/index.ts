import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// This function helps generate a Telegram session string for MTProto
// Step 1: POST { action: "request_code", phone: "+5511999999999" } -> sends verification code
// Step 2: POST { action: "verify_code", phone: "+5511999999999", code: "12345", phone_code_hash: "..." } -> returns session string
// Step 3: (if 2FA) POST { action: "verify_2fa", password: "..." } -> returns session string

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    // Verify admin access
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    })

    const token = authHeader.replace('Bearer ', '')
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token)
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const userId = claimsData.claims.sub as string

    // Check admin role
    const supabaseAdmin = createClient(
      supabaseUrl,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )
    const { data: roleData } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .eq('role', 'admin')
      .maybeSingle()

    if (!roleData) {
      return new Response(JSON.stringify({ error: 'Admin access required' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const apiId = Deno.env.get('TELEGRAM_API_ID')
    const apiHash = Deno.env.get('TELEGRAM_API_HASH')

    if (!apiId || !apiHash) {
      return new Response(JSON.stringify({ 
        error: 'TELEGRAM_API_ID e TELEGRAM_API_HASH não configurados' 
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const body = await req.json()
    const { action } = body

    // Import GramJS
    const telegram = await import('https://esm.sh/telegram@2.26.22?target=deno')
    const sessions = await import('https://esm.sh/telegram@2.26.22/sessions?target=deno')
    const { TelegramClient, Api } = telegram
    const { StringSession } = sessions

    if (action === 'request_code') {
      const { phone } = body
      if (!phone) {
        return new Response(JSON.stringify({ error: 'Phone number required' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      const client = new TelegramClient(
        new StringSession(''),
        parseInt(apiId),
        apiHash,
        { connectionRetries: 3 }
      )

      await client.connect()

      const result = await client.invoke(
        new Api.auth.SendCode({
          phoneNumber: phone,
          apiId: parseInt(apiId),
          apiHash: apiHash,
          settings: new Api.CodeSettings({}),
        })
      )

      // Save temporary session for verification step
      const tempSession = client.session.save() as unknown as string
      await client.disconnect()

      return new Response(JSON.stringify({ 
        success: true,
        phone_code_hash: result.phoneCodeHash,
        temp_session: tempSession,
        message: 'Código enviado! Verifique seu Telegram.'
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    if (action === 'verify_code') {
      const { phone, code, phone_code_hash, temp_session } = body
      if (!phone || !code || !phone_code_hash || !temp_session) {
        return new Response(JSON.stringify({ error: 'Missing required fields' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      const client = new TelegramClient(
        new StringSession(temp_session),
        parseInt(apiId),
        apiHash,
        { connectionRetries: 3 }
      )

      await client.connect()

      try {
        await client.invoke(
          new Api.auth.SignIn({
            phoneNumber: phone,
            phoneCodeHash: phone_code_hash,
            phoneCode: code,
          })
        )

        const sessionString = client.session.save() as unknown as string
        await client.disconnect()

        return new Response(JSON.stringify({ 
          success: true,
          session_string: sessionString,
          message: 'Sessão gerada com sucesso! Salve a session string.'
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      } catch (err: any) {
        if (err.errorMessage === 'SESSION_PASSWORD_NEEDED') {
          const tempSession2 = client.session.save() as unknown as string
          await client.disconnect()
          return new Response(JSON.stringify({ 
            success: false,
            needs_2fa: true,
            temp_session: tempSession2,
            message: 'Autenticação de dois fatores necessária. Informe sua senha.'
          }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          })
        }
        throw err
      }
    }

    if (action === 'verify_2fa') {
      const { password, temp_session } = body
      if (!password || !temp_session) {
        return new Response(JSON.stringify({ error: 'Missing password or temp_session' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      const client = new TelegramClient(
        new StringSession(temp_session),
        parseInt(apiId),
        apiHash,
        { connectionRetries: 3 }
      )

      await client.connect()
      await client.signInWithPassword(
        { apiId: parseInt(apiId), apiHash },
        { password: async () => password }
      )

      const sessionString = client.session.save() as unknown as string
      await client.disconnect()

      return new Response(JSON.stringify({ 
        success: true,
        session_string: sessionString,
        message: 'Sessão gerada com sucesso com 2FA!'
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    return new Response(JSON.stringify({ error: 'Invalid action' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error: unknown) {
    console.error('Error in generate-telegram-session:', error)
    return new Response(JSON.stringify({ error: String(error) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
