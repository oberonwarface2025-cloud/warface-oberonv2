import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, FolderOpen, FileText, Image, Settings, MessageSquare, Save, Upload, X } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import ImageUpload from "./ImageUpload";

interface Category {
  id: string;
  name: string;
  description: string | null;
  order_index: number;
  is_active: boolean;
}

interface Knowledge {
  id: string;
  category_id: string | null;
  title: string;
  content: string;
  keywords: string[] | null;
  order_index: number;
  is_active: boolean;
  category?: { name: string } | null;
  images?: BotImage[];
}

interface BotImage {
  id: string;
  knowledge_id: string;
  image_url: string;
  caption: string | null;
  order_index: number;
}

interface Conversation {
  id: string;
  user_id: string | null;
  session_id: string;
  status: string;
  anydesk_code: string | null;
  created_at: string;
  messages?: { role: string; content: string; created_at: string }[];
}

export default function AdminChatbot() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Settings state
  const [settings, setSettings] = useState({
    bot_name: "Assistente Virtual",
    welcome_message: "",
    escalation_message: "",
    discord_link: "",
    bot_enabled: "true"
  });
  
  // Category dialog state
  const [categoryDialog, setCategoryDialog] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categoryForm, setCategoryForm] = useState({ name: "", description: "" });
  
  // Knowledge dialog state
  const [knowledgeDialog, setKnowledgeDialog] = useState(false);
  const [editingKnowledge, setEditingKnowledge] = useState<Knowledge | null>(null);
  const [knowledgeForm, setKnowledgeForm] = useState({
    category_id: "",
    title: "",
    content: "",
    keywords: ""
  });
  const [knowledgeImages, setKnowledgeImages] = useState<{ url: string; caption: string }[]>([]);

  // Fetch settings
  const { data: settingsData } = useQuery({
    queryKey: ["bot-settings"],
    queryFn: async () => {
      const { data } = await supabase.from("bot_settings").select("*");
      return data || [];
    }
  });

  useEffect(() => {
    if (settingsData) {
      const newSettings = { ...settings };
      settingsData.forEach(s => {
        if (s.key in newSettings) {
          newSettings[s.key as keyof typeof settings] = s.value;
        }
      });
      setSettings(newSettings);
    }
  }, [settingsData]);

  // Fetch categories
  const { data: categories = [] } = useQuery({
    queryKey: ["bot-categories"],
    queryFn: async () => {
      const { data } = await supabase
        .from("bot_categories")
        .select("*")
        .order("order_index");
      return data || [];
    }
  });

  // Fetch knowledge
  const { data: knowledge = [] } = useQuery({
    queryKey: ["bot-knowledge"],
    queryFn: async () => {
      const { data } = await supabase
        .from("bot_knowledge")
        .select(`
          *,
          category:bot_categories(name),
          images:bot_images(*)
        `)
        .order("order_index");
      return data || [];
    }
  });

  // Fetch conversations
  const { data: conversations = [] } = useQuery({
    queryKey: ["chat-conversations"],
    queryFn: async () => {
      const { data } = await supabase
        .from("chat_conversations")
        .select(`
          *,
          messages:chat_messages(role, content, created_at)
        `)
        .order("created_at", { ascending: false })
        .limit(50);
      return data || [];
    }
  });

  // Save settings mutation
  const saveSettingsMutation = useMutation({
    mutationFn: async (newSettings: typeof settings) => {
      for (const [key, value] of Object.entries(newSettings)) {
        await supabase
          .from("bot_settings")
          .upsert({ key, value }, { onConflict: "key" });
      }
    },
    onSuccess: () => {
      toast({ title: "Configurações salvas com sucesso!" });
      queryClient.invalidateQueries({ queryKey: ["bot-settings"] });
    },
    onError: () => {
      toast({ title: "Erro ao salvar configurações", variant: "destructive" });
    }
  });

  // Category mutations
  const saveCategoryMutation = useMutation({
    mutationFn: async (data: { id?: string; name: string; description: string }) => {
      if (data.id) {
        await supabase.from("bot_categories").update(data).eq("id", data.id);
      } else {
        await supabase.from("bot_categories").insert(data);
      }
    },
    onSuccess: () => {
      toast({ title: "Categoria salva!" });
      setCategoryDialog(false);
      setEditingCategory(null);
      setCategoryForm({ name: "", description: "" });
      queryClient.invalidateQueries({ queryKey: ["bot-categories"] });
    }
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from("bot_categories").delete().eq("id", id);
    },
    onSuccess: () => {
      toast({ title: "Categoria excluída!" });
      queryClient.invalidateQueries({ queryKey: ["bot-categories"] });
    }
  });

  // Knowledge mutations
  const saveKnowledgeMutation = useMutation({
    mutationFn: async (data: {
      id?: string;
      category_id: string | null;
      title: string;
      content: string;
      keywords: string[];
      images: { url: string; caption: string }[];
    }) => {
      const { images, ...knowledgeData } = data;
      
      let knowledgeId = data.id;
      
      if (knowledgeId) {
        await supabase.from("bot_knowledge").update({
          ...knowledgeData,
          category_id: knowledgeData.category_id || null
        }).eq("id", knowledgeId);
        
        // Delete existing images
        await supabase.from("bot_images").delete().eq("knowledge_id", knowledgeId);
      } else {
        const { data: newKnowledge } = await supabase
          .from("bot_knowledge")
          .insert({
            ...knowledgeData,
            category_id: knowledgeData.category_id || null
          })
          .select("id")
          .single();
        knowledgeId = newKnowledge?.id;
      }
      
      // Insert images
      if (knowledgeId && images.length > 0) {
        await supabase.from("bot_images").insert(
          images.map((img, idx) => ({
            knowledge_id: knowledgeId,
            image_url: img.url,
            caption: img.caption,
            order_index: idx
          }))
        );
      }
    },
    onSuccess: () => {
      toast({ title: "Conhecimento salvo!" });
      setKnowledgeDialog(false);
      setEditingKnowledge(null);
      setKnowledgeForm({ category_id: "", title: "", content: "", keywords: "" });
      setKnowledgeImages([]);
      queryClient.invalidateQueries({ queryKey: ["bot-knowledge"] });
    }
  });

  const deleteKnowledgeMutation = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from("bot_knowledge").delete().eq("id", id);
    },
    onSuccess: () => {
      toast({ title: "Conhecimento excluído!" });
      queryClient.invalidateQueries({ queryKey: ["bot-knowledge"] });
    }
  });

  const openEditCategory = (category: Category) => {
    setEditingCategory(category);
    setCategoryForm({ name: category.name, description: category.description || "" });
    setCategoryDialog(true);
  };

  const openEditKnowledge = (k: Knowledge) => {
    setEditingKnowledge(k);
    setKnowledgeForm({
      category_id: k.category_id || "",
      title: k.title,
      content: k.content,
      keywords: k.keywords?.join(", ") || ""
    });
    setKnowledgeImages(k.images?.map(img => ({ url: img.image_url, caption: img.caption || "" })) || []);
    setKnowledgeDialog(true);
  };

  const handleSaveKnowledge = () => {
    saveKnowledgeMutation.mutate({
      id: editingKnowledge?.id,
      category_id: knowledgeForm.category_id || null,
      title: knowledgeForm.title,
      content: knowledgeForm.content,
      keywords: knowledgeForm.keywords.split(",").map(k => k.trim()).filter(Boolean),
      images: knowledgeImages
    });
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="settings" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="settings" className="gap-2">
            <Settings className="w-4 h-4" />
            Configurações
          </TabsTrigger>
          <TabsTrigger value="categories" className="gap-2">
            <FolderOpen className="w-4 h-4" />
            Categorias
          </TabsTrigger>
          <TabsTrigger value="knowledge" className="gap-2">
            <FileText className="w-4 h-4" />
            Conhecimento
          </TabsTrigger>
          <TabsTrigger value="conversations" className="gap-2">
            <MessageSquare className="w-4 h-4" />
            Conversas
          </TabsTrigger>
        </TabsList>

        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configurações do Bot</CardTitle>
              <CardDescription>Configure o comportamento e mensagens do assistente virtual</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Bot Ativado</Label>
                  <p className="text-sm text-muted-foreground">Exibir o widget de chat no site</p>
                </div>
                <Switch
                  checked={settings.bot_enabled === "true"}
                  onCheckedChange={(checked) => setSettings({ ...settings, bot_enabled: checked ? "true" : "false" })}
                />
              </div>
              
              <div className="grid gap-4">
                <div>
                  <Label>Nome do Bot</Label>
                  <Input
                    value={settings.bot_name}
                    onChange={(e) => setSettings({ ...settings, bot_name: e.target.value })}
                    placeholder="Assistente Virtual"
                  />
                </div>
                
                <div>
                  <Label>Link do Discord</Label>
                  <Input
                    value={settings.discord_link}
                    onChange={(e) => setSettings({ ...settings, discord_link: e.target.value })}
                    placeholder="https://discord.gg/..."
                  />
                  <p className="text-xs text-muted-foreground mt-1">Link para atendimento humano</p>
                </div>
                
                <div>
                  <Label>Mensagem de Boas-vindas</Label>
                  <Textarea
                    value={settings.welcome_message}
                    onChange={(e) => setSettings({ ...settings, welcome_message: e.target.value })}
                    placeholder="Olá! Como posso ajudar?"
                    rows={3}
                  />
                </div>
                
                <div>
                  <Label>Mensagem de Escalação</Label>
                  <Textarea
                    value={settings.escalation_message}
                    onChange={(e) => setSettings({ ...settings, escalation_message: e.target.value })}
                    placeholder="Mensagem quando precisar de atendimento humano..."
                    rows={3}
                  />
                  <p className="text-xs text-muted-foreground mt-1">Usada quando o usuário precisa de ajuda humana</p>
                </div>
              </div>
              
              <Button onClick={() => saveSettingsMutation.mutate(settings)} className="gap-2">
                <Save className="w-4 h-4" />
                Salvar Configurações
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Categories Tab */}
        <TabsContent value="categories" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Categorias de Conhecimento</CardTitle>
                <CardDescription>Organize o conhecimento do bot por categorias</CardDescription>
              </div>
              <Dialog open={categoryDialog} onOpenChange={setCategoryDialog}>
                <DialogTrigger asChild>
                  <Button className="gap-2" onClick={() => {
                    setEditingCategory(null);
                    setCategoryForm({ name: "", description: "" });
                  }}>
                    <Plus className="w-4 h-4" />
                    Nova Categoria
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>{editingCategory ? "Editar" : "Nova"} Categoria</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label>Nome</Label>
                      <Input
                        value={categoryForm.name}
                        onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                        placeholder="Ex: Instalação"
                      />
                    </div>
                    <div>
                      <Label>Descrição</Label>
                      <Textarea
                        value={categoryForm.description}
                        onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                        placeholder="Breve descrição da categoria"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button
                      onClick={() => saveCategoryMutation.mutate({
                        id: editingCategory?.id,
                        name: categoryForm.name,
                        description: categoryForm.description
                      })}
                    >
                      Salvar
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>Descrição</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[100px]">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {categories.map((cat) => (
                    <TableRow key={cat.id}>
                      <TableCell className="font-medium">{cat.name}</TableCell>
                      <TableCell className="text-muted-foreground">{cat.description || "-"}</TableCell>
                      <TableCell>
                        <Badge variant={cat.is_active ? "default" : "secondary"}>
                          {cat.is_active ? "Ativo" : "Inativo"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button size="icon" variant="ghost" onClick={() => openEditCategory(cat)}>
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button size="icon" variant="ghost" onClick={() => deleteCategoryMutation.mutate(cat.id)}>
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Knowledge Tab */}
        <TabsContent value="knowledge" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Base de Conhecimento</CardTitle>
                <CardDescription>Adicione informações para o bot responder</CardDescription>
              </div>
              <Dialog open={knowledgeDialog} onOpenChange={setKnowledgeDialog}>
                <DialogTrigger asChild>
                  <Button className="gap-2" onClick={() => {
                    setEditingKnowledge(null);
                    setKnowledgeForm({ category_id: "", title: "", content: "", keywords: "" });
                    setKnowledgeImages([]);
                  }}>
                    <Plus className="w-4 h-4" />
                    Novo Conhecimento
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>{editingKnowledge ? "Editar" : "Novo"} Conhecimento</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label>Categoria</Label>
                      <Select
                        value={knowledgeForm.category_id}
                        onValueChange={(v) => setKnowledgeForm({ ...knowledgeForm, category_id: v })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione uma categoria" />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((cat) => (
                            <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div>
                      <Label>Título</Label>
                      <Input
                        value={knowledgeForm.title}
                        onChange={(e) => setKnowledgeForm({ ...knowledgeForm, title: e.target.value })}
                        placeholder="Ex: Como instalar o jogo"
                      />
                    </div>
                    
                    <div>
                      <Label>Conteúdo</Label>
                      <Textarea
                        value={knowledgeForm.content}
                        onChange={(e) => setKnowledgeForm({ ...knowledgeForm, content: e.target.value })}
                        placeholder="Explique detalhadamente como resolver ou fazer algo..."
                        rows={8}
                      />
                      <p className="text-xs text-muted-foreground mt-1">Suporta Markdown</p>
                    </div>
                    
                    <div>
                      <Label>Palavras-chave</Label>
                      <Input
                        value={knowledgeForm.keywords}
                        onChange={(e) => setKnowledgeForm({ ...knowledgeForm, keywords: e.target.value })}
                        placeholder="instalar, download, erro (separadas por vírgula)"
                      />
                      <p className="text-xs text-muted-foreground mt-1">Ajudam o bot a encontrar este conhecimento</p>
                    </div>
                    
                    <div>
                      <Label className="flex items-center gap-2 mb-2">
                        <Image className="w-4 h-4" />
                        Imagens de Exemplo
                      </Label>
                      <div className="space-y-2">
                        {knowledgeImages.map((img, idx) => (
                          <div key={idx} className="flex gap-2 items-center">
                            <img src={img.url} alt="" className="w-16 h-16 object-cover rounded" />
                            <Input
                              value={img.caption}
                              onChange={(e) => {
                                const newImages = [...knowledgeImages];
                                newImages[idx].caption = e.target.value;
                                setKnowledgeImages(newImages);
                              }}
                              placeholder="Legenda da imagem"
                              className="flex-1"
                            />
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => setKnowledgeImages(knowledgeImages.filter((_, i) => i !== idx))}
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                        <div>
                          <Label className="mb-2 block">Adicionar nova imagem</Label>
                          <ImageUpload
                            value=""
                            onChange={(url) => {
                              if (url) {
                                setKnowledgeImages([...knowledgeImages, { url, caption: "" }]);
                              }
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button onClick={handleSaveKnowledge}>Salvar</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Título</TableHead>
                    <TableHead>Categoria</TableHead>
                    <TableHead>Keywords</TableHead>
                    <TableHead>Imagens</TableHead>
                    <TableHead className="w-[100px]">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {knowledge.map((k: Knowledge) => (
                    <TableRow key={k.id}>
                      <TableCell className="font-medium">{k.title}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{k.category?.name || "Sem categoria"}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {k.keywords?.slice(0, 3).join(", ") || "-"}
                      </TableCell>
                      <TableCell>
                        {k.images && k.images.length > 0 && (
                          <Badge variant="secondary">{k.images.length} imagens</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button size="icon" variant="ghost" onClick={() => openEditKnowledge(k)}>
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button size="icon" variant="ghost" onClick={() => deleteKnowledgeMutation.mutate(k.id)}>
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Conversations Tab */}
        <TabsContent value="conversations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Histórico de Conversas</CardTitle>
              <CardDescription>Veja as conversas recentes dos usuários com o bot</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Mensagens</TableHead>
                    <TableHead>AnyDesk</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {conversations.map((conv: Conversation) => (
                    <TableRow key={conv.id}>
                      <TableCell>
                        {format(new Date(conv.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                      </TableCell>
                      <TableCell>
                        <Badge variant={conv.status === "escalated" ? "destructive" : conv.status === "resolved" ? "default" : "secondary"}>
                          {conv.status === "escalated" ? "Escalado" : conv.status === "resolved" ? "Resolvido" : "Ativo"}
                        </Badge>
                      </TableCell>
                      <TableCell>{conv.messages?.length || 0} mensagens</TableCell>
                      <TableCell>{conv.anydesk_code || "-"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
