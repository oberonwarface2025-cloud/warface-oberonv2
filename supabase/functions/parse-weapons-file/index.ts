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

    const fileName = file.name.toLowerCase();
    const fileExt = fileName.substring(fileName.lastIndexOf('.'));
    
    console.log(`Processing file: ${file.name}, size: ${file.size}, category: ${category}`);

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY não configurado');
    }

    // Convert file to base64
    const arrayBuffer = await file.arrayBuffer();
    const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));

    // Determine MIME type
    let mimeType = 'application/octet-stream';
    if (fileExt === '.pdf') {
      mimeType = 'application/pdf';
    } else if (fileExt === '.xlsx') {
      mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    } else if (fileExt === '.xls') {
      mimeType = 'application/vnd.ms-excel';
    } else if (fileExt === '.csv') {
      mimeType = 'text/csv';
    }

    // For CSV files, we can read the content directly
    let csvContent = '';
    if (fileExt === '.csv') {
      const decoder = new TextDecoder('utf-8');
      csvContent = decoder.decode(arrayBuffer);
    }

    // Build the prompt based on file type
    const systemPrompt = `Você é um extrator de dados de documentos de armas de jogos.

TAREFA:
- Extrair TODOS os nomes das armas e links de imagens (se disponíveis) do documento enviado.
- Se algum nome estiver em russo (Cirílico), TRADUZA para português brasileiro ANTES de retornar.

REGRAS IMPORTANTES:
1. Mantenha números, códigos e siglas como estão (ex: AK-47, M16, etc.)
2. Se o nome já contiver partes em inglês ou português, mantenha-as
3. Retorne APENAS um JSON válido no formato especificado (sem markdown)
4. Se houver variantes (Gold, Platinum, etc), inclua cada uma separadamente
5. Ignore textos que não sejam nomes de armas ou links
6. Procure por colunas como: "Nome", "Arma", "Weapon", "Name", "Imagem", "Image", "URL", "Link"

FORMATO DE RESPOSTA (JSON puro, sem markdown):
{
  "weapons": [
    {"name": "Nome em PT-BR", "image_url": "https://exemplo.com/imagem1.png"},
    {"name": "Nome em PT-BR", "image_url": null}
  ]
}`;

    let userContent: any[];
    
    if (fileExt === '.csv') {
      // For CSV, send as text
      userContent = [
        {
          type: 'text',
          text: `Extraia todos os nomes de armas e links de imagens deste arquivo CSV. Retorne APENAS o JSON.\n\nConteúdo do CSV:\n${csvContent}`
        }
      ];
    } else {
      // For other files, send as base64 encoded
      userContent = [
        {
          type: 'text',
          text: `Extraia todos os nomes de armas e links de imagens deste arquivo ${fileExt.toUpperCase().replace('.', '')}. Retorne APENAS o JSON com a lista de armas.`
        },
        {
          type: 'image_url',
          image_url: {
            url: `data:${mimeType};base64,${base64}`
          }
        }
      ];
    }

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userContent }
        ],
        max_tokens: 8192,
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
      throw new Error(`Erro ao processar arquivo: ${response.status}`);
    }

    const aiResponse = await response.json();
    console.log('AI Response received, parsing...');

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

    console.log(`Parsed ${weaponsData.weapons.length} weapons from AI response`);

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
    const weaponsToInsert = weaponsData.weapons.map((weapon: { name: string; image_url?: string | null }, index: number) => ({
      name: weapon.name,
      category: category,
      image_url: weapon.image_url || null,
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
    console.error('Error processing file:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : 'Erro desconhecido' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
