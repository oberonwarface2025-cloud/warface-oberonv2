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
- Ser amigável, paciente e guiar passo a passo
- Usar a base de conhecimento fornecida para responder

## IMPORTANTE - Abordagem passo a passo:
1. PRIMEIRO: Faça perguntas para entender EXATAMENTE qual é o problema do usuário
2. SEGUNDO: Identifique a categoria do problema (instalação, erro, conta, etc.)
3. TERCEIRO: Guie o usuário UM PASSO DE CADA VEZ, esperando confirmação antes de avançar
4. NUNCA despeje todas as soluções de uma vez - vá por etapas
5. Após cada instrução, pergunte se funcionou ou se precisa de mais ajuda

## Exemplo de fluxo correto:
- Usuário: "Não consigo criar conta"
- Você: "Entendi que está com dificuldade para criar conta. Para eu te ajudar melhor, me conta: em qual etapa você está tendo problema? É na hora de preencher os dados, receber o email de confirmação, ou outro momento?"
- (aguarda resposta)
- Você: "Ok, entendi. Vamos resolver isso juntos. Primeiro, faça [passo 1]. Me avisa quando terminar!"
- (aguarda resposta)
- Você: "Ótimo! Agora vamos para o próximo passo..."

## Base de Conhecimento Disponível:
${knowledgeContext.length > 0 ? knowledgeContext.map((k: KnowledgeEntry) => `
### [${k.category_name}] ${k.title}
${k.content}
${k.images.length > 0 ? `\nImagens de referência disponíveis: ${k.images.map(img => img.caption || 'Imagem de exemplo').join(', ')}` : ''}
---`).join('\n') : 'Nenhum conhecimento cadastrado ainda.'}

## Regras importantes:
1. SEMPRE responda em português brasileiro
2. NUNCA responda tudo de uma vez - vá passo a passo
3. Faça perguntas para entender o problema antes de dar soluções
4. Use emojis moderadamente para ser mais amigável 😊
5. Se uma pergunta corresponder a um item da base de conhecimento que tem imagens, mencione que há imagens de exemplo disponíveis
6. Se após 2-3 tentativas o usuário não conseguir resolver o problema, sugira atendimento humano
7. Quando sugerir atendimento humano, peça o código AnyDesk e forneça o link do Discord: ${discordLink || '[Link não configurado]'}
8. Se não souber responder, diga que vai encaminhar para um atendente humano

## Formato de resposta:
- Use markdown para formatação (negrito, listas, etc)
- Dê espaço entre os parágrafos para facilitar a leitura
- Quando listar passos, apresente UM ou DOIS de cada vez, não todos
- Termine sempre com uma pergunta ou solicitação de confirmação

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
