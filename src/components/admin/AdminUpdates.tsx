import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Pencil, Trash2, Plus, X } from "lucide-react";

interface Update {
  id: string;
  version: string;
  title: string;
  type: string;
  description: string;
  changes: string[];
  released_at: string;
}

const AdminUpdates = () => {
  const [updates, setUpdates] = useState<Update[]>([]);
  const [formData, setFormData] = useState({
    version: "",
    title: "",
    type: "update",
    description: "",
  });
  const [changes, setChanges] = useState<string[]>([""]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchUpdates();
  }, []);

  const fetchUpdates = async () => {
    const { data } = await supabase
      .from("updates")
      .select("*")
      .order("released_at", { ascending: false });

    if (data) setUpdates(data);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const filteredChanges = changes.filter((c) => c.trim() !== "");

    if (editingId) {
      const { error } = await supabase
        .from("updates")
        .update({ ...formData, changes: filteredChanges })
        .eq("id", editingId);

      if (!error) {
        toast({ title: "Atualização modificada com sucesso!" });
        setEditingId(null);
      }
    } else {
      const { error } = await supabase
        .from("updates")
        .insert([{ ...formData, changes: filteredChanges }]);

      if (!error) {
        toast({ title: "Atualização criada com sucesso!" });
      }
    }

    setFormData({ version: "", title: "", type: "update", description: "" });
    setChanges([""]);
    fetchUpdates();
  };

  const handleEdit = (update: Update) => {
    setFormData({
      version: update.version,
      title: update.title,
      type: update.type,
      description: update.description,
    });
    setChanges(update.changes.length > 0 ? update.changes : [""]);
    setEditingId(update.id);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("updates").delete().eq("id", id);

    if (!error) {
      toast({ title: "Atualização removida com sucesso!" });
      fetchUpdates();
    }
  };

  const addChange = () => {
    setChanges([...changes, ""]);
  };

  const removeChange = (index: number) => {
    setChanges(changes.filter((_, i) => i !== index));
  };

  const updateChange = (index: number, value: string) => {
    const newChanges = [...changes];
    newChanges[index] = value;
    setChanges(newChanges);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{editingId ? "Editar Atualização" : "Nova Atualização"}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Versão</Label>
                <Input
                  value={formData.version}
                  onChange={(e) => setFormData({ ...formData, version: e.target.value })}
                  placeholder="Ex: 2.1.5"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Tipo</Label>
                <Select
                  value={formData.type}
                  onValueChange={(value) => setFormData({ ...formData, type: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="update">Update</SelectItem>
                    <SelectItem value="patch">Patch</SelectItem>
                    <SelectItem value="hotfix">Hotfix</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Título</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Ex: Novo Modo PvP"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Descrição</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                required
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Mudanças</Label>
                <Button type="button" variant="outline" size="sm" onClick={addChange}>
                  <Plus className="w-4 h-4 mr-1" />
                  Adicionar
                </Button>
              </div>
              {changes.map((change, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    value={change}
                    onChange={(e) => updateChange(index, e.target.value)}
                    placeholder="Descreva a mudança..."
                  />
                  {changes.length > 1 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => removeChange(index)}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              ))}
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
                    setFormData({ version: "", title: "", type: "update", description: "" });
                    setChanges([""]);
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
        {updates.map((update) => (
          <Card key={update.id}>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-semibold text-primary">v{update.version}</span>
                    <span className="text-xs px-2 py-1 rounded bg-secondary text-secondary-foreground">
                      {update.type}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(update.released_at).toLocaleDateString("pt-BR")}
                    </span>
                  </div>
                  <h3 className="font-semibold text-lg mb-1">{update.title}</h3>
                  <p className="text-sm text-muted-foreground mb-2">{update.description}</p>
                  <ul className="text-sm space-y-1 list-disc list-inside">
                    {update.changes.map((change, idx) => (
                      <li key={idx}>{change}</li>
                    ))}
                  </ul>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => handleEdit(update)}
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="destructive"
                    size="icon"
                    onClick={() => handleDelete(update.id)}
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

export default AdminUpdates;
