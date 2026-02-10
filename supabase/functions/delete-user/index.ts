import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

Deno.serve(async (req) => {
  console.log('delete-user function called');
  
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { auth: { autoRefreshToken: false, persistSession: false } }
    )

    // Verify the requesting user is an admin
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      console.log('No authorization header');
      return new Response(
        JSON.stringify({ error: 'No authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }
    
    const token = authHeader.replace('Bearer ', '')
    
    const { data: { user: requestingUser }, error: authError } = await supabaseAdmin.auth.getUser(token)
    
    if (authError || !requestingUser) {
      console.log('Auth error:', authError?.message);
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('Requesting user:', requestingUser.email);

    // Check if requesting user is admin
    const { data: roleData, error: roleError } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', requestingUser.id)
      .maybeSingle()

    console.log('Role data:', roleData, 'Role error:', roleError?.message);

    if (!roleData || roleData.role !== 'admin') {
      console.log('User is not admin');
      return new Response(
        JSON.stringify({ error: 'Only admins can delete users' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { userId } = await req.json()
    console.log('Target user ID:', userId);

    if (!userId) {
      return new Response(
        JSON.stringify({ error: 'User ID is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Prevent self-deletion
    if (userId === requestingUser.id) {
      return new Response(
        JSON.stringify({ error: 'You cannot delete your own account' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // First, get all purchases for this user to delete related data
    console.log('Getting user purchases...');
    const { data: userPurchases } = await supabaseAdmin
      .from('purchases')
      .select('id')
      .eq('user_id', userId)
    
    const purchaseIds = userPurchases?.map(p => p.id) || []
    console.log('User purchase IDs:', purchaseIds);

    // Delete telegram notification logs that reference user's purchases
    if (purchaseIds.length > 0) {
      console.log('Deleting telegram notification logs...');
      await supabaseAdmin
        .from('telegram_notification_logs')
        .delete()
        .in('purchase_id', purchaseIds)
      
      console.log('Deleting purchase pins...');
      await supabaseAdmin
        .from('purchase_pins')
        .delete()
        .in('purchase_id', purchaseIds)
    }

    // Delete registration bonus records
    console.log('Deleting registration bonus...');
    await supabaseAdmin.from('user_registration_bonus').delete().eq('user_id', userId)

    // Delete registration security records
    console.log('Deleting registration security...');
    await supabaseAdmin.from('registration_security').delete().eq('user_id', userId)

    // Delete sponsor pins
    console.log('Deleting sponsor pins...');
    await supabaseAdmin.from('sponsor_pins').delete().eq('user_id', userId)

    // Delete sponsor notification logs & subscriptions
    console.log('Deleting sponsor data...');
    const { data: subs } = await supabaseAdmin.from('sponsor_subscriptions').select('id').eq('user_id', userId)
    if (subs && subs.length > 0) {
      await supabaseAdmin.from('sponsor_notification_logs').delete().in('subscription_id', subs.map(s => s.id))
      await supabaseAdmin.from('sponsor_subscriptions').delete().eq('user_id', userId)
    }

    // Delete cashback progress
    console.log('Deleting cashback progress...');
    await supabaseAdmin.from('user_cashback_progress').delete().eq('user_id', userId)

    // Delete weapon requests
    console.log('Deleting weapon requests...');
    await supabaseAdmin.from('weapon_requests').delete().eq('user_id', userId)

    // Delete raffle participants
    console.log('Deleting raffle participants...');
    await supabaseAdmin.from('raffle_participants').delete().eq('user_id', userId)

    // Delete purchases
    console.log('Deleting purchases...');
    await supabaseAdmin.from('purchases').delete().eq('user_id', userId)

    // Delete user profile
    console.log('Deleting user profile...');
    await supabaseAdmin.from('profiles').delete().eq('id', userId)
    
    // Delete user roles
    console.log('Deleting user roles...');
    await supabaseAdmin.from('user_roles').delete().eq('user_id', userId)

    // Delete the user from auth
    console.log('Deleting user from auth...');
    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(userId)

    if (deleteError) {
      console.log('Delete error:', deleteError.message);
      throw deleteError
    }

    console.log('User deleted successfully');

    return new Response(
      JSON.stringify({ success: true }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
    console.log('Error:', errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
