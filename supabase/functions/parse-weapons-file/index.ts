import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import * as XLSX from "https://esm.sh/xlsx@0.18.5";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type AiWeapon = { name: string; image_url?: string | null };
type Category = string;

function getFileExt(fileName: string) {
  const lower = fileName.toLowerCase();
  const lastDot = lower.lastIndexOf(".");
  return lastDot >= 0 ? lower.slice(lastDot) : "";
}

function toBase64(arrayBuffer: ArrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function safeString(cell: unknown) {
  if (cell === null || cell === undefined) return "";
  return String(cell).trim();
}

function parseSpreadsheetToText(arrayBuffer: ArrayBuffer): string {
  try {
    const workbook = XLSX.read(arrayBuffer, { type: "array" });
    
    let allText = "";
    
    // Process all sheets
    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, blankrows: false }) as unknown[][];
      
      if (rows.length === 0) continue;
      
      allText += `\n=== PLANILHA: ${sheetName} ===\n`;
      
      // Get all rows (up to 500 to avoid token limit)
      const maxRows = Math.min(rows.length, 500);
      for (let i = 0; i < maxRows; i++) {
        const row = rows[i];
        const cells = row.map(safeString).filter(c => c.length > 0);
        if (cells.length > 0) {
          allText += `Linha ${i + 1}: ${cells.join(" | ")}\n`;
        }
      }
    }
    
    return allText.trim();
  } catch (e) {
    console.error("Error parsing spreadsheet:", e);
    return "";
  }
}

function buildSystemPrompt() {
  return `Você é um extrator de dados especializado em catalogar armas de jogos FPS.

TAREFA PRINCIPAL:
Analise o documento e extraia TODAS as armas listadas, incluindo:
1. O NOME da arma (pode estar em qualquer idioma - traduza russo/cirílico para português)
2. O LINK/URL da imagem da arma (se disponível na planilha)

COMO IDENTIFICAR ARMAS:
- Nomes como: AK-47, M4A1, Kriss Super V, AWP, Desert Eagle, etc.
- Podem ter sufixos como: Gold, Custom, Platinum, Dourada, etc.
- Podem estar em russo (cirílico) - traduza para português brasileiro
- Ignore linhas que são cabeçalhos, títulos de seção ou textos explicativos

COMO IDENTIFICAR LINKS DE IMAGEM:
- URLs que contêm: .png, .jpg, .jpeg, .webp, .gif
- URLs de CDN como: cdn.gmru.net, imgur.com, etc.
- Se não houver link, use null

REGRAS:
1. Retorne APENAS JSON válido, sem markdown
2. Mantenha siglas e números (AK-47, M16, MP5, etc.)
3. Inclua TODAS as variantes (Gold, Custom, etc.) como itens separados
4. Se o nome estiver em russo (cirílico), TRADUZA para português brasileiro

FORMATO DE RESPOSTA (JSON puro):
{"weapons":[{"name":"Nome da Arma","image_url":"https://..."},{"name":"Outra Arma","image_url":null}]}`;
}

function cleanJsonFromModel(raw: string): string {
  let clean = raw.trim();
  
  // Remove markdown code blocks
  if (clean.startsWith("```json")) clean = clean.slice(7);
  else if (clean.startsWith("```")) clean = clean.slice(3);
  if (clean.endsWith("```")) clean = clean.slice(0, -3);
  
  clean = clean.trim();
  
  // Try to find JSON object
  const jsonStart = clean.indexOf("{");
  const jsonEnd = clean.lastIndexOf("}");
  if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
    clean = clean.slice(jsonStart, jsonEnd + 1);
  }
  
  return clean;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;
    const category = formData.get("category") as Category;

    if (!file) throw new Error("Nenhum arquivo enviado");
    if (!category) throw new Error("Categoria não especificada");

    const fileExt = getFileExt(file.name);

    console.log("parse-weapons-file: start", { name: file.name, size: file.size, category, fileExt });

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY não configurado");
    }

    const arrayBuffer = await file.arrayBuffer();
    
    let documentContent: string;
    let useVision = false;

    if (fileExt === ".csv") {
      const decoder = new TextDecoder("utf-8");
      documentContent = decoder.decode(arrayBuffer);
    } else if (fileExt === ".xlsx" || fileExt === ".xls") {
      documentContent = parseSpreadsheetToText(arrayBuffer);
      if (!documentContent) {
        throw new Error("Não foi possível ler a planilha (vazia ou formato inválido)");
      }
    } else if (fileExt === ".pdf") {
      // For PDF, use vision
      useVision = true;
      documentContent = toBase64(arrayBuffer);
    } else {
      throw new Error("Formato de arquivo não suportado. Use PDF, XLSX, XLS ou CSV.");
    }

    // Log preview for debugging
    if (!useVision) {
      console.log("parse-weapons-file: document preview (first 1000 chars):", documentContent.substring(0, 1000));
    }

    const systemPrompt = buildSystemPrompt();
    
    let messages: any[];
    
    if (useVision) {
      messages = [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Extraia TODAS as armas deste PDF. Retorne apenas o JSON com nomes e links de imagens.",
            },
            {
              type: "image_url",
              image_url: {
                url: `data:application/pdf;base64,${documentContent}`,
              },
            },
          ],
        },
      ];
    } else {
      messages = [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: `Analise este documento e extraia TODAS as armas com seus nomes e links de imagens.

DOCUMENTO:
${documentContent}

Retorne APENAS o JSON no formato: {"weapons":[{"name":"...","image_url":"..."}]}`,
        },
      ];
    }

    console.log("parse-weapons-file: calling AI", { useVision, contentLength: documentContent.length });

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages,
        max_tokens: 16384,
        temperature: 0.1,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ success: false, error: "Limite de requisições excedido. Tente novamente em alguns minutos." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ success: false, error: "Créditos insuficientes. Adicione créditos ao workspace." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI Gateway error:", response.status, errorText);
      throw new Error(`Erro ao processar arquivo: ${response.status}`);
    }

    const aiResponse = await response.json();
    const content = aiResponse.choices?.[0]?.message?.content;

    console.log("parse-weapons-file: AI raw response (first 500 chars):", content?.substring(0, 500));

    if (!content) {
      throw new Error("Resposta vazia da IA");
    }

    let weaponsData: { weapons: AiWeapon[] };
    try {
      const cleanJson = cleanJsonFromModel(content);
      console.log("parse-weapons-file: cleaned JSON (first 300 chars):", cleanJson.substring(0, 300));
      weaponsData = JSON.parse(cleanJson);
    } catch (parseError) {
      console.error("Error parsing AI response:", content);
      throw new Error("Erro ao processar resposta da IA. Verifique o formato do arquivo.");
    }

    if (!weaponsData.weapons || !Array.isArray(weaponsData.weapons)) {
      console.error("Invalid weapons data structure:", weaponsData);
      throw new Error("Formato de resposta inválido da IA");
    }

    console.log("parse-weapons-file: parsed weapons", { count: weaponsData.weapons.length });

    // Filter out empty names and clean data
    const validWeapons = weaponsData.weapons.filter(w => w.name && w.name.trim().length > 0);

    if (validWeapons.length === 0) {
      throw new Error("Nenhuma arma foi identificada no arquivo. Verifique se a planilha contém nomes de armas.");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: existingWeapons } = await supabase
      .from("weapons")
      .select("order_index")
      .eq("category", category)
      .order("order_index", { ascending: false })
      .limit(1);

    const startIndex = (existingWeapons?.[0]?.order_index ?? -1) + 1;

    const weaponsToInsert = validWeapons.map((weapon, index) => ({
      name: weapon.name.trim(),
      category,
      image_url: weapon.image_url?.trim() || null,
      is_active: true,
      order_index: startIndex + index,
    }));

    const { data: insertedWeapons, error: insertError } = await supabase
      .from("weapons")
      .insert(weaponsToInsert)
      .select();

    if (insertError) {
      console.error("Insert error:", insertError);
      throw new Error(`Erro ao salvar armas: ${insertError.message}`);
    }

    console.log("parse-weapons-file: done", { imported: insertedWeapons?.length || 0 });

    return new Response(
      JSON.stringify({
        success: true,
        imported: insertedWeapons?.length || 0,
        weapons: insertedWeapons,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (error) {
    console.error("Error processing file:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : "Erro desconhecido",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
