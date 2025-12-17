import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Trophy, Save, Crown } from "lucide-react";

interface Clan {
  id: string;
  position: number;
  name: string;
  tag: string;
  leader: string;
  members: number;
  wins: number;
  score: number;
}

const AdminClans = () => {
  const [clans, setClans] = useState<Clan[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingClan, setEditingClan] = useState<Clan | null>(null);
  const [formData, setFormData] = useState({
    position: 1,
    name: "",
    tag: "",
    leader: "",
    members: 0,
    wins: 0,
    score: 0,
  });

  const fetchClans = async () => {
    const { data, error } = await supabase
      .from("clans")
      .select("*")
      .order("position", { ascending: true });

    if (error) {
      toast.error("Erro ao carregar clãs");
      return;
    }

    setClans(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchClans();
  }, []);

  const resetForm = () => {
    setFormData({
      position: clans.length + 1,
      name: "",
      tag: "",
      leader: "",
      members: 0,
      wins: 0,
      score: 0,
    });
    setEditingClan(null);
  };

  const handleEdit = (clan: Clan) => {
    setEditingClan(clan);
    setFormData({
      position: clan.position,
      name: clan.name,
      tag: clan.tag,
      leader: clan.leader || "",
      members: clan.members,
      wins: clan.wins,
      score: clan.score,
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim() || !formData.tag.trim()) {
      toast.error("Nome e tag são obrigatórios");
      return;
    }

    if (editingClan) {
      const { error } = await supabase
        .from("clans")
        .update({
          position: formData.position,
          name: formData.name.trim(),
          tag: formData.tag.trim(),
          leader: formData.leader.trim() || "Sem líder",
          members: formData.members,
          wins: formData.wins,
          score: formData.score,
          updated_at: new Date().toISOString(),
        })
        .eq("id", editingClan.id);

      if (error) {
        toast.error("Erro ao atualizar clã");
        return;
      }

      toast.success("Clã atualizado com sucesso!");
    } else {
      const { error } = await supabase.from("clans").insert({
        position: formData.position,
        name: formData.name.trim(),
        tag: formData.tag.trim(),
        leader: formData.leader.trim() || "Sem líder",
        members: formData.members,
        wins: formData.wins,
        score: formData.score,
      });

      if (error) {
        if (error.code === "23505") {
          toast.error("Já existe um clã nessa posição");
        } else {
          toast.error("Erro ao adicionar clã");
        }
        return;
      }

      toast.success("Clã adicionado com sucesso!");
    }

    setIsDialogOpen(false);
    resetForm();
    fetchClans();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir este clã?")) return;

    const { error } = await supabase.from("clans").delete().eq("id", id);

    if (error) {
      toast.error("Erro ao excluir clã");
      return;
    }

    toast.success("Clã excluído com sucesso!");
    fetchClans();
  };

  const getMedalColor = (position: number) => {
    switch (position) {
      case 1: return "text-yellow-400";
      case 2: return "text-gray-300";
      case 3: return "text-amber-600";
      default: return "text-muted-foreground";
    }
  };

  if (loading) {
    return <div className="text-center py-8">Carregando...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-primary" />
              Ranking de Clãs
            </CardTitle>
            <CardDescription>Gerencie o ranking global dos clãs</CardDescription>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                Adicionar Clã
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingClan ? "Editar Clã" : "Adicionar Clã"}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Posição (Placar Global)</Label>
                    <Input
                      type="number"
                      min={1}
                      max={10}
                      value={formData.position}
                      onChange={(e) => setFormData({ ...formData, position: parseInt(e.target.value) || 1 })}
                    />
                  </div>
                  <div>
                    <Label>Tag</Label>
                    <Input
                      placeholder="[TAG]"
                      value={formData.tag}
                      onChange={(e) => setFormData({ ...formData, tag: e.target.value })}
                      maxLength={10}
                    />
                  </div>
                </div>
                <div>
                  <Label>Nome do Clã</Label>
                  <Input
                    placeholder="Nome do clã"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    maxLength={50}
                  />
                </div>
                <div>
                  <Label className="flex items-center gap-1">
                    <Crown className="w-4 h-4 text-yellow-500" />
                    Líder do Clã
                  </Label>
                  <Input
                    placeholder="Nick do líder"
                    value={formData.leader}
                    onChange={(e) => setFormData({ ...formData, leader: e.target.value })}
                    maxLength={30}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Pontos</Label>
                    <Input
                      type="number"
                      min={0}
                      value={formData.score}
                      onChange={(e) => setFormData({ ...formData, score: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <Label>Membros</Label>
                    <Input
                      type="number"
                      min={0}
                      value={formData.members}
                      onChange={(e) => setFormData({ ...formData, members: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full gap-2">
                  <Save className="w-4 h-4" />
                  {editingClan ? "Salvar Alterações" : "Adicionar Clã"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16">Placar</TableHead>
              <TableHead>Clã</TableHead>
              <TableHead>Líder</TableHead>
              <TableHead className="text-center">Pontos</TableHead>
              <TableHead className="text-center">Membros</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {clans.map((clan) => (
              <TableRow key={clan.id}>
                <TableCell className={`font-bold ${getMedalColor(clan.position)}`}>
                  {clan.position <= 3 ? (
                    <Trophy className={`w-5 h-5 ${getMedalColor(clan.position)}`} />
                  ) : (
                    `${clan.position}º`
                  )}
                </TableCell>
                <TableCell>
                  <span className="text-primary font-bold">{clan.tag}</span>
                  <span className="ml-2 font-semibold">{clan.name}</span>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Crown className="w-4 h-4 text-yellow-500" />
                    <span className="text-muted-foreground">{clan.leader}</span>
                  </div>
                </TableCell>
                <TableCell className="text-center font-bold">{clan.score.toLocaleString()}</TableCell>
                <TableCell className="text-center">{clan.members}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button size="sm" variant="outline" onClick={() => handleEdit(clan)}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => handleDelete(clan.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {clans.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                  Nenhum clã cadastrado
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export default AdminClans;
