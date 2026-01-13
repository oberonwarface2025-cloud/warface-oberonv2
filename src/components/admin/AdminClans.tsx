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
  tag: string | null;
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
      tag: clan.tag || "",
      leader: clan.leader || "",
      members: clan.members,
      wins: clan.wins,
      score: clan.score,
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error("Nome é obrigatório");
      return;
    }

    const newPosition = formData.position;

    if (editingClan) {
      const oldPosition = editingClan.position;

      // If position changed, we need to reorganize other clans
      if (oldPosition !== newPosition) {
        // Get all clans except the one being edited
        const otherClans = clans.filter(c => c.id !== editingClan.id);
        
        // Determine which clans need position updates
        const updates: { id: string; position: number }[] = [];
        
        if (newPosition < oldPosition) {
          // Moving up: shift clans between newPosition and oldPosition-1 down by 1
          otherClans.forEach(c => {
            if (c.position >= newPosition && c.position < oldPosition) {
              updates.push({ id: c.id, position: c.position + 1 });
            }
          });
        } else {
          // Moving down: shift clans between oldPosition+1 and newPosition up by 1
          otherClans.forEach(c => {
            if (c.position > oldPosition && c.position <= newPosition) {
              updates.push({ id: c.id, position: c.position - 1 });
            }
          });
        }

        // First, temporarily set the edited clan to a high position to avoid UNIQUE conflicts
        const { error: tempError } = await supabase
          .from("clans")
          .update({ position: 999 })
          .eq("id", editingClan.id);

        if (tempError) {
          toast.error("Erro ao preparar reordenação de posições");
          return;
        }

        // Update affected clans in a safe order to avoid collisions
        const orderedUpdates = [...updates].sort((a, b) => {
          // When moving up, update higher positions first (descending) to free slots.
          if (newPosition < oldPosition) return b.position - a.position;
          // When moving down, update lower positions first (ascending).
          return a.position - b.position;
        });

        for (const update of orderedUpdates) {
          const { error: shiftError } = await supabase
            .from("clans")
            .update({ position: update.position })
            .eq("id", update.id);

          if (shiftError) {
            toast.error("Erro ao reorganizar posições dos clãs");
            return;
          }
        }
      }

      // Now update the edited clan with all its new data
      const { error } = await supabase
        .from("clans")
        .update({
          position: newPosition,
          name: formData.name.trim(),
          tag: formData.tag.trim() || null,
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
      // For new clans, shift existing clans at or after the new position
      const clansToShift = clans.filter(c => c.position >= newPosition);
      
      for (const clan of clansToShift.reverse()) {
        await supabase
          .from("clans")
          .update({ position: clan.position + 1 })
          .eq("id", clan.id);
      }

      const { error } = await supabase.from("clans").insert({
        position: newPosition,
        name: formData.name.trim(),
        tag: formData.tag.trim() || null,
        leader: formData.leader.trim() || "Sem líder",
        members: formData.members,
        wins: formData.wins,
        score: formData.score,
      });

      if (error) {
        toast.error("Erro ao adicionar clã");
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
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="w-20 text-center font-bold">Posição</TableHead>
                <TableHead className="min-w-[200px] font-bold">Clã</TableHead>
                <TableHead className="min-w-[150px] font-bold">Líder</TableHead>
                <TableHead className="w-28 text-center font-bold">Pontos</TableHead>
                <TableHead className="w-28 text-center font-bold">Membros</TableHead>
                <TableHead className="w-28 text-center font-bold">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clans.map((clan) => (
                <TableRow key={clan.id} className="hover:bg-muted/30 transition-colors">
                  <TableCell className="text-center">
                    <div className={`flex items-center justify-center gap-1 font-bold ${getMedalColor(clan.position)}`}>
                      {clan.position <= 3 ? (
                        <Trophy className={`w-5 h-5 ${getMedalColor(clan.position)}`} />
                      ) : (
                        <span className="text-lg">{clan.position}º</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-2">
                        {clan.tag && (
                          <span className="text-primary font-bold bg-primary/10 px-2 py-0.5 rounded text-sm">
                            {clan.tag}
                          </span>
                        )}
                        <span className="font-semibold text-foreground">{clan.name}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Crown className="w-4 h-4 text-yellow-500 flex-shrink-0" />
                      <span className="text-muted-foreground truncate">{clan.leader}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="font-bold text-primary">{clan.score.toLocaleString()}</span>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="text-muted-foreground">{clan.members}</span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-center gap-1">
                      <Button 
                        size="icon" 
                        variant="ghost" 
                        onClick={() => handleEdit(clan)}
                        className="h-8 w-8 hover:bg-primary/20"
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button 
                        size="icon" 
                        variant="ghost" 
                        onClick={() => handleDelete(clan.id)}
                        className="h-8 w-8 hover:bg-destructive/20 text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {clans.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground py-12">
                    <Trophy className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    Nenhum clã cadastrado
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
};

export default AdminClans;
