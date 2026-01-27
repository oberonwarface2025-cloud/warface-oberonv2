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
  temporaryBans: number;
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
  
  // Bans list state
  const [bans, setBans] = useState<BanRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  // Edit dialog state (for legacy bans)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingBan, setEditingBan] = useState<BanRecord | null>(null);
  const [editFormData, setEditFormData] = useState({
    nick: "",
    reason: "",
    status: "active",
  });
  const [editIsPermanent, setEditIsPermanent] = useState(true);
  const [editExpiresAt, setEditExpiresAt] = useState<Date | undefined>(undefined);

  // Ban history state
  const [historyBans, setHistoryBans] = useState<BanHistoryRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historySearchTerm, setHistorySearchTerm] = useState("");
  const [selectedUser, setSelectedUser] = useState<UserBanSummary | null>(null);
  const [adminNick, setAdminNick] = useState<string>("");
  
  // =============== UNIFIED NEW BAN DIALOG STATE ===============
  const [isNewBanDialogOpen, setIsNewBanDialogOpen] = useState(false);
  const [formNick, setFormNick] = useState("");
  const [formCategory, setFormCategory] = useState<'account' | 'chat'>('account');
  const [formBanType, setFormBanType] = useState<'temporary' | 'permanent'>('temporary');
  const [formReason, setFormReason] = useState("");
  const [formDuration, setFormDuration] = useState<number>(7);
  const [formCustomExpiry, setFormCustomExpiry] = useState<Date | undefined>(undefined);
  const [formUseCustomExpiry, setFormUseCustomExpiry] = useState(false);
  const [formBanDate, setFormBanDate] = useState<Date | undefined>(undefined);

  useEffect(() => {
    fetchBans();
    fetchHistoryBans();
    fetchAdminNick();
  }, []);

  // =============== FETCH FUNCTIONS ===============
  const fetchBans = async () => {
    try {
      // Fetch legacy bans from 'bans' table
      const { data: bansData, error: bansError } = await supabase
        .from("bans")
        .select("*")
        .order("created_at", { ascending: false })
        .order("banned_at", { ascending: false });

      if (bansError) throw bansError;

      // Fetch ALL bans from ban_history (both chat and account)
      const { data: historyBansData, error: historyBansError } = await supabase
        .from("ban_history")
        .select("*")
        .neq("status", "removed")
        .order("created_at", { ascending: false });

      if (historyBansError) throw historyBansError;

      const mappedBans: BanRecord[] = (bansData || []).map((ban) => ({
        id: ban.id,
        nick: ban.nick,
        reason: ban.reason,
        banned_at: ban.banned_at || ban.created_at,
        status: ban.status,
        expires_at: ban.expires_at,
        is_permanent: ban.is_permanent ?? true,
        source: 'bans' as const,
        category: 'account' as const,
      }));

      const mappedHistoryBans: BanRecord[] = (historyBansData || []).map((ban) => ({
        id: ban.id,
        nick: ban.nick,
        reason: ban.reason,
        banned_at: ban.banned_at,
        status: ban.status,
        expires_at: ban.expires_at,
        is_permanent: ban.ban_type === 'permanent',
        source: 'ban_history' as const,
        category: ban.category as 'account' | 'chat',
      }));

      const allBans = [...mappedBans, ...mappedHistoryBans].sort((a, b) => 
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

  // =============== HELPER FUNCTIONS ===============
  const getAccountBanCount = (nick: string): number => {
    return historyBans.filter(b => 
      b.nick.toLowerCase() === nick.toLowerCase() && 
      b.category === 'account' &&
      b.status !== 'removed'
    ).length;
  };

  const getTotalBanCount = (nick: string): number => {
    return historyBans.filter(b => 
      b.nick.toLowerCase() === nick.toLowerCase() && 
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

  const getLastBanForUser = (nick: string): BanHistoryRecord | null => {
    const userBans = historyBans.filter(b => 
      b.nick.toLowerCase() === nick.toLowerCase() && 
      b.status !== 'removed'
    ).sort((a, b) => new Date(b.banned_at).getTime() - new Date(a.banned_at).getTime());
    return userBans.length > 0 ? userBans[0] : null;
  };

  const shouldShowPermanentWarning = (nick: string, category: 'account' | 'chat'): boolean => {
    const totalBans = getTotalBanCount(nick);
    return totalBans >= 2; // Se já tem 2, o próximo será o 3º = permanente
  };

  const nextBanNumber = (): number | null => {
    if (formCategory === 'chat') return null;
    return getAccountBanCount(formNick) + 1;
  };

  const getUserSummaries = (): UserBanSummary[] => {
    const userMap = new Map<string, UserBanSummary>();

    // Incluir banimentos da tabela ban_history
    historyBans.forEach(ban => {
      const nickLower = ban.nick.toLowerCase();
      if (!userMap.has(nickLower)) {
        userMap.set(nickLower, {
          nick: ban.nick,
          totalBans: 0,
          accountBans: 0,
          chatBans: 0,
          temporaryBans: 0,
          hasPermanentBan: false,
          bans: []
        });
      }
      const summary = userMap.get(nickLower)!;
      summary.bans.push(ban);
      summary.totalBans++;
      
      // Contabilizar banimentos temporários
      if (ban.ban_type === 'temporary') {
        summary.temporaryBans++;
      }
      
      if (ban.category === 'account') {
        summary.accountBans++;
        if (ban.ban_type === 'permanent') {
          summary.hasPermanentBan = true;
        }
      } else {
        summary.chatBans++;
      }
    });

    // Incluir banimentos da tabela legada 'bans' também
    bans.filter(b => b.source === 'bans').forEach(ban => {
      const nickLower = ban.nick.toLowerCase();
      if (!userMap.has(nickLower)) {
        userMap.set(nickLower, {
          nick: ban.nick,
          totalBans: 0,
          accountBans: 0,
          chatBans: 0,
          temporaryBans: 0,
          hasPermanentBan: false,
          bans: []
        });
      }
      const summary = userMap.get(nickLower)!;
      
      // Converter para BanHistoryRecord para adicionar ao array de bans
      const historyRecord: BanHistoryRecord = {
        id: ban.id,
        nick: ban.nick,
        category: 'account',
        ban_type: ban.is_permanent ? 'permanent' : 'temporary',
        ban_number: summary.accountBans + 1,
        reason: ban.reason,
        duration_days: null,
        banned_at: ban.banned_at,
        expires_at: ban.expires_at,
        created_by: null,
        admin_nick: null,
        status: ban.status as 'active' | 'expired' | 'removed',
        created_at: ban.banned_at
      };
      
      summary.bans.push(historyRecord);
      summary.totalBans++;
      summary.accountBans++;
      
      // Contabilizar banimentos temporários
      if (!ban.is_permanent) {
        summary.temporaryBans++;
      }
      
      if (ban.is_permanent) {
        summary.hasPermanentBan = true;
      }
    });

    return Array.from(userMap.values());
  };

  // Função para buscar sugestões de nicks que já foram banidos (inclui ambas as tabelas)
  const getNickSuggestions = (searchText: string): string[] => {
    if (!searchText || searchText.length < 2) return [];
    const historyNicks = historyBans.map(b => b.nick);
    const legacyNicks = bans.filter(b => b.source === 'bans').map(b => b.nick);
    const uniqueNicks = new Set([...historyNicks, ...legacyNicks]);
    return Array.from(uniqueNicks)
      .filter(nick => nick.toLowerCase().includes(searchText.toLowerCase()))
      .slice(0, 5);
  };

  const [nickSuggestions, setNickSuggestions] = useState<string[]>([]);

  // Atualizar sugestões quando o nick muda
  useEffect(() => {
    if (formNick.length >= 2) {
      setNickSuggestions(getNickSuggestions(formNick));
    } else {
      setNickSuggestions([]);
    }
  }, [formNick, historyBans]);

  const selectNickFromSuggestion = (nick: string) => {
    setFormNick(nick);
    setNickSuggestions([]);
    
    // Preencher informações do último ban
    const lastBan = getLastBanForUser(nick);
    if (lastBan) {
      toast.info(`Último ban: ${lastBan.reason} (${lastBan.category === 'chat' ? 'Chat' : 'Conta'}) em ${new Date(lastBan.banned_at).toLocaleDateString("pt-BR")}`);
    }
  };

  // =============== UNIFIED NEW BAN SUBMIT ===============
  const handleNewBanSubmit = async () => {
    if (!formNick || !formReason) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }

    const accountBanCount = getAccountBanCount(formNick);
    const totalBanCount = getTotalBanCount(formNick);
    const hasPermanent = hasPermanentAccountBan(formNick);

    if (hasPermanent && formCategory === 'account') {
      toast.error("Este usuário já possui banimento permanente de conta.");
      return;
    }

    if (formCategory === 'account' && accountBanCount >= 3) {
      toast.error("Este usuário já atingiu o limite de 3 banimentos de conta.");
      return;
    }

    let banNumber = 1;
    let finalBanType = formBanType;
    let showPermanentWarning = false;

    if (formCategory === 'account') {
      banNumber = accountBanCount + 1;
      // Se for o 3º banimento de conta OU se o total de bans atingir 3, força permanente
      if (banNumber === 3 || (totalBanCount + 1) >= 3) {
        finalBanType = 'permanent';
        showPermanentWarning = true;
      }
    } else {
      // Ban de chat: se o total de bans atingir 3, mostra aviso mas não força permanente
      if ((totalBanCount + 1) >= 3) {
        showPermanentWarning = true;
        // Para chat, sugerir ban permanente de conta ao invés de forçar
        toast.warning(`Atenção: Este é o ${totalBanCount + 1}º banimento do jogador. Considere aplicar ban permanente de CONTA.`);
      }
    }

    let expiresAtDate: string | null = null;
    const bannedAtDate = formBanDate ? formBanDate.toISOString() : new Date().toISOString();
    
    if (finalBanType === 'temporary') {
      if (formUseCustomExpiry && formCustomExpiry) {
        expiresAtDate = formCustomExpiry.toISOString();
      } else if (formDuration) {
        const baseDate = formBanDate ? new Date(formBanDate) : new Date();
        baseDate.setDate(baseDate.getDate() + formDuration);
        expiresAtDate = baseDate.toISOString();
      }
    }

    try {
      const { error } = await supabase.from("ban_history").insert({
        nick: formNick,
        category: formCategory,
        ban_type: finalBanType,
        ban_number: banNumber,
        reason: formReason,
        duration_days: finalBanType === 'temporary' ? formDuration : null,
        banned_at: bannedAtDate,
        expires_at: expiresAtDate,
        created_by: user?.id,
        admin_nick: adminNick || 'Admin',
        status: 'active'
      });

      if (error) throw error;

      if (finalBanType === 'permanent' && formCategory === 'account') {
        toast.success(`🔒 BANIMENTO PERMANENTE aplicado! Este foi o ${banNumber}º banimento de conta do jogador.`);
      } else {
        toast.success(`Banimento ${formCategory === 'chat' ? 'de chat' : `#${banNumber} de conta`} adicionado!`);
      }
      
      setIsNewBanDialogOpen(false);
      resetNewBanForm();
      fetchBans();
      fetchHistoryBans();
    } catch (error) {
      console.error("Error creating ban:", error);
      toast.error("Erro ao criar banimento");
    }
  };

  const resetNewBanForm = () => {
    setFormNick("");
    setFormCategory('account');
    setFormBanType('temporary');
    setFormReason("");
    setFormDuration(7);
    setFormCustomExpiry(undefined);
    setFormUseCustomExpiry(false);
    setFormBanDate(undefined);
  };

  // =============== EDIT FUNCTIONS (Legacy) ===============
  const handleEditSubmit = async () => {
    if (!editFormData.nick || !editFormData.reason) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }

    if (!editingBan) return;

    try {
      const { error } = await supabase
        .from("bans")
        .update({
          nick: editFormData.nick,
          reason: editFormData.reason,
          status: editFormData.status,
          is_permanent: editIsPermanent,
          expires_at: !editIsPermanent && editExpiresAt ? editExpiresAt.toISOString() : null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", editingBan.id);

      if (error) throw error;
      toast.success("Banimento atualizado com sucesso!");

      setIsEditDialogOpen(false);
      resetEditForm();
      fetchBans();
    } catch (error) {
      console.error("Error saving ban:", error);
      toast.error("Erro ao salvar banimento");
    }
  };

  const handleEdit = (ban: BanRecord) => {
    setEditingBan(ban);
    setEditFormData({
      nick: ban.nick,
      reason: ban.reason,
      status: ban.status,
    });
    setEditIsPermanent(ban.is_permanent ?? true);
    setEditExpiresAt(ban.expires_at ? new Date(ban.expires_at) : undefined);
    setIsEditDialogOpen(true);
  };

  const resetEditForm = () => {
    setEditingBan(null);
    setEditFormData({ nick: "", reason: "", status: "active" });
    setEditIsPermanent(true);
    setEditExpiresAt(undefined);
  };

  // =============== DELETE FUNCTIONS ===============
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
      fetchBans();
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
      fetchBans();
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

  // =============== BADGE HELPERS ===============
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge variant="destructive">Ativo</Badge>;
      case "expired":
        return <Badge variant="secondary">Expirado</Badge>;
      case "appealed":
        return <Badge variant="outline">Apelado</Badge>;
      case "removed":
        return <Badge variant="outline">Removido</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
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

  const getUserTags = (summary: UserBanSummary) => {
    const tags: JSX.Element[] = [];
    
    // Aviso de 3 strikes
    if (summary.totalBans >= 2 && !summary.hasPermanentBan) {
      tags.push(
        <Badge key="warning-perm" className="bg-orange-500 hover:bg-orange-600 gap-1 animate-pulse">
          <AlertTriangle className="w-3 h-3" /> Próximo = Permanente!
        </Badge>
      );
    }
    
    if (summary.accountBans >= 2) {
      tags.push(
        <Badge key="reincidente" variant="secondary" className="gap-1">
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

  // =============== FILTERED DATA ===============
  const filteredBans = bans.filter((ban) =>
    ban.nick.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Filtrar apenas usuários que têm banimentos temporários (já têm strikes)
  const filteredUsers = getUserSummaries()
    .filter(u => u.temporaryBans > 0) // Apenas quem tem banimentos temporários (strikes)
    .filter(u => u.nick.toLowerCase().includes(historySearchTerm.toLowerCase()));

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
            {/* UNIFIED NEW BAN BUTTON */}
            <Dialog open={isNewBanDialogOpen} onOpenChange={(open) => {
              setIsNewBanDialogOpen(open);
              if (!open) resetNewBanForm();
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
                    Adicione um banimento de conta ou chat, temporário ou permanente.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  {/* Nick */}
                  <div className="relative">
                    <Label htmlFor="newNick">Nick do Jogador *</Label>
                    <Input
                      id="newNick"
                      value={formNick}
                      onChange={(e) => setFormNick(e.target.value)}
                      placeholder="Nome do jogador"
                      autoComplete="off"
                    />
                    {/* Sugestões de nick */}
                    {nickSuggestions.length > 0 && (
                      <div className="absolute z-50 w-full mt-1 bg-popover border rounded-md shadow-lg">
                        <div className="p-2 text-xs text-muted-foreground border-b">
                          Jogadores com histórico:
                        </div>
                        {nickSuggestions.map((nick) => {
                          const totalBans = getTotalBanCount(nick);
                          const lastBan = getLastBanForUser(nick);
                          return (
                            <button
                              key={nick}
                              type="button"
                              className="w-full px-3 py-2 text-left hover:bg-accent flex items-center justify-between"
                              onClick={() => selectNickFromSuggestion(nick)}
                            >
                              <span className="font-medium">{nick}</span>
                              <div className="flex items-center gap-2">
                                <Badge variant={totalBans >= 2 ? "destructive" : "secondary"} className="text-xs">
                                  {totalBans} ban{totalBans !== 1 ? 's' : ''}
                                </Badge>
                                {lastBan && (
                                  <span className="text-xs text-muted-foreground">
                                    {lastBan.category === 'chat' ? '💬' : '🔒'}
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {formNick && (
                      <div className="mt-2 space-y-1">
                        {hasPermanentAccountBan(formNick) ? (
                          <div className="text-sm text-destructive font-medium flex items-center gap-1">
                            <Ban className="w-4 h-4" />
                            Este usuário já possui banimento permanente de conta
                          </div>
                        ) : (
                          <>
                            <div className="text-sm text-muted-foreground">
                              Banimentos de conta: {getAccountBanCount(formNick)}/3 | Total: {getTotalBanCount(formNick)}
                            </div>
                            {/* Aviso de ban permanente no 3º strike */}
                            {getTotalBanCount(formNick) >= 2 && (
                              <div className="p-2 bg-destructive/10 border border-destructive/30 rounded-lg">
                                <p className="text-sm text-destructive font-medium flex items-center gap-2">
                                  <AlertTriangle className="w-4 h-4" />
                                  Atenção: Este será o 3º banimento! Considere aplicar ban PERMANENTE.
                                </p>
                              </div>
                            )}
                          </>
                        )}
                        {/* Mostrar último ban */}
                        {getLastBanForUser(formNick) && (
                          <div className="p-2 bg-muted rounded-lg text-sm">
                            <strong>Último ban:</strong> {getLastBanForUser(formNick)?.reason} 
                            ({getLastBanForUser(formNick)?.category === 'chat' ? 'Chat' : 'Conta'}) 
                            em {new Date(getLastBanForUser(formNick)!.banned_at).toLocaleDateString("pt-BR")}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Category */}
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
                          id="new-cat-account"
                          disabled={formNick ? hasPermanentAccountBan(formNick) : false}
                        />
                        <Label htmlFor="new-cat-account" className="cursor-pointer flex items-center gap-1">
                          <Shield className="w-4 h-4" /> Banimento de Conta
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="chat" id="new-cat-chat" />
                        <Label htmlFor="new-cat-chat" className="cursor-pointer flex items-center gap-1">
                          <MessageSquareX className="w-4 h-4" /> Banimento de Chat
                        </Label>
                      </div>
                    </RadioGroup>
                  </div>

                  {/* Ban Type */}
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
                          <RadioGroupItem value="temporary" id="new-type-temp" />
                          <Label htmlFor="new-type-temp" className="cursor-pointer flex items-center gap-1">
                            <Clock className="w-4 h-4" /> Temporário
                          </Label>
                        </div>
                        {formCategory === 'account' && (
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="permanent" id="new-type-perm" />
                            <Label htmlFor="new-type-perm" className="cursor-pointer flex items-center gap-1">
                              <Ban className="w-4 h-4" /> Permanente
                            </Label>
                          </div>
                        )}
                      </RadioGroup>
                    )}
                  </div>

                  {/* Duration / Expiry */}
                  {formBanType === 'temporary' && !(formCategory === 'account' && nextBanNumber() === 3) && (
                    <div className="space-y-3">
                      <Label>Período do Banimento</Label>
                      <RadioGroup
                        value={formUseCustomExpiry ? "custom" : "preset"}
                        onValueChange={(v) => setFormUseCustomExpiry(v === "custom")}
                        className="flex gap-4"
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="preset" id="duration-preset" />
                          <Label htmlFor="duration-preset" className="cursor-pointer">Período predefinido</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="custom" id="duration-custom" />
                          <Label htmlFor="duration-custom" className="cursor-pointer">Data personalizada</Label>
                        </div>
                      </RadioGroup>

                      {!formUseCustomExpiry ? (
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
                      ) : (
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              className={cn(
                                "w-full justify-start text-left font-normal",
                                !formCustomExpiry && "text-muted-foreground"
                              )}
                            >
                              <CalendarIcon className="mr-2 h-4 w-4" />
                              {formCustomExpiry ? format(formCustomExpiry, "dd/MM/yyyy") : <span>Selecione a data de expiração</span>}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={formCustomExpiry}
                              onSelect={setFormCustomExpiry}
                              initialFocus
                              className={cn("p-3 pointer-events-auto")}
                            />
                          </PopoverContent>
                        </Popover>
                      )}
                    </div>
                  )}

                  {/* Reason */}
                  <div>
                    <Label htmlFor="newReason">Motivo *</Label>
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

                  {/* Ban Date */}
                  <div>
                    <Label>Data do Banimento (opcional)</Label>
                    <p className="text-xs text-muted-foreground mb-2">
                      Deixe em branco para usar a data atual
                    </p>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !formBanDate && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {formBanDate ? format(formBanDate, "dd/MM/yyyy") : <span>Data atual (hoje)</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={formBanDate}
                          onSelect={setFormBanDate}
                          initialFocus
                          className={cn("p-3 pointer-events-auto")}
                        />
                      </PopoverContent>
                    </Popover>
                    {formBanDate && (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="mt-1 text-xs"
                        onClick={() => setFormBanDate(undefined)}
                      >
                        Usar data atual
                      </Button>
                    )}
                  </div>

                  {/* Info Box */}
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
                  <Button variant="outline" onClick={() => setIsNewBanDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button 
                    onClick={handleNewBanSubmit}
                    disabled={formNick ? (hasPermanentAccountBan(formNick) && formCategory === 'account') : false}
                  >
                    Adicionar Banimento
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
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
              <div className="relative max-w-sm">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por nick..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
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
              <div className="relative max-w-sm">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por nick..."
                  value={historySearchTerm}
                  onChange={(e) => setHistorySearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              <div className="flex flex-wrap gap-2 items-center">
                <p className="text-sm text-muted-foreground">
                  Jogadores com banimentos temporários (strikes). Ao atingir 3 strikes, o próximo ban será permanente.
                </p>
              </div>

              {/* Estatísticas rápidas */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 bg-muted/50 rounded-lg">
                  <div className="text-2xl font-bold">{getUserSummaries().filter(u => u.temporaryBans > 0).length}</div>
                  <div className="text-sm text-muted-foreground">Jogadores com strikes</div>
                </div>
                <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                  <div className="text-2xl font-bold text-yellow-600">
                    {getUserSummaries().filter(u => u.temporaryBans === 1).length}
                  </div>
                  <div className="text-sm text-muted-foreground">Com 1 strike</div>
                </div>
                <div className="p-4 bg-orange-500/10 border border-orange-500/30 rounded-lg">
                  <div className="text-2xl font-bold text-orange-500">
                    {getUserSummaries().filter(u => u.temporaryBans >= 2 && !u.hasPermanentBan).length}
                  </div>
                  <div className="text-sm text-muted-foreground">Com 2+ strikes (próximo é perm.)</div>
                </div>
                <div className="p-4 bg-destructive/10 border border-destructive/30 rounded-lg">
                  <div className="text-2xl font-bold text-destructive">
                    {getUserSummaries().filter(u => u.hasPermanentBan).length}
                  </div>
                  <div className="text-sm text-muted-foreground">Já com ban permanente</div>
                </div>
              </div>

              {historyLoading ? (
                <div className="text-center py-8 text-muted-foreground">
                  Carregando...
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  {historySearchTerm ? "Nenhum resultado encontrado" : "Nenhum jogador com banimentos temporários"}
                </div>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Jogador</TableHead>
                        <TableHead>Total de Strikes</TableHead>
                        <TableHead>Banimentos de Conta</TableHead>
                        <TableHead>Banimentos de Chat</TableHead>
                        <TableHead>Tags</TableHead>
                        <TableHead className="w-[140px]">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredUsers.map((summary) => (
                        <TableRow key={summary.nick} className={summary.totalBans >= 2 && !summary.hasPermanentBan ? "bg-orange-500/5" : ""}>
                          <TableCell className="font-medium flex items-center gap-2">
                            <User className="w-4 h-4 text-muted-foreground" />
                            {summary.nick}
                          </TableCell>
                          <TableCell>
                            <Badge 
                              variant={summary.totalBans >= 3 ? "destructive" : summary.totalBans >= 2 ? "default" : "secondary"}
                              className={summary.totalBans >= 2 && summary.totalBans < 3 ? "bg-orange-500 hover:bg-orange-600" : ""}
                            >
                              {summary.totalBans}/3
                            </Badge>
                            {summary.totalBans >= 2 && !summary.hasPermanentBan && (
                              <span className="ml-2 text-xs text-orange-500">⚠️</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <span className={summary.accountBans >= 3 ? "text-destructive font-bold" : ""}>
                              {summary.accountBans}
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
                                Ver Histórico
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="ghost" size="icon" title="Apagar todos os banimentos">
                                    <Trash2 className="w-4 h-4 text-destructive" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Apagar todos os banimentos?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Isso irá apagar permanentemente todos os banimentos de <strong>{summary.nick}</strong>.
                                      Esta ação não pode ser desfeita.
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

      {/* Edit Dialog for Legacy Bans */}
      <Dialog open={isEditDialogOpen} onOpenChange={(open) => {
        setIsEditDialogOpen(open);
        if (!open) resetEditForm();
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Banimento</DialogTitle>
            <DialogDescription>
              Atualize as informações do banimento.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="editNick">Nick do Jogador *</Label>
              <Input
                id="editNick"
                value={editFormData.nick}
                onChange={(e) => setEditFormData({ ...editFormData, nick: e.target.value })}
                placeholder="Nome do jogador"
              />
            </div>
            <div>
              <Label htmlFor="editReason">Motivo *</Label>
              <Select
                value={editFormData.reason}
                onValueChange={(value) => setEditFormData({ ...editFormData, reason: value })}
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
                value={editIsPermanent ? "permanent" : "temporary"}
                onValueChange={(value) => setEditIsPermanent(value === "permanent")}
                className="flex flex-col space-y-2"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="permanent" id="edit-permanent" />
                  <Label htmlFor="edit-permanent" className="cursor-pointer">Banimento Permanente</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="temporary" id="edit-temporary" />
                  <Label htmlFor="edit-temporary" className="cursor-pointer">Banimento Temporário (até uma data)</Label>
                </div>
              </RadioGroup>
            </div>
            
            {!editIsPermanent && (
              <div>
                <Label>Data de Expiração *</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !editExpiresAt && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {editExpiresAt ? format(editExpiresAt, "dd/MM/yyyy") : <span>Selecione a data de expiração</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={editExpiresAt}
                      onSelect={setEditExpiresAt}
                      initialFocus
                      className={cn("p-3 pointer-events-auto")}
                    />
                  </PopoverContent>
                </Popover>
              </div>
            )}

            <div>
              <Label htmlFor="editStatus">Status</Label>
              <Select
                value={editFormData.status}
                onValueChange={(value) => setEditFormData({ ...editFormData, status: value })}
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
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleEditSubmit}>
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* User History Dialog */}
      <Dialog open={!!selectedUser} onOpenChange={(open) => !open && setSelectedUser(null)}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              Histórico de {selectedUser?.nick}
            </DialogTitle>
            <DialogDescription>
              Histórico completo de banimentos deste jogador.
            </DialogDescription>
          </DialogHeader>
          
          {selectedUser && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {getUserTags(selectedUser)}
              </div>

              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>#</TableHead>
                      <TableHead>Categoria</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Motivo</TableHead>
                      <TableHead>Duração</TableHead>
                      <TableHead>Data</TableHead>
                      <TableHead>Admin</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="w-[80px]">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedUser.bans.map((ban) => (
                      <TableRow key={ban.id}>
                        <TableCell className="font-bold">
                          {ban.category === 'account' ? `#${ban.ban_number}` : '-'}
                        </TableCell>
                        <TableCell>{getCategoryBadge(ban.category)}</TableCell>
                        <TableCell>{getTypeBadge(ban.ban_type)}</TableCell>
                        <TableCell className="max-w-xs truncate">{ban.reason}</TableCell>
                        <TableCell>
                          {ban.ban_type === 'permanent' ? (
                            <span className="text-destructive font-medium">Permanente</span>
                          ) : ban.duration_days ? (
                            `${ban.duration_days} dias`
                          ) : ban.expires_at ? (
                            `Até ${new Date(ban.expires_at).toLocaleDateString("pt-BR")}`
                          ) : '-'}
                        </TableCell>
                        <TableCell>
                          {format(new Date(ban.banned_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                        </TableCell>
                        <TableCell>{ban.admin_nick || 'Sistema'}</TableCell>
                        <TableCell>{getStatusBadge(ban.status)}</TableCell>
                        <TableCell>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" title="Apagar permanentemente">
                                <Trash2 className="w-4 h-4 text-destructive" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Apagar banimento?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Isso irá apagar permanentemente este banimento do histórico.
                                  Esta ação não pode ser desfeita.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handlePermanentDelete(ban.id)}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  Apagar
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminBans;
