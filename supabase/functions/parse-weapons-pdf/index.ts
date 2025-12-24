import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;
    const category = formData.get('category') as string;

    if (!file) {
      throw new Error('Nenhum arquivo enviado');
    }

    if (!category) {
      throw new Error('Categoria não especificada');
    }

    console.log(`Processing PDF for category: ${category}`);
    console.log(`File name: ${file.name}, size: ${file.size}`);

    // Convert file to base64
    const arrayBuffer = await file.arrayBuffer();
    const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY não configurado');
    }

    // Use Gemini to extract weapon names from the PDF
    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          {
            role: 'system',
            content: `Você é um extrator de dados de PDFs de armas de jogos.

TAREFA:
- Extrair TODOS os nomes das armas do PDF enviado.
- Se algum nome estiver em russo (Cirílico), TRADUZA para português brasileiro ANTES de retornar.

REGRAS IMPORTANTES:
1. Mantenha números, códigos e siglas como estão (ex: AK-47, M16, etc.)
2. Se o nome já contiver partes em inglês ou português, mantenha-as
3. Retorne APENAS um JSON válido no formato especificado (sem markdown)
4. Não inclua descrições, apenas os nomes das armas
5. Se houver variantes (Gold, Platinum, etc), inclua cada uma separadamente
6. Ignore textos que não sejam nomes de armas

FORMATO DE RESPOSTA (JSON puro, sem markdown):
{
  "weapons": [
    {"name": "Nome em PT-BR"},
    {"name": "Nome em PT-BR"}
  ]
}`
          },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `Extraia todos os nomes de armas deste PDF. Retorne APENAS o JSON com a lista de armas.`
              },
              {
                type: 'image_url',
                image_url: {
                  url: `data:application/pdf;base64,${base64}`
                }
              }
            ]
          }
        ],
        max_tokens: 4096,
        temperature: 0.1,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: 'Limite de requisições excedido. Tente novamente em alguns minutos.' }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: 'Créditos insuficientes. Adicione créditos ao workspace.' }), {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const errorText = await response.text();
      console.error('AI Gateway error:', response.status, errorText);
      throw new Error(`Erro ao processar PDF: ${response.status}`);
    }

    const aiResponse = await response.json();
    console.log('AI Response:', JSON.stringify(aiResponse, null, 2));

    const content = aiResponse.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('Resposta vazia da IA');
    }

    // Parse the JSON response
    let weaponsData;
    try {
      // Remove markdown code blocks if present
      let cleanContent = content.trim();
      if (cleanContent.startsWith('```json')) {
        cleanContent = cleanContent.slice(7);
      } else if (cleanContent.startsWith('```')) {
        cleanContent = cleanContent.slice(3);
      }
      if (cleanContent.endsWith('```')) {
        cleanContent = cleanContent.slice(0, -3);
      }
      cleanContent = cleanContent.trim();
      
      weaponsData = JSON.parse(cleanContent);
    } catch (parseError) {
      console.error('Error parsing AI response:', content);
      throw new Error('Erro ao processar resposta da IA');
    }

    if (!weaponsData.weapons || !Array.isArray(weaponsData.weapons)) {
      throw new Error('Formato de resposta inválido');
    }

    // Create Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get current max order_index for the category
    const { data: existingWeapons } = await supabase
      .from('weapons')
      .select('order_index')
      .eq('category', category)
      .order('order_index', { ascending: false })
      .limit(1);

    let startIndex = (existingWeapons?.[0]?.order_index ?? -1) + 1;

    // Insert weapons into database
    const weaponsToInsert = weaponsData.weapons.map((weapon: { name: string }, index: number) => ({
      name: weapon.name,
      category: category,
      is_active: true,
      order_index: startIndex + index,
    }));

    const { data: insertedWeapons, error: insertError } = await supabase
      .from('weapons')
      .insert(weaponsToInsert)
      .select();

    if (insertError) {
      console.error('Insert error:', insertError);
      throw new Error(`Erro ao salvar armas: ${insertError.message}`);
    }

    console.log(`Successfully imported ${insertedWeapons?.length || 0} weapons`);

    return new Response(JSON.stringify({
      success: true,
      imported: insertedWeapons?.length || 0,
      weapons: insertedWeapons,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error processing PDF:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : 'Erro desconhecido' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
