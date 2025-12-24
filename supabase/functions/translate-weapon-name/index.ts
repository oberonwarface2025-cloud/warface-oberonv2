import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { name } = await req.json();
    
    if (!name || typeof name !== 'string') {
      return new Response(
        JSON.stringify({ translatedName: name || '' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if the name contains Cyrillic characters (Russian)
    const hasCyrillic = /[\u0400-\u04FF]/.test(name);
    
    if (!hasCyrillic) {
      return new Response(
        JSON.stringify({ translatedName: name, wasTranslated: false }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      console.error("LOVABLE_API_KEY is not configured");
      return new Response(
        JSON.stringify({ translatedName: name, wasTranslated: false, error: "API key not configured" }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Translating Russian weapon name: ${name}`);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `Você é um tradutor especializado em nomes de armas de jogos. Sua tarefa é traduzir nomes de armas do russo para o português brasileiro.

REGRAS IMPORTANTES:
1. Traduza APENAS o texto em russo para português
2. Mantenha números, códigos e siglas como estão (ex: AK-47, M16, etc.)
3. Se o nome já contiver partes em inglês ou português, mantenha-as
4. Responda APENAS com o nome traduzido, sem explicações
5. Se não conseguir traduzir, retorne o nome original`
          },
          {
            role: "user",
            content: `Traduza este nome de arma do russo para português: "${name}"`
          }
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ translatedName: name, wasTranslated: false, error: "Rate limit exceeded" }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      return new Response(
        JSON.stringify({ translatedName: name, wasTranslated: false, error: "Translation failed" }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const data = await response.json();
    const translatedName = data.choices?.[0]?.message?.content?.trim() || name;

    console.log(`Translated: "${name}" -> "${translatedName}"`);

    return new Response(
      JSON.stringify({ translatedName, wasTranslated: true, originalName: name }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error("Translation error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
