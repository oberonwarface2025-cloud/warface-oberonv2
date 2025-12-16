import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Ban, Plus, Pencil, Trash2, Search } from "lucide-react";
import { toast } from "sonner";

interface BanRecord {
  id: string;
  nick: string;
  reason: string;
  banned_at: string;
  status: string;
}

const AdminBans = () => {
  const [bans, setBans] = useState<BanRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingBan, setEditingBan] = useState<BanRecord | null>(null);
  const [formData, setFormData] = useState({
    nick: "",
    reason: "",
    status: "active",
  });

  useEffect(() => {
    fetchBans();
  }, []);

  const fetchBans = async () => {
    try {
      const { data, error } = await supabase
        .from("bans")
        .select("*")
        .order("banned_at", { ascending: false });

      if (error) throw error;
      setBans(data || []);
    } catch (error) {
      console.error("Error fetching bans:", error);
      toast.error("Erro ao carregar banimentos");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!formData.nick || !formData.reason) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }

    try {
      if (editingBan) {
        const { error } = await supabase
          .from("bans")
          .update({
            nick: formData.nick,
            reason: formData.reason,
            status: formData.status,
            updated_at: new Date().toISOString(),
          })
          .eq("id", editingBan.id);

        if (error) throw error;
        toast.success("Banimento atualizado com sucesso!");
      } else {
        const { error } = await supabase.from("bans").insert({
          nick: formData.nick,
          reason: formData.reason,
          status: formData.status,
        });

        if (error) throw error;
        toast.success("Banimento adicionado com sucesso!");
      }

      setIsDialogOpen(false);
      resetForm();
      fetchBans();
    } catch (error) {
      console.error("Error saving ban:", error);
      toast.error("Erro ao salvar banimento");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza que deseja remover este banimento?")) return;

    try {
      const { error } = await supabase.from("bans").delete().eq("id", id);
      if (error) throw error;
      toast.success("Banimento removido com sucesso!");
      fetchBans();
    } catch (error) {
      console.error("Error deleting ban:", error);
      toast.error("Erro ao remover banimento");
    }
  };

  const handleEdit = (ban: BanRecord) => {
    setEditingBan(ban);
    setFormData({
      nick: ban.nick,
      reason: ban.reason,
      status: ban.status,
    });
    setIsDialogOpen(true);
  };

  const resetForm = () => {
    setEditingBan(null);
    setFormData({ nick: "", reason: "", status: "active" });
  };

  const filteredBans = bans.filter((ban) =>
    ban.nick.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge variant="destructive">Ativo</Badge>;
      case "expired":
        return <Badge variant="secondary">Expirado</Badge>;
      case "appealed":
        return <Badge variant="outline">Apelado</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Ban className="w-5 h-5 text-destructive" />
              <CardTitle>Gerenciar Banimentos</CardTitle>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={(open) => {
              setIsDialogOpen(open);
              if (!open) resetForm();
            }}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="w-4 h-4" />
                  Novo Banimento
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>
                    {editingBan ? "Editar Banimento" : "Novo Banimento"}
                  </DialogTitle>
                  <DialogDescription>
                    {editingBan
                      ? "Atualize as informações do banimento."
                      : "Adicione um novo jogador à lista de banidos."}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="nick">Nick do Jogador *</Label>
                    <Input
                      id="nick"
                      value={formData.nick}
                      onChange={(e) =>
                        setFormData({ ...formData, nick: e.target.value })
                      }
                      placeholder="Nome do jogador"
                    />
                  </div>
                  <div>
                    <Label htmlFor="reason">Motivo *</Label>
                    <Textarea
                      id="reason"
                      value={formData.reason}
                      onChange={(e) =>
                        setFormData({ ...formData, reason: e.target.value })
                      }
                      placeholder="Descreva o motivo do banimento"
                      rows={3}
                    />
                  </div>
                  <div>
                    <Label htmlFor="status">Status</Label>
                    <Select
                      value={formData.status}
                      onValueChange={(value) =>
                        setFormData({ ...formData, status: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Ativo</SelectItem>
                        <SelectItem value="expired">Expirado</SelectItem>
                        <SelectItem value="appealed">Apelado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button onClick={handleSubmit}>
                    {editingBan ? "Salvar" : "Adicionar"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
          <CardDescription>
            Gerencie a lista de jogadores banidos do servidor.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Search */}
          <div className="relative mb-4 max-w-sm">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nick..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Table */}
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Carregando...
            </div>
          ) : filteredBans.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {searchTerm ? "Nenhum resultado encontrado" : "Nenhum banimento cadastrado"}
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nick</TableHead>
                    <TableHead>Motivo</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[100px]">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredBans.map((ban) => (
                    <TableRow key={ban.id}>
                      <TableCell className="font-medium">{ban.nick}</TableCell>
                      <TableCell className="max-w-xs truncate">{ban.reason}</TableCell>
                      <TableCell>
                        {new Date(ban.banned_at).toLocaleDateString("pt-BR")}
                      </TableCell>
                      <TableCell>{getStatusBadge(ban.status)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(ban)}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(ban.id)}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminBans;
