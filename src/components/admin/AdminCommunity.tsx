import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Pencil, Trash2 } from "lucide-react";

interface CommunityLink {
  id: string;
  name: string;
  url: string;
  icon: string;
  description: string;
  order_index: number;
}

const AdminCommunity = () => {
  const [links, setLinks] = useState<CommunityLink[]>([]);
  const [formData, setFormData] = useState({
    name: "",
    url: "",
    icon: "",
    description: "",
    order_index: 0,
  });
  const [editingId, setEditingId] = useState<string | null>(null);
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

    setFormData({ name: "", url: "", icon: "", description: "", order_index: 0 });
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
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("community_links").delete().eq("id", id);

    if (!error) {
      toast({ title: "Link removido com sucesso!" });
      fetchLinks();
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{editingId ? "Editar Link" : "Novo Link"}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Nome</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ex: Discord"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Ícone (Lucide)</Label>
                <Input
                  value={formData.icon}
                  onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                  placeholder="Ex: MessageCircle"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>URL</Label>
                <Input
                  value={formData.url}
                  onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                  placeholder="https://..."
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Ordem</Label>
                <Input
                  type="number"
                  value={formData.order_index}
                  onChange={(e) => setFormData({ ...formData, order_index: parseInt(e.target.value) })}
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Descrição</Label>
              <Input
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                required
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit" className="shadow-glow">
                {editingId ? "Atualizar" : "Criar"}
              </Button>
              {editingId && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEditingId(null);
                    setFormData({ name: "", url: "", icon: "", description: "", order_index: 0 });
                  }}
                >
                  Cancelar
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-4">
        {links.map((link) => (
          <Card key={link.id}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-lg">{link.name}</h3>
                    <span className="text-xs text-muted-foreground">#{link.order_index}</span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-1">{link.description}</p>
                  <p className="text-xs text-muted-foreground">
                    Ícone: {link.icon} • {link.url}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => handleEdit(link)}
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="destructive"
                    size="icon"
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
    </div>
  );
};

export default AdminCommunity;
