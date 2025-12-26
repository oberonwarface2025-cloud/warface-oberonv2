import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import * as XLSX from "https://esm.sh/xlsx@0.18.5";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type AiWeapon = { name: string; image_url?: string | null };

type Category = string;

type ParsedInput =
  | { kind: "csv"; csvText: string }
  | { kind: "pdf"; mimeType: string; base64: string }
  | { kind: "spreadsheet"; previewText: string };

function getFileExt(fileName: string) {
  const lower = fileName.toLowerCase();
  const lastDot = lower.lastIndexOf(".");
  return lastDot >= 0 ? lower.slice(lastDot) : "";
}

function guessMimeType(fileExt: string) {
  if (fileExt === ".pdf") return "application/pdf";
  if (fileExt === ".xlsx") return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  if (fileExt === ".xls") return "application/vnd.ms-excel";
  if (fileExt === ".csv") return "text/csv";
  return "application/octet-stream";
}

function toBase64(arrayBuffer: ArrayBuffer) {
  // Avoid spreading huge arrays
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

function buildTablePreview(rows: unknown[][], maxRows: number, maxCols: number) {
  const sliced = rows.slice(0, maxRows).map((r) => r.slice(0, maxCols).map(safeString));
  const hasAny = sliced.some((r) => r.some((c) => c));
  if (!hasAny) return "";

  // TSV is compact and easy for LLM
  return sliced.map((r) => r.join("\t")).join("\n");
}

function parseSpreadsheetPreview(arrayBuffer: ArrayBuffer) {
  const workbook = XLSX.read(arrayBuffer, { type: "array" });
  const firstSheetName = workbook.SheetNames?.[0];
  if (!firstSheetName) return "";
  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, blankrows: false }) as unknown[][];
  return buildTablePreview(rows, 220, 20);
}

function buildSystemPrompt() {
  return `Você é um extrator de dados de documentos de armas de jogos.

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
}

function buildUserContent(parsed: ParsedInput, fileExt: string) {
  if (parsed.kind === "csv") {
    return [
      {
        type: "text",
        text:
          `Extraia todos os nomes de armas e links de imagens deste arquivo CSV. Retorne APENAS o JSON.\n\n` +
          `Conteúdo do CSV (pode conter cabeçalhos):\n${parsed.csvText}`,
      },
    ];
  }

  if (parsed.kind === "spreadsheet") {
    return [
      {
        type: "text",
        text:
          `Extraia todos os nomes de armas e links de imagens desta planilha ${fileExt.toUpperCase().replace(".", "")}. ` +
          `Retorne APENAS o JSON.\n\n` +
          `Abaixo está uma prévia da planilha em TSV (colunas separadas por TAB). ` +
          `Use isso para identificar a coluna de nome e a coluna de link/imagem: \n\n${parsed.previewText}`,
      },
    ];
  }

  // pdf
  return [
    {
      type: "text",
      text: `Extraia todos os nomes de armas e links de imagens deste arquivo PDF. Retorne APENAS o JSON com a lista de armas.`,
    },
    {
      type: "image_url",
      image_url: {
        url: `data:${parsed.mimeType};base64,${parsed.base64}`,
      },
    },
  ];
}

function cleanJsonFromModel(raw: string) {
  let clean = raw.trim();
  if (clean.startsWith("```json")) clean = clean.slice(7);
  else if (clean.startsWith("```")) clean = clean.slice(3);
  if (clean.endsWith("```")) clean = clean.slice(0, -3);
  return clean.trim();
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
    const mimeType = guessMimeType(fileExt);

    console.log("parse-weapons-file: start", { name: file.name, size: file.size, category, fileExt });

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY não configurado");
    }

    const arrayBuffer = await file.arrayBuffer();

    let parsedInput: ParsedInput;

    if (fileExt === ".csv") {
      const decoder = new TextDecoder("utf-8");
      const csvText = decoder.decode(arrayBuffer);
      parsedInput = { kind: "csv", csvText };
    } else if (fileExt === ".xlsx" || fileExt === ".xls") {
      const previewText = parseSpreadsheetPreview(arrayBuffer);
      if (!previewText) {
        throw new Error("Não foi possível ler a planilha (vazia ou formato inválido)");
      }
      parsedInput = { kind: "spreadsheet", previewText };
    } else if (fileExt === ".pdf") {
      const base64 = toBase64(arrayBuffer);
      parsedInput = { kind: "pdf", mimeType, base64 };
    } else {
      throw new Error("Formato de arquivo não suportado. Use PDF, XLSX, XLS ou CSV.");
    }

    const systemPrompt = buildSystemPrompt();
    const userContent = buildUserContent(parsedInput, fileExt);

    console.log("parse-weapons-file: calling AI", { kind: parsedInput.kind, bytes: arrayBuffer.byteLength });

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userContent },
        ],
        max_tokens: 8192,
        temperature: 0.1,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Limite de requisições excedido. Tente novamente em alguns minutos." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Créditos insuficientes. Adicione créditos ao workspace." }), {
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

    if (!content) {
      throw new Error("Resposta vazia da IA");
    }

    let weaponsData: { weapons: AiWeapon[] };
    try {
      weaponsData = JSON.parse(cleanJsonFromModel(content));
    } catch (parseError) {
      console.error("Error parsing AI response:", content);
      throw new Error("Erro ao processar resposta da IA");
    }

    if (!weaponsData.weapons || !Array.isArray(weaponsData.weapons)) {
      throw new Error("Formato de resposta inválido");
    }

    console.log("parse-weapons-file: parsed weapons", { count: weaponsData.weapons.length });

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

    const weaponsToInsert = weaponsData.weapons
      .map((weapon, index) => ({
        name: weapon.name,
        category,
        image_url: weapon.image_url || null,
        is_active: true,
        order_index: startIndex + index,
      }))
      .filter((w) => !!w.name);

    if (weaponsToInsert.length === 0) {
      throw new Error("Nenhuma arma foi identificada no arquivo. Verifique o formato da planilha/PDF.");
    }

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
