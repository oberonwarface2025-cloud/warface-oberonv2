import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { 
  Pencil, Trash2, Plus, MessageCircle, Send, Youtube, Instagram, 
  Twitter, Facebook, Twitch, Globe, Link, Users, Radio, Gamepad2,
  Music, Video, MessageSquare, Hash, AtSign, Headphones
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface CommunityLink {
  id: string;
  name: string;
  url: string;
  icon: string;
  description: string;
  order_index: number;
}

const ICON_OPTIONS = [
  { value: "MessageCircle", label: "Discord", icon: MessageCircle, color: "text-[#5865F2]" },
  { value: "Send", label: "Telegram", icon: Send, color: "text-[#0088cc]" },
  { value: "Youtube", label: "YouTube", icon: Youtube, color: "text-[#FF0000]" },
  { value: "Instagram", label: "Instagram", icon: Instagram, color: "text-[#E4405F]" },
  { value: "Twitter", label: "Twitter/X", icon: Twitter, color: "text-foreground" },
  { value: "Facebook", label: "Facebook", icon: Facebook, color: "text-[#1877F2]" },
  { value: "Twitch", label: "Twitch", icon: Twitch, color: "text-[#9146FF]" },
  { value: "Gamepad2", label: "Gaming", icon: Gamepad2, color: "text-primary" },
  { value: "Music", label: "Música", icon: Music, color: "text-green-500" },
  { value: "Video", label: "Vídeo", icon: Video, color: "text-red-500" },
  { value: "MessageSquare", label: "Chat", icon: MessageSquare, color: "text-blue-500" },
  { value: "Hash", label: "Canal", icon: Hash, color: "text-muted-foreground" },
  { value: "AtSign", label: "Menção", icon: AtSign, color: "text-cyan-500" },
  { value: "Headphones", label: "Podcast", icon: Headphones, color: "text-purple-500" },
  { value: "Users", label: "Comunidade", icon: Users, color: "text-primary" },
  { value: "Radio", label: "Transmissão", icon: Radio, color: "text-orange-500" },
  { value: "Globe", label: "Website", icon: Globe, color: "text-blue-400" },
  { value: "Link", label: "Link", icon: Link, color: "text-muted-foreground" },
];

const AdminCommunity = () => {
  const [links, setLinks] = useState<CommunityLink[]>([]);
  const [formData, setFormData] = useState({
    name: "",
    url: "",
    icon: "MessageCircle",
    description: "",
    order_index: 0,
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchLinks();
  }, []);

  const fetchLinks = async () => {
    const { data } = await supabase
      .from("community_links")
      .select("*")
      .order("order_index", { ascending: true });

    if (data) setLinks(data);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingId) {
      const { error } = await supabase
        .from("community_links")
        .update(formData)
        .eq("id", editingId);

      if (!error) {
        toast({ title: "Link atualizado com sucesso!" });
        setEditingId(null);
      }
    } else {
      const { error } = await supabase.from("community_links").insert([formData]);

      if (!error) {
        toast({ title: "Link criado com sucesso!" });
      }
    }

    setFormData({ name: "", url: "", icon: "MessageCircle", description: "", order_index: 0 });
    setShowForm(false);
    fetchLinks();
  };

  const handleEdit = (link: CommunityLink) => {
    setFormData({
      name: link.name,
      url: link.url,
      icon: link.icon,
      description: link.description,
      order_index: link.order_index,
    });
    setEditingId(link.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("community_links").delete().eq("id", id);

    if (!error) {
      toast({ title: "Link removido com sucesso!" });
      fetchLinks();
    }
  };

  const handleCancel = () => {
    setEditingId(null);
    setFormData({ name: "", url: "", icon: "MessageCircle", description: "", order_index: 0 });
    setShowForm(false);
  };

  const getIconComponent = (iconName: string) => {
    const iconOption = ICON_OPTIONS.find(opt => opt.value === iconName);
    if (iconOption) {
      const Icon = iconOption.icon;
      return <Icon className={`w-5 h-5 ${iconOption.color}`} />;
    }
    return <Link className="w-5 h-5 text-muted-foreground" />;
  };

  const getIconLabel = (iconName: string) => {
    const iconOption = ICON_OPTIONS.find(opt => opt.value === iconName);
    return iconOption?.label || iconName;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Links da Comunidade</h2>
          <p className="text-muted-foreground">Gerencie os links de redes sociais e comunidades</p>
        </div>
        {!showForm && (
          <Button onClick={() => setShowForm(true)} className="gap-2">
            <Plus className="w-4 h-4" />
            Adicionar Link
          </Button>
        )}
      </div>

      {/* Form */}
      {showForm && (
        <Card className="border-primary/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {editingId ? <Pencil className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
              {editingId ? "Editar Link" : "Novo Link de Comunidade"}
            </CardTitle>
            <CardDescription>
              Adicione links para Discord, Telegram, YouTube, etc.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Nome da Plataforma</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Ex: Discord Oficial, Telegram VIP"
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Tipo / Ícone</Label>
                  <Select
                    value={formData.icon}
                    onValueChange={(value) => setFormData({ ...formData, icon: value })}
                  >
                    <SelectTrigger>
                      <SelectValue>
                        <div className="flex items-center gap-2">
                          {getIconComponent(formData.icon)}
                          <span>{getIconLabel(formData.icon)}</span>
                        </div>
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {ICON_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          <div className="flex items-center gap-2">
                            <option.icon className={`w-4 h-4 ${option.color}`} />
                            <span>{option.label}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>URL / Link</Label>
                  <Input
                    value={formData.url}
                    onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                    placeholder="https://discord.gg/seu-servidor"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Ordem de Exibição</Label>
                  <Input
                    type="number"
                    value={formData.order_index}
                    onChange={(e) => setFormData({ ...formData, order_index: parseInt(e.target.value) || 0 })}
                    min={0}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Descrição</Label>
                <Input
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Ex: Entre no nosso servidor oficial e participe da comunidade"
                  required
                />
              </div>

              <div className="flex gap-2 pt-2">
                <Button type="submit" className="gap-2">
                  {editingId ? "Salvar Alterações" : "Adicionar Link"}
                </Button>
                <Button type="button" variant="outline" onClick={handleCancel}>
                  Cancelar
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Links Grid */}
      {links.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Nenhum link cadastrado</h3>
            <p className="text-muted-foreground text-center mb-4">
              Adicione links para suas redes sociais e comunidades
            </p>
            {!showForm && (
              <Button onClick={() => setShowForm(true)} className="gap-2">
                <Plus className="w-4 h-4" />
                Adicionar Primeiro Link
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {links.map((link) => (
            <Card key={link.id} className="group hover:border-primary/50 transition-colors">
              <CardContent className="pt-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="p-3 rounded-xl bg-card border">
                      {getIconComponent(link.icon)}
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{link.name}</h3>
                        <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
                          #{link.order_index}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-1">
                        {link.description}
                      </p>
                      <a 
                        href={link.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-xs text-primary hover:underline truncate block max-w-[250px]"
                      >
                        {link.url}
                      </a>
                    </div>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleEdit(link)}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive"
                      onClick={() => handleDelete(link.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminCommunity;
