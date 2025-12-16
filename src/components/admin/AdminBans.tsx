import { useState, useEffect } from "react";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Ban, Plus, Pencil, Trash2, Search, CalendarIcon } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface BanRecord {
  id: string;
  nick: string;
  reason: string;
  banned_at: string;
  status: string;
  expires_at: string | null;
  is_permanent: boolean;
}

const BAN_REASONS = [
  "OFENSA",
  "USO INDEVIDO",
  "VIOLAÇÃO",
  "USO DE HACKER",
  "NICK INAPROPRIADO",
  "BANIMENTO TEMPORARIO EM ANALISE",
  "FLOOD",
  "DENUNCIA",
  "RACISMO",
];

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
  const [banDate, setBanDate] = useState<Date | undefined>(new Date());
  const [banHours, setBanHours] = useState<string>("");
  const [isPermanent, setIsPermanent] = useState(true);
  const [expiresAt, setExpiresAt] = useState<Date | undefined>(undefined);

  const isTemporaryReason = formData.reason === "BANIMENTO TEMPORARIO EM ANALISE";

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
      // Combine date with optional hours
      let bannedAt = banDate ? new Date(banDate) : new Date();
      if (banHours) {
        const hours = parseInt(banHours, 10);
        if (!isNaN(hours)) {
          bannedAt.setHours(bannedAt.getHours() + hours);
        }
      }

      if (editingBan) {
        const { error } = await supabase
          .from("bans")
          .update({
            nick: formData.nick,
            reason: formData.reason,
            status: formData.status,
            banned_at: bannedAt.toISOString(),
            is_permanent: isTemporaryReason ? isPermanent : true,
            expires_at: isTemporaryReason && !isPermanent && expiresAt ? expiresAt.toISOString() : null,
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
          banned_at: bannedAt.toISOString(),
          is_permanent: isTemporaryReason ? isPermanent : true,
          expires_at: isTemporaryReason && !isPermanent && expiresAt ? expiresAt.toISOString() : null,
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
    setBanDate(new Date(ban.banned_at));
    setBanHours("");
    setIsPermanent(ban.is_permanent ?? true);
    setExpiresAt(ban.expires_at ? new Date(ban.expires_at) : undefined);
    setIsDialogOpen(true);
  };

  const resetForm = () => {
    setEditingBan(null);
    setFormData({ nick: "", reason: "", status: "active" });
    setBanDate(new Date());
    setBanHours("");
    setIsPermanent(true);
    setExpiresAt(undefined);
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
                    <Select
                      value={formData.reason}
                      onValueChange={(value) =>
                        setFormData({ ...formData, reason: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o motivo" />
                      </SelectTrigger>
                      <SelectContent>
                        {BAN_REASONS.map((reason) => (
                          <SelectItem key={reason} value={reason}>
                            {reason}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {/* Conditional fields for temporary ban */}
                  {isTemporaryReason && (
                    <>
                      <div className="space-y-3">
                        <Label>Tipo de Banimento</Label>
                        <RadioGroup
                          value={isPermanent ? "permanent" : "temporary"}
                          onValueChange={(value) => setIsPermanent(value === "permanent")}
                          className="flex flex-col space-y-2"
                        >
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="permanent" id="permanent" />
                            <Label htmlFor="permanent" className="cursor-pointer">Banimento Permanente</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="temporary" id="temporary" />
                            <Label htmlFor="temporary" className="cursor-pointer">Banimento Temporário (até uma data)</Label>
                          </div>
                        </RadioGroup>
                      </div>
                      
                      {!isPermanent && (
                        <div>
                          <Label>Data de Expiração *</Label>
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                className={cn(
                                  "w-full justify-start text-left font-normal",
                                  !expiresAt && "text-muted-foreground"
                                )}
                              >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {expiresAt ? format(expiresAt, "dd/MM/yyyy") : <span>Selecione a data de expiração</span>}
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar
                                mode="single"
                                selected={expiresAt}
                                onSelect={setExpiresAt}
                                initialFocus
                                className={cn("p-3 pointer-events-auto")}
                              />
                            </PopoverContent>
                          </Popover>
                        </div>
                      )}
                    </>
                  )}

                  <div>
                    <Label>Data do Banimento</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !banDate && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {banDate ? format(banDate, "dd/MM/yyyy") : <span>Selecione a data</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={banDate}
                          onSelect={setBanDate}
                          initialFocus
                          className={cn("p-3 pointer-events-auto")}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div>
                    <Label htmlFor="hours">Horas Adicionais (opcional)</Label>
                    <Input
                      id="hours"
                      type="number"
                      min="0"
                      value={banHours}
                      onChange={(e) => setBanHours(e.target.value)}
                      placeholder="Ex: 24 (adiciona horas à data)"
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
                    <TableHead>Data do Ban</TableHead>
                    <TableHead>Duração</TableHead>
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
                      <TableCell>
                        {ban.is_permanent ? (
                          <Badge variant="destructive">PERMANENTE</Badge>
                        ) : ban.expires_at ? (
                          <span className="text-sm">
                            Até {new Date(ban.expires_at).toLocaleDateString("pt-BR")}
                          </span>
                        ) : (
                          <Badge variant="secondary">-</Badge>
                        )}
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
