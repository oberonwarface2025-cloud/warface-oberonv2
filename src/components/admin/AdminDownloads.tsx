import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Pencil, Trash2 } from "lucide-react";

interface Download {
  id: string;
  title: string;
  version: string;
  download_url: string;
  file_size: string;
  is_active: boolean;
}

const AdminDownloads = () => {
  const [downloads, setDownloads] = useState<Download[]>([]);
  const [formData, setFormData] = useState({
    title: "",
    version: "",
    download_url: "",
    file_size: "",
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchDownloads();
  }, []);

  const fetchDownloads = async () => {
    const { data } = await supabase
      .from("downloads")
      .select("*")
      .order("created_at", { ascending: false });

    if (data) setDownloads(data);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingId) {
      const { error } = await supabase
        .from("downloads")
        .update(formData)
        .eq("id", editingId);

      if (!error) {
        toast({ title: "Download atualizado com sucesso!" });
        setEditingId(null);
      }
    } else {
      const { error } = await supabase
        .from("downloads")
        .insert([{ ...formData, is_active: true }]);

      if (!error) {
        toast({ title: "Download criado com sucesso!" });
      }
    }

    setFormData({ title: "", version: "", download_url: "", file_size: "" });
    fetchDownloads();
  };

  const handleEdit = (download: Download) => {
    setFormData({
      title: download.title,
      version: download.version,
      download_url: download.download_url,
      file_size: download.file_size,
    });
    setEditingId(download.id);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("downloads").delete().eq("id", id);

    if (!error) {
      toast({ title: "Download removido com sucesso!" });
      fetchDownloads();
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{editingId ? "Editar Download" : "Novo Download"}</CardTitle>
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
                <Label>Versão</Label>
                <Input
                  value={formData.version}
                  onChange={(e) => setFormData({ ...formData, version: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>URL de Download</Label>
                <Input
                  value={formData.download_url}
                  onChange={(e) => setFormData({ ...formData, download_url: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Tamanho do Arquivo</Label>
                <Input
                  value={formData.file_size}
                  onChange={(e) => setFormData({ ...formData, file_size: e.target.value })}
                  placeholder="Ex: 4.2 GB"
                  required
                />
              </div>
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
                    setFormData({ title: "", version: "", download_url: "", file_size: "" });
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
        {downloads.map((download) => (
          <Card key={download.id}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-lg">{download.title}</h3>
                  <p className="text-sm text-muted-foreground">
                    Versão {download.version} • {download.file_size}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1 truncate max-w-md">
                    {download.download_url}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => handleEdit(download)}
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="destructive"
                    size="icon"
                    onClick={() => handleDelete(download.id)}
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

export default AdminDownloads;
