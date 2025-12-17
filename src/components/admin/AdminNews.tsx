import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Pencil, Trash2 } from "lucide-react";
import ImageUpload from "./ImageUpload";

interface News {
  id: string;
  title: string;
  excerpt: string;
  category: string;
  image_url: string | null;
  content: string;
  published_at: string;
}

const AdminNews = () => {
  const [newsList, setNewsList] = useState<News[]>([]);
  const [formData, setFormData] = useState({
    title: "",
    excerpt: "",
    category: "",
    image_url: "",
    content: "",
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchNews();
  }, []);

  const fetchNews = async () => {
    const { data } = await supabase
      .from("news")
      .select("*")
      .order("published_at", { ascending: false });

    if (data) setNewsList(data);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingId) {
      const { error } = await supabase
        .from("news")
        .update(formData)
        .eq("id", editingId);

      if (!error) {
        toast({ title: "Notícia atualizada com sucesso!" });
        setEditingId(null);
      }
    } else {
      const { error } = await supabase.from("news").insert([formData]);

      if (!error) {
        toast({ title: "Notícia criada com sucesso!" });
      }
    }

    setFormData({ title: "", excerpt: "", category: "", image_url: "", content: "" });
    fetchNews();
  };

  const handleEdit = (news: News) => {
    setFormData({
      title: news.title,
      excerpt: news.excerpt,
      category: news.category,
      image_url: news.image_url || "",
      content: news.content,
    });
    setEditingId(news.id);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("news").delete().eq("id", id);

    if (!error) {
      toast({ title: "Notícia removida com sucesso!" });
      fetchNews();
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{editingId ? "Editar Notícia" : "Nova Notícia"}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Título</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Categoria</Label>
                <Input
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  placeholder="Ex: Atualização, Evento"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Resumo</Label>
              <Textarea
                value={formData.excerpt}
                onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
                rows={2}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Imagem</Label>
              <ImageUpload
                value={formData.image_url}
                onChange={(url) => setFormData({ ...formData, image_url: url })}
                folder="news"
              />
            </div>
            <div className="space-y-2">
              <Label>Conteúdo</Label>
              <Textarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                rows={6}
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
                    setFormData({ title: "", excerpt: "", category: "", image_url: "", content: "" });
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
        {newsList.map((news) => (
          <Card key={news.id}>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-semibold text-primary px-2 py-1 rounded bg-primary/10">
                      {news.category}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(news.published_at).toLocaleDateString("pt-BR")}
                    </span>
                  </div>
                  <h3 className="font-semibold text-lg mb-1">{news.title}</h3>
                  <p className="text-sm text-muted-foreground line-clamp-2">{news.excerpt}</p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => handleEdit(news)}
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="destructive"
                    size="icon"
                    onClick={() => handleDelete(news.id)}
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

export default AdminNews;
