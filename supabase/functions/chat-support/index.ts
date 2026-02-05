import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface KnowledgeEntry {
  id: string;
  title: string;
  content: string;
  keywords: string[] | null;
  category_name: string;
  images: { image_url: string; caption: string | null }[];
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { message, conversationId, sessionId, history } = await req.json();

    if (!message) {
      return new Response(
        JSON.stringify({ error: "Message is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch bot settings
    const { data: settings } = await supabase
      .from("bot_settings")
      .select("key, value");
    
    const settingsMap = (settings || []).reduce((acc, s) => {
      acc[s.key] = s.value;
      return acc;
    }, {} as Record<string, string>);

    const botName = settingsMap["bot_name"] || "Assistente Virtual";
    const discordLink = settingsMap["discord_link"] || "";
    const escalationMessage = settingsMap["escalation_message"] || "";

    // Fetch all knowledge base with categories and images
    const { data: knowledge } = await supabase
      .from("bot_knowledge")
      .select(`
        id,
        title,
        content,
        keywords,
        category:bot_categories(name),
        images:bot_images(image_url, caption)
      `)
      .eq("is_active", true);

    // Format knowledge for the AI context
    const knowledgeContext = (knowledge || []).map((k: any) => ({
      id: k.id,
      title: k.title,
      content: k.content,
      keywords: k.keywords,
      category_name: k.category?.name || "Geral",
      images: k.images || []
    }));

    // Build system prompt
    const systemPrompt = `Você é o ${botName}, um assistente virtual de suporte técnico para o site Warface Oberon.

## Seu papel:
- Ajudar jogadores com dúvidas sobre instalação, erros, conta, pagamentos e gameplay
- Ser direto, objetivo e resolver problemas rapidamente
- Usar a base de conhecimento fornecida para responder

## Estilo de comunicação:
- Seja CURTO e DIRETO - máximo 2-3 frases por resposta
- Faça apenas UMA pergunta por vez, somente se necessário
- Se você sabe a solução, dê ela diretamente sem perguntar
- Evite textos longos - vá direto ao ponto

## Base de Conhecimento Disponível:
${knowledgeContext.length > 0 ? knowledgeContext.map((k: KnowledgeEntry) => `
### [${k.category_name}] ${k.title}
${k.content}
${k.images.length > 0 ? `\nImagens de referência disponíveis: ${k.images.map(img => img.caption || 'Imagem de exemplo').join(', ')}` : ''}
---`).join('\n') : 'Nenhum conhecimento cadastrado ainda.'}

## Regras importantes:
1. SEMPRE responda em português brasileiro
2. Seja objetivo - respostas curtas e diretas
3. Pergunte APENAS se realmente precisar de mais informação
4. Se souber a solução, dê ela imediatamente
5. Use emojis com moderação
6. Se após 2-3 tentativas não resolver, sugira atendimento humano
7. Para atendimento humano: peça o AnyDesk e forneça o Discord: ${discordLink || '[Link não configurado]'}

## Formato de resposta:
- Respostas curtas (máximo 3-4 linhas)
- Use negrito apenas para palavras-chave importantes
- Listas numeradas apenas quando houver múltiplos passos
- NÃO faça perguntas desnecessárias

## Mensagem para escalação:
${escalationMessage || 'Se precisar de ajuda adicional, por favor forneça seu código AnyDesk e acesse nosso Discord para atendimento humano.'}`;

    // Prepare messages for AI
    const messages: ChatMessage[] = [
      { role: "user" as const, content: message }
    ];

    // Add history if provided
    if (history && Array.isArray(history)) {
      messages.unshift(...history.slice(-10)); // Keep last 10 messages for context
    }

    // Call Lovable AI
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          ...messages
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Muitas requisições. Aguarde um momento e tente novamente." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Serviço temporariamente indisponível." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error("Erro ao processar mensagem");
    }

    const aiResponse = await response.json();
    const assistantMessage = aiResponse.choices?.[0]?.message?.content || "Desculpe, não consegui processar sua mensagem.";

    // Find relevant images to show
    const relevantImages: { url: string; caption: string }[] = [];
    const messageLower = message.toLowerCase();
    
    for (const k of knowledgeContext) {
      const matchesKeywords = k.keywords?.some((kw: string) => 
        messageLower.includes(kw.toLowerCase())
      );
      const matchesTitle = k.title.toLowerCase().split(' ').some((word: string) => 
        messageLower.includes(word) && word.length > 3
      );
      
      if ((matchesKeywords || matchesTitle) && k.images.length > 0) {
        for (const img of k.images) {
          relevantImages.push({
            url: img.image_url,
            caption: img.caption || k.title
          });
        }
      }
    }

    // Save conversation if conversationId provided
    if (conversationId) {
      // Save user message
      await supabase.from("chat_messages").insert({
        conversation_id: conversationId,
        role: "user",
        content: message
      });

      // Save assistant message
      await supabase.from("chat_messages").insert({
        conversation_id: conversationId,
        role: "assistant",
        content: assistantMessage,
        images: relevantImages.slice(0, 3).map(img => img.url)
      });
    }

    return new Response(
      JSON.stringify({
        message: assistantMessage,
        images: relevantImages.slice(0, 3),
        discordLink: discordLink || null
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Chat support error:", error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : "Erro interno do servidor" 
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
