import { useState, useEffect } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Ban, Plus, Pencil, Trash2, Search, CalendarIcon, History, User, Shield, MessageSquareX, AlertTriangle, Clock } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// =============== TYPES ===============
interface BanRecord {
  id: string;
  nick: string;
  reason: string;
  banned_at: string;
  status: string;
  expires_at: string | null;
  is_permanent: boolean;
  source: 'bans' | 'ban_history';
  category?: 'account' | 'chat';
}

interface BanHistoryRecord {
  id: string;
  nick: string;
  category: 'account' | 'chat';
  ban_type: 'temporary' | 'permanent';
  ban_number: number;
  reason: string;
  duration_days: number | null;
  banned_at: string;
  expires_at: string | null;
  created_by: string | null;
  admin_nick: string | null;
  status: 'active' | 'expired' | 'removed';
  created_at: string;
}

interface UserBanSummary {
  nick: string;
  totalBans: number;
  accountBans: number;
  chatBans: number;
  hasPermanentBan: boolean;
  bans: BanHistoryRecord[];
}

// =============== CONSTANTS ===============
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
  "DIVULGAÇÃO INAPROPRIADA",
  "DENUNCIA INDEVIDA",
  "FEZ O L",
  "COMPORTAMENTO TÓXICO",
  "SPAM",
];

const DURATION_OPTIONS = [
  { value: 1, label: "1 dia" },
  { value: 3, label: "3 dias" },
  { value: 7, label: "7 dias" },
  { value: 14, label: "14 dias" },
  { value: 30, label: "30 dias" },
  { value: 60, label: "60 dias" },
  { value: 90, label: "90 dias" },
];

// =============== MAIN COMPONENT ===============
const AdminBans = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"list" | "history">("list");
  
  // Legacy bans state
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

  // Ban history state
  const [historyBans, setHistoryBans] = useState<BanHistoryRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historySearchTerm, setHistorySearchTerm] = useState("");
  const [isHistoryDialogOpen, setIsHistoryDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserBanSummary | null>(null);
  const [adminNick, setAdminNick] = useState<string>("");
  
  // History form state
  const [formNick, setFormNick] = useState("");
  const [formCategory, setFormCategory] = useState<'account' | 'chat'>('account');
  const [formBanType, setFormBanType] = useState<'temporary' | 'permanent'>('temporary');
  const [formReason, setFormReason] = useState("");
  const [formDuration, setFormDuration] = useState<number>(7);

  useEffect(() => {
    fetchBans();
    fetchHistoryBans();
    fetchAdminNick();
  }, []);

  // =============== LEGACY BANS FUNCTIONS ===============
  const fetchBans = async () => {
    try {
      // Fetch from bans table
      const { data: bansData, error: bansError } = await supabase
        .from("bans")
        .select("*")
        .order("created_at", { ascending: false })
        .order("banned_at", { ascending: false });

      if (bansError) throw bansError;

      // Fetch chat bans from ban_history
      const { data: chatBansData, error: chatBansError } = await supabase
        .from("ban_history")
        .select("*")
        .eq("category", "chat")
        .neq("status", "removed")
        .order("created_at", { ascending: false });

      if (chatBansError) throw chatBansError;

      // Map bans table data
      const mappedBans: BanRecord[] = (bansData || []).map((ban) => ({
        id: ban.id,
        nick: ban.nick,
        reason: ban.reason,
        banned_at: ban.banned_at || ban.created_at,
        status: ban.status,
        expires_at: ban.expires_at,
        is_permanent: ban.is_permanent ?? true,
        source: 'bans' as const,
      }));

      // Map chat bans from ban_history
      const mappedChatBans: BanRecord[] = (chatBansData || []).map((ban) => ({
        id: ban.id,
        nick: ban.nick,
        reason: ban.reason,
        banned_at: ban.banned_at,
        status: ban.status,
        expires_at: ban.expires_at,
        is_permanent: ban.ban_type === 'permanent',
        source: 'ban_history' as const,
        category: 'chat' as const,
      }));

      // Combine and sort by date
      const allBans = [...mappedBans, ...mappedChatBans].sort((a, b) => 
        new Date(b.banned_at).getTime() - new Date(a.banned_at).getTime()
      );

      setBans(allBans);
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
            is_permanent: isPermanent,
            expires_at: !isPermanent && expiresAt ? expiresAt.toISOString() : null,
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
          is_permanent: isPermanent,
          expires_at: !isPermanent && expiresAt ? expiresAt.toISOString() : null,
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

  const handleDelete = async (id: string, source: 'bans' | 'ban_history') => {
    if (!confirm("Tem certeza que deseja remover este banimento?")) return;

    try {
      if (source === 'bans') {
        const { error } = await supabase.from("bans").delete().eq("id", id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("ban_history").delete().eq("id", id);
        if (error) throw error;
      }
      toast.success("Banimento removido com sucesso!");
      fetchBans();
      fetchHistoryBans();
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

  // =============== HISTORY FUNCTIONS ===============
  const fetchAdminNick = async () => {
    if (!user?.id) return;
    const { data } = await supabase
      .from("profiles")
      .select("nick")
      .eq("id", user.id)
      .maybeSingle();
    if (data?.nick) setAdminNick(data.nick);
  };

  const fetchHistoryBans = async () => {
    try {
      const { data, error } = await supabase
        .from("ban_history")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setHistoryBans((data as BanHistoryRecord[]) || []);
    } catch (error) {
      console.error("Error fetching ban history:", error);
      toast.error("Erro ao carregar histórico de banimentos");
    } finally {
      setHistoryLoading(false);
    }
  };

  const getUserSummaries = (): UserBanSummary[] => {
    const userMap = new Map<string, UserBanSummary>();

    historyBans.forEach(ban => {
      const nickLower = ban.nick.toLowerCase();
      if (!userMap.has(nickLower)) {
        userMap.set(nickLower, {
          nick: ban.nick,
          totalBans: 0,
          accountBans: 0,
          chatBans: 0,
          hasPermanentBan: false,
          bans: []
        });
      }
      const summary = userMap.get(nickLower)!;
      summary.bans.push(ban);
      summary.totalBans++;
      if (ban.category === 'account') {
        summary.accountBans++;
        if (ban.ban_type === 'permanent') {
          summary.hasPermanentBan = true;
        }
      } else {
        summary.chatBans++;
      }
    });

    return Array.from(userMap.values());
  };

  const filteredUsers = getUserSummaries().filter(u =>
    u.nick.toLowerCase().includes(historySearchTerm.toLowerCase())
  );

  const getAccountBanCount = (nick: string): number => {
    return historyBans.filter(b => 
      b.nick.toLowerCase() === nick.toLowerCase() && 
      b.category === 'account' &&
      b.status !== 'removed'
    ).length;
  };

  const hasPermanentAccountBan = (nick: string): boolean => {
    return historyBans.some(b => 
      b.nick.toLowerCase() === nick.toLowerCase() && 
      b.category === 'account' &&
      b.ban_type === 'permanent' &&
      b.status !== 'removed'
    );
  };

  const handleHistorySubmit = async () => {
    if (!formNick || !formReason) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }

    const accountBanCount = getAccountBanCount(formNick);
    const hasPermanent = hasPermanentAccountBan(formNick);

    if (hasPermanent && formCategory === 'account') {
      toast.error("Este usuário já possui banimento permanente de conta. Não pode receber novos banimentos de conta.");
      return;
    }

    if (formCategory === 'account' && accountBanCount >= 3) {
      toast.error("Este usuário já atingiu o limite de 3 banimentos de conta.");
      return;
    }

    let banNumber = 1;
    let finalBanType = formBanType;

    if (formCategory === 'account') {
      banNumber = accountBanCount + 1;
      if (banNumber === 3) {
        finalBanType = 'permanent';
      }
    }

    let expiresAtDate: string | null = null;
    if (finalBanType === 'temporary' && formDuration) {
      const expireDate = new Date();
      expireDate.setDate(expireDate.getDate() + formDuration);
      expiresAtDate = expireDate.toISOString();
    }

    try {
      const { error } = await supabase.from("ban_history").insert({
        nick: formNick,
        category: formCategory,
        ban_type: finalBanType,
        ban_number: banNumber,
        reason: formReason,
        duration_days: finalBanType === 'temporary' ? formDuration : null,
        expires_at: expiresAtDate,
        created_by: user?.id,
        admin_nick: adminNick || 'Admin',
        status: 'active'
      });

      if (error) throw error;

      toast.success(`Banimento #${banNumber} adicionado com sucesso!`);
      setIsHistoryDialogOpen(false);
      resetHistoryForm();
      fetchHistoryBans();
    } catch (error) {
      console.error("Error creating ban:", error);
      toast.error("Erro ao criar banimento");
    }
  };

  const handleHistoryDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from("ban_history")
        .update({ status: 'removed' })
        .eq("id", id);

      if (error) throw error;
      toast.success("Banimento removido com sucesso!");
      fetchHistoryBans();
      if (selectedUser) {
        const updated = getUserSummaries().find(u => 
          u.nick.toLowerCase() === selectedUser.nick.toLowerCase()
        );
        setSelectedUser(updated || null);
      }
    } catch (error) {
      console.error("Error deleting ban:", error);
      toast.error("Erro ao remover banimento");
    }
  };

  const handleDeleteAllUserBans = async (nick: string) => {
    try {
      const { error } = await supabase
        .from("ban_history")
        .delete()
        .ilike("nick", nick);

      if (error) throw error;
      toast.success(`Todos os banimentos de ${nick} foram apagados!`);
      fetchHistoryBans();
      setSelectedUser(null);
    } catch (error) {
      console.error("Error deleting all bans:", error);
      toast.error("Erro ao apagar banimentos");
    }
  };

  const handlePermanentDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from("ban_history")
        .delete()
        .eq("id", id);

      if (error) throw error;
      toast.success("Banimento apagado permanentemente!");
      fetchHistoryBans();
      if (selectedUser) {
        const updated = getUserSummaries().find(u => 
          u.nick.toLowerCase() === selectedUser.nick.toLowerCase()
        );
        setSelectedUser(updated || null);
      }
    } catch (error) {
      console.error("Error deleting ban:", error);
      toast.error("Erro ao apagar banimento");
    }
  };

  const resetHistoryForm = () => {
    setFormNick("");
    setFormCategory('account');
    setFormBanType('temporary');
    setFormReason("");
    setFormDuration(7);
  };

  const openNewHistoryBanDialog = (nick?: string) => {
    resetHistoryForm();
    if (nick) setFormNick(nick);
    setIsHistoryDialogOpen(true);
  };

  const getCategoryBadge = (category: 'account' | 'chat') => {
    if (category === 'account') {
      return <Badge variant="destructive" className="gap-1"><Shield className="w-3 h-3" /> Conta</Badge>;
    }
    return <Badge variant="secondary" className="gap-1"><MessageSquareX className="w-3 h-3" /> Chat</Badge>;
  };

  const getTypeBadge = (type: 'temporary' | 'permanent') => {
    if (type === 'permanent') {
      return <Badge className="bg-red-600 hover:bg-red-700 gap-1"><Ban className="w-3 h-3" /> Permanente</Badge>;
    }
    return <Badge variant="outline" className="gap-1"><Clock className="w-3 h-3" /> Temporário</Badge>;
  };

  const getHistoryStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge variant="destructive">Ativo</Badge>;
      case 'expired':
        return <Badge variant="secondary">Expirado</Badge>;
      case 'removed':
        return <Badge variant="outline">Removido</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const getUserTags = (summary: UserBanSummary) => {
    const tags: JSX.Element[] = [];
    
    if (summary.accountBans >= 2) {
      tags.push(
        <Badge key="reincidente" className="bg-orange-500 hover:bg-orange-600 gap-1">
          <AlertTriangle className="w-3 h-3" /> Reincidente
        </Badge>
      );
    }
    
    if (summary.hasPermanentBan) {
      tags.push(
        <Badge key="permanente" className="bg-red-600 hover:bg-red-700 gap-1">
          <Ban className="w-3 h-3" /> Ban Permanente
        </Badge>
      );
    }
    
    if (summary.chatBans > 0) {
      tags.push(
        <Badge key="chat" variant="secondary" className="gap-1">
          <MessageSquareX className="w-3 h-3" /> Ban de Chat ({summary.chatBans})
        </Badge>
      );
    }

    return tags;
  };

  const nextBanNumber = () => {
    if (formCategory === 'chat') return null;
    return getAccountBanCount(formNick) + 1;
  };

  // =============== RENDER ===============
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Ban className="w-5 h-5 text-destructive" />
              <CardTitle>Gerenciar Banimentos</CardTitle>
            </div>
          </div>
          <CardDescription>
            Gerencie a lista de jogadores banidos e o histórico completo de banimentos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "list" | "history")} className="w-full">
            <TabsList className="grid w-full max-w-md grid-cols-2 mb-6">
              <TabsTrigger value="list" className="gap-2">
                <Ban className="w-4 h-4" />
                Lista de Banidos
              </TabsTrigger>
              <TabsTrigger value="history" className="gap-2">
                <History className="w-4 h-4" />
                Histórico (3 Strikes)
              </TabsTrigger>
            </TabsList>

            {/* TAB: Lista de Banidos */}
            <TabsContent value="list" className="space-y-4">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="relative max-w-sm flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar por nick..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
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
                        <TableHead>Tipo</TableHead>
                        <TableHead>Motivo</TableHead>
                        <TableHead>Data do Ban</TableHead>
                        <TableHead>Duração</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="w-[100px]">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredBans.map((ban) => (
                        <TableRow key={`${ban.source}-${ban.id}`}>
                          <TableCell className="font-medium">{ban.nick}</TableCell>
                          <TableCell>
                            {ban.category === 'chat' ? (
                              <Badge variant="secondary" className="gap-1">
                                <MessageSquareX className="w-3 h-3" />
                                Chat
                              </Badge>
                            ) : (
                              <Badge variant="destructive" className="gap-1">
                                <Shield className="w-3 h-3" />
                                Conta
                              </Badge>
                            )}
                          </TableCell>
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
                              {ban.source === 'bans' && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleEdit(ban)}
                                  title="Editar"
                                >
                                  <Pencil className="w-4 h-4" />
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDelete(ban.id, ban.source)}
                                title="Apagar"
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
            </TabsContent>

            {/* TAB: Histórico de Banimentos */}
            <TabsContent value="history" className="space-y-4">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="relative max-w-sm flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar por nick..."
                    value={historySearchTerm}
                    onChange={(e) => setHistorySearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Dialog open={isHistoryDialogOpen} onOpenChange={(open) => {
                  setIsHistoryDialogOpen(open);
                  if (!open) resetHistoryForm();
                }}>
                  <DialogTrigger asChild>
                    <Button className="gap-2">
                      <Plus className="w-4 h-4" />
                      Novo Banimento
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-lg">
                    <DialogHeader>
                      <DialogTitle>Novo Banimento</DialogTitle>
                      <DialogDescription>
                        Adicione um novo banimento ao histórico do jogador. Máximo de 3 banimentos de conta.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="histNick">Nick do Jogador *</Label>
                        <Input
                          id="histNick"
                          value={formNick}
                          onChange={(e) => setFormNick(e.target.value)}
                          placeholder="Nome do jogador"
                        />
                        {formNick && (
                          <div className="mt-2 text-sm text-muted-foreground">
                            {hasPermanentAccountBan(formNick) ? (
                              <span className="text-destructive font-medium">
                                ⚠️ Este usuário já possui banimento permanente de conta
                              </span>
                            ) : (
                              <>Banimentos de conta: {getAccountBanCount(formNick)}/3</>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="space-y-3">
                        <Label>Categoria de Banimento</Label>
                        <RadioGroup
                          value={formCategory}
                          onValueChange={(v) => {
                            setFormCategory(v as 'account' | 'chat');
                            if (v === 'chat') {
                              setFormBanType('temporary');
                            }
                          }}
                          className="flex gap-4"
                        >
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem 
                              value="account" 
                              id="cat-account"
                              disabled={hasPermanentAccountBan(formNick)}
                            />
                            <Label htmlFor="cat-account" className="cursor-pointer flex items-center gap-1">
                              <Shield className="w-4 h-4" /> Banimento de Conta
                            </Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="chat" id="cat-chat" />
                            <Label htmlFor="cat-chat" className="cursor-pointer flex items-center gap-1">
                              <MessageSquareX className="w-4 h-4" /> Banimento de Chat
                            </Label>
                          </div>
                        </RadioGroup>
                      </div>

                      <div className="space-y-3">
                        <Label>Tipo de Banimento</Label>
                        {formCategory === 'account' && nextBanNumber() === 3 ? (
                          <div className="p-3 bg-destructive/10 border border-destructive/30 rounded-lg">
                            <p className="text-sm text-destructive font-medium flex items-center gap-2">
                              <Ban className="w-4 h-4" />
                              3º banimento de conta é automaticamente PERMANENTE
                            </p>
                          </div>
                        ) : (
                          <RadioGroup
                            value={formBanType}
                            onValueChange={(v) => setFormBanType(v as 'temporary' | 'permanent')}
                            className="flex gap-4"
                          >
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="temporary" id="type-temp" />
                              <Label htmlFor="type-temp" className="cursor-pointer flex items-center gap-1">
                                <Clock className="w-4 h-4" /> Temporário
                              </Label>
                            </div>
                            {formCategory === 'account' && (
                              <div className="flex items-center space-x-2">
                                <RadioGroupItem value="permanent" id="type-perm" />
                                <Label htmlFor="type-perm" className="cursor-pointer flex items-center gap-1">
                                  <Ban className="w-4 h-4" /> Permanente
                                </Label>
                              </div>
                            )}
                          </RadioGroup>
                        )}
                      </div>

                      {formBanType === 'temporary' && !(formCategory === 'account' && nextBanNumber() === 3) && (
                        <div>
                          <Label>Período do Banimento</Label>
                          <Select
                            value={formDuration.toString()}
                            onValueChange={(v) => setFormDuration(parseInt(v))}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Selecione o período" />
                            </SelectTrigger>
                            <SelectContent>
                              {DURATION_OPTIONS.map(opt => (
                                <SelectItem key={opt.value} value={opt.value.toString()}>
                                  {opt.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}

                      <div>
                        <Label htmlFor="histReason">Motivo *</Label>
                        <Select value={formReason} onValueChange={setFormReason}>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione o motivo" />
                          </SelectTrigger>
                          <SelectContent>
                            {BAN_REASONS.map(reason => (
                              <SelectItem key={reason} value={reason}>
                                {reason}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {formNick && formCategory === 'account' && (
                        <div className="p-3 bg-muted rounded-lg">
                          <p className="text-sm">
                            Este será o <strong>banimento #{nextBanNumber()}</strong> de conta deste jogador.
                            {nextBanNumber() === 3 && (
                              <span className="text-destructive"> (Banimento Permanente)</span>
                            )}
                          </p>
                        </div>
                      )}
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setIsHistoryDialogOpen(false)}>
                        Cancelar
                      </Button>
                      <Button 
                        onClick={handleHistorySubmit}
                        disabled={hasPermanentAccountBan(formNick) && formCategory === 'account'}
                      >
                        Adicionar Banimento
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>

              <p className="text-sm text-muted-foreground">
                Sistema completo de histórico de banimentos. Cada jogador pode ter no máximo 3 banimentos de conta.
              </p>

              {historyLoading ? (
                <div className="text-center py-8 text-muted-foreground">
                  Carregando...
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  {historySearchTerm ? "Nenhum resultado encontrado" : "Nenhum banimento cadastrado"}
                </div>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Jogador</TableHead>
                        <TableHead>Banimentos de Conta</TableHead>
                        <TableHead>Banimentos de Chat</TableHead>
                        <TableHead>Tags</TableHead>
                        <TableHead className="w-[140px]">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredUsers.map((summary) => (
                        <TableRow key={summary.nick}>
                          <TableCell className="font-medium flex items-center gap-2">
                            <User className="w-4 h-4 text-muted-foreground" />
                            {summary.nick}
                          </TableCell>
                          <TableCell>
                            <span className={summary.accountBans >= 3 ? "text-destructive font-bold" : ""}>
                              {summary.accountBans}/3
                            </span>
                          </TableCell>
                          <TableCell>{summary.chatBans}</TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {getUserTags(summary)}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedUser(summary)}
                              >
                                <History className="w-4 h-4 mr-1" />
                                Ver
                              </Button>
                              {!summary.hasPermanentBan && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => openNewHistoryBanDialog(summary.nick)}
                                  title="Adicionar banimento"
                                >
                                  <Plus className="w-4 h-4" />
                                </Button>
                              )}
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    title="Apagar todos os banimentos deste jogador"
                                  >
                                    <Trash2 className="w-4 h-4 text-destructive" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Apagar todos os banimentos?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Esta ação irá apagar permanentemente todos os {summary.totalBans} banimento(s) do jogador <strong>{summary.nick}</strong>. Esta ação não pode ser desfeita.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDeleteAllUserBans(summary.nick)}
                                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                    >
                                      Apagar Todos
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* User History Dialog */}
      <Dialog open={!!selectedUser} onOpenChange={(open) => !open && setSelectedUser(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              Histórico de {selectedUser?.nick}
            </DialogTitle>
            <DialogDescription>
              <div className="flex flex-wrap gap-2 mt-2">
                {selectedUser && getUserTags(selectedUser)}
              </div>
            </DialogDescription>
          </DialogHeader>
          
          {selectedUser && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <Card className="p-4">
                  <div className="text-2xl font-bold">{selectedUser.totalBans}</div>
                  <div className="text-sm text-muted-foreground">Total de Banimentos</div>
                </Card>
                <Card className="p-4">
                  <div className="text-2xl font-bold text-destructive">{selectedUser.accountBans}/3</div>
                  <div className="text-sm text-muted-foreground">Banimentos de Conta</div>
                </Card>
                <Card className="p-4">
                  <div className="text-2xl font-bold">{selectedUser.chatBans}</div>
                  <div className="text-sm text-muted-foreground">Banimentos de Chat</div>
                </Card>
              </div>

              <Tabs defaultValue="all" className="w-full">
                <TabsList>
                  <TabsTrigger value="all">Todos</TabsTrigger>
                  <TabsTrigger value="account">Conta</TabsTrigger>
                  <TabsTrigger value="chat">Chat</TabsTrigger>
                </TabsList>
                
                <TabsContent value="all" className="mt-4">
                  <BanHistoryList 
                    bans={selectedUser.bans} 
                    onDelete={handleHistoryDelete}
                    onPermanentDelete={handlePermanentDelete}
                    getCategoryBadge={getCategoryBadge}
                    getTypeBadge={getTypeBadge}
                    getStatusBadge={getHistoryStatusBadge}
                  />
                </TabsContent>
                <TabsContent value="account" className="mt-4">
                  <BanHistoryList 
                    bans={selectedUser.bans.filter(b => b.category === 'account')} 
                    onDelete={handleHistoryDelete}
                    onPermanentDelete={handlePermanentDelete}
                    getCategoryBadge={getCategoryBadge}
                    getTypeBadge={getTypeBadge}
                    getStatusBadge={getHistoryStatusBadge}
                  />
                </TabsContent>
                <TabsContent value="chat" className="mt-4">
                  <BanHistoryList 
                    bans={selectedUser.bans.filter(b => b.category === 'chat')} 
                    onDelete={handleHistoryDelete}
                    onPermanentDelete={handlePermanentDelete}
                    getCategoryBadge={getCategoryBadge}
                    getTypeBadge={getTypeBadge}
                    getStatusBadge={getHistoryStatusBadge}
                  />
                </TabsContent>
              </Tabs>

              {!selectedUser.hasPermanentBan && (
                <div className="flex justify-end">
                  <Button onClick={() => openNewHistoryBanDialog(selectedUser.nick)} className="gap-2">
                    <Plus className="w-4 h-4" />
                    Adicionar Banimento
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

// =============== SUB-COMPONENT ===============
interface BanHistoryListProps {
  bans: BanHistoryRecord[];
  onDelete: (id: string) => void;
  onPermanentDelete: (id: string) => void;
  getCategoryBadge: (category: 'account' | 'chat') => JSX.Element;
  getTypeBadge: (type: 'temporary' | 'permanent') => JSX.Element;
  getStatusBadge: (status: string) => JSX.Element;
}

const BanHistoryList = ({ bans, onDelete, onPermanentDelete, getCategoryBadge, getTypeBadge, getStatusBadge }: BanHistoryListProps) => {
  if (bans.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        Nenhum banimento nesta categoria
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {bans.map((ban) => (
        <Card key={ban.id} className={`p-4 ${ban.status === 'removed' ? 'opacity-50' : ''}`}>
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                {getCategoryBadge(ban.category)}
                {getTypeBadge(ban.ban_type)}
                {getStatusBadge(ban.status)}
                {ban.category === 'account' && (
                  <Badge variant="outline">#{ban.ban_number}</Badge>
                )}
              </div>
              <div className="text-sm">
                <strong>Motivo:</strong> {ban.reason}
              </div>
              <div className="text-sm text-muted-foreground">
                <strong>Data:</strong> {format(new Date(ban.banned_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                {ban.expires_at && (
                  <> • <strong>Expira:</strong> {format(new Date(ban.expires_at), "dd/MM/yyyy", { locale: ptBR })}</>
                )}
                {ban.duration_days && (
                  <> • <strong>Duração:</strong> {ban.duration_days} dias</>
                )}
              </div>
              <div className="text-sm text-muted-foreground">
                <strong>Admin:</strong> {ban.admin_nick || 'Desconhecido'}
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              {ban.status !== 'removed' && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onDelete(ban.id)}
                  title="Marcar como removido"
                >
                  <Trash2 className="w-4 h-4 text-orange-500" />
                </Button>
              )}
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Apagar permanentemente"
                  >
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Apagar Permanentemente?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Esta ação não pode ser desfeita. O registro será removido permanentemente do histórico.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => onPermanentDelete(ban.id)}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Apagar
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
};

export default AdminBans;
