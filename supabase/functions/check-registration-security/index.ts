import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { user_id, device_fingerprint, mode } = await req.json();

    const ip_address = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() 
      || req.headers.get("cf-connecting-ip") 
      || req.headers.get("x-real-ip") 
      || "unknown";

    const user_agent = req.headers.get("user-agent") || "unknown";

    // PRE-CHECK mode: check IP/fingerprint BEFORE account creation
    if (mode === "pre-check") {
      // Check if IP is explicitly allowed
      const { data: allowedIp } = await supabase
        .from("ip_allowlist")
        .select("status")
        .eq("ip_address", ip_address)
        .eq("status", "allowed")
        .maybeSingle();

      if (allowedIp) {
        return new Response(
          JSON.stringify({ allowed: true, reason: "ip_allowed", ip_address }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Check for existing registrations with same IP
      const { data: existingByIp } = await supabase
        .from("registration_security")
        .select("id, user_id")
        .eq("ip_address", ip_address);

      // Check for existing registrations with same fingerprint
      let existingByFingerprint: any[] = [];
      if (device_fingerprint) {
        const { data: fpData } = await supabase
          .from("registration_security")
          .select("id, user_id")
          .eq("device_fingerprint", device_fingerprint);
        existingByFingerprint = fpData || [];
      }

      const isDuplicate = (existingByIp && existingByIp.length > 0) || existingByFingerprint.length > 0;

      if (isDuplicate) {
        // Add to blocked IPs if not already there
        const { data: existingBlock } = await supabase
          .from("ip_allowlist")
          .select("id")
          .eq("ip_address", ip_address)
          .maybeSingle();

        if (!existingBlock) {
          await supabase.from("ip_allowlist").insert({
            ip_address,
            status: "blocked",
            reason: `Tentativa de multiconta bloqueada no registro. IPs existentes: ${(existingByIp?.map(e => e.user_id) || []).join(", ")}`,
          });
        }

        return new Response(
          JSON.stringify({ 
            allowed: false, 
            reason: "duplicate_detected",
            duplicate_type: existingByIp && existingByIp.length > 0 ? "ip" : "fingerprint",
            ip_address,
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({ allowed: true, reason: "unique", ip_address }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // LOGIN mode: record IP/fingerprint for existing users
    if (mode === "login") {
      if (!user_id) {
        return new Response(
          JSON.stringify({ error: "user_id is required for login mode" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const { data: existingRecord } = await supabase
        .from("registration_security")
        .select("id")
        .eq("user_id", user_id)
        .maybeSingle();

      if (!existingRecord) {
        await supabase.from("registration_security").insert({
          user_id,
          ip_address,
          device_fingerprint,
          user_agent,
        });
      } else {
        await supabase
          .from("registration_security")
          .update({ ip_address, device_fingerprint, user_agent })
          .eq("user_id", user_id);
      }

      // Check for other accounts with same IP
      const { data: otherAccounts } = await supabase
        .from("registration_security")
        .select("id, user_id")
        .eq("ip_address", ip_address)
        .neq("user_id", user_id);

      if (otherAccounts && otherAccounts.length > 0) {
        const { data: existingBlock } = await supabase
          .from("ip_allowlist")
          .select("id, status")
          .eq("ip_address", ip_address)
          .maybeSingle();

        if (!existingBlock) {
          await supabase.from("ip_allowlist").insert({
            ip_address,
            status: "blocked",
            reason: `Multiconta detectada via login. Usuários: ${[user_id, ...otherAccounts.map(e => e.user_id)].join(", ")}`,
          });
        }
      }

      return new Response(
        JSON.stringify({ recorded: true, ip_address }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // REGISTER mode (default): save record after account creation
    if (!user_id) {
      return new Response(
        JSON.stringify({ error: "user_id is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Save the registration security record
    await supabase.from("registration_security").insert({
      user_id,
      ip_address,
      device_fingerprint,
      user_agent,
    });

    // Update bonus with IP/fingerprint info
    await supabase
      .from("user_registration_bonus")
      .update({ ip_address, device_fingerprint })
      .eq("user_id", user_id);

    return new Response(
      JSON.stringify({ allowed: true, reason: "registered", ip_address }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
