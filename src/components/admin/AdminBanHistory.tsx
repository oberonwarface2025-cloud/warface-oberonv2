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
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Ban, Plus, Trash2, Search, History, User, Shield, MessageSquareX, AlertTriangle, Clock } from "lucide-react";
import { toast } from "sonner";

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

const BAN_REASONS = [
  "OFENSA",
  "USO INDEVIDO",
  "VIOLAÇÃO",
  "USO DE HACKER",
  "NICK INAPROPRIADO",
  "FLOOD",
  "DENUNCIA INDEVIDA",
  "RACISMO",
  "DIVULGAÇÃO INAPROPRIADA",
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

const AdminBanHistory = () => {
  const { user } = useAuth();
  const [bans, setBans] = useState<BanHistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserBanSummary | null>(null);
  const [adminNick, setAdminNick] = useState<string>("");
  
  // Form state
  const [formNick, setFormNick] = useState("");
  const [formCategory, setFormCategory] = useState<'account' | 'chat'>('account');
  const [formBanType, setFormBanType] = useState<'temporary' | 'permanent'>('temporary');
  const [formReason, setFormReason] = useState("");
  const [formDuration, setFormDuration] = useState<number>(7);

  useEffect(() => {
    fetchBans();
    fetchAdminNick();
  }, []);

  const fetchAdminNick = async () => {
    if (!user?.id) return;
    const { data } = await supabase
      .from("profiles")
      .select("nick")
      .eq("id", user.id)
      .single();
    if (data?.nick) setAdminNick(data.nick);
  };

  const fetchBans = async () => {
    try {
      const { data, error } = await supabase
        .from("ban_history")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setBans((data as BanHistoryRecord[]) || []);
    } catch (error) {
      console.error("Error fetching ban history:", error);
      toast.error("Erro ao carregar histórico de banimentos");
    } finally {
      setLoading(false);
    }
  };

  // Group bans by user nick
  const getUserSummaries = (): UserBanSummary[] => {
    const userMap = new Map<string, UserBanSummary>();

    bans.forEach(ban => {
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
    u.nick.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getAccountBanCount = (nick: string): number => {
    return bans.filter(b => 
      b.nick.toLowerCase() === nick.toLowerCase() && 
      b.category === 'account' &&
      b.status !== 'removed'
    ).length;
  };

  const hasPermanentAccountBan = (nick: string): boolean => {
    return bans.some(b => 
      b.nick.toLowerCase() === nick.toLowerCase() && 
      b.category === 'account' &&
      b.ban_type === 'permanent' &&
      b.status !== 'removed'
    );
  };

  const handleSubmit = async () => {
    if (!formNick || !formReason) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }

    const accountBanCount = getAccountBanCount(formNick);
    const hasPermanent = hasPermanentAccountBan(formNick);

    // Validations
    if (hasPermanent && formCategory === 'account') {
      toast.error("Este usuário já possui banimento permanente de conta. Não pode receber novos banimentos de conta.");
      return;
    }

    if (formCategory === 'account' && accountBanCount >= 3) {
      toast.error("Este usuário já atingiu o limite de 3 banimentos de conta.");
      return;
    }

    // Determine ban number and type
    let banNumber = 1;
    let finalBanType = formBanType;

    if (formCategory === 'account') {
      banNumber = accountBanCount + 1;
      
      // Force permanent on 3rd account ban
      if (banNumber === 3) {
        finalBanType = 'permanent';
      }
    }

    // Calculate expiration
    let expiresAt: string | null = null;
    if (finalBanType === 'temporary' && formDuration) {
      const expireDate = new Date();
      expireDate.setDate(expireDate.getDate() + formDuration);
      expiresAt = expireDate.toISOString();
    }

    try {
      const { error } = await supabase.from("ban_history").insert({
        nick: formNick,
        category: formCategory,
        ban_type: finalBanType,
        ban_number: banNumber,
        reason: formReason,
        duration_days: finalBanType === 'temporary' ? formDuration : null,
        expires_at: expiresAt,
        created_by: user?.id,
        admin_nick: adminNick || 'Admin',
        status: 'active'
      });

      if (error) throw error;

      toast.success(`Banimento #${banNumber} adicionado com sucesso!`);
      setIsDialogOpen(false);
      resetForm();
      fetchBans();
    } catch (error) {
      console.error("Error creating ban:", error);
      toast.error("Erro ao criar banimento");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from("ban_history")
        .update({ status: 'removed' })
        .eq("id", id);

      if (error) throw error;
      toast.success("Banimento removido com sucesso!");
      fetchBans();
      // Refresh selected user if viewing details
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

  const handlePermanentDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from("ban_history")
        .delete()
        .eq("id", id);

      if (error) throw error;
      toast.success("Banimento apagado permanentemente!");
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

  const resetForm = () => {
    setFormNick("");
    setFormCategory('account');
    setFormBanType('temporary');
    setFormReason("");
    setFormDuration(7);
  };

  const openNewBanDialog = (nick?: string) => {
    resetForm();
    if (nick) setFormNick(nick);
    setIsDialogOpen(true);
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

  const getStatusBadge = (status: string) => {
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

  // Effect to update formBanType when conditions require permanent
  const canSelectTemporary = () => {
    if (formCategory === 'chat') return true;
    const accountBanCount = getAccountBanCount(formNick);
    return accountBanCount < 2; // 3rd ban is always permanent
  };

  const nextBanNumber = () => {
    if (formCategory === 'chat') return null;
    return getAccountBanCount(formNick) + 1;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-primary" />
              <CardTitle>Histórico de Banimentos</CardTitle>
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
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle>Novo Banimento</DialogTitle>
                  <DialogDescription>
                    Adicione um novo banimento ao histórico do jogador.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  {/* Nick */}
                  <div>
                    <Label htmlFor="nick">Nick do Jogador *</Label>
                    <Input
                      id="nick"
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

                  {/* Category */}
                  <div className="space-y-3">
                    <Label>Categoria de Banimento</Label>
                    <RadioGroup
                      value={formCategory}
                      onValueChange={(v) => {
                        setFormCategory(v as 'account' | 'chat');
                        // Reset to temporary when switching to chat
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

                  {/* Duration (only for temporary) */}
                  {(formBanType === 'temporary' || (formCategory === 'account' && nextBanNumber() !== 3)) && formBanType !== 'permanent' && (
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

                  {/* Reason */}
                  <div>
                    <Label htmlFor="reason">Motivo *</Label>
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

                  {/* Summary */}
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
                  <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button 
                    onClick={handleSubmit}
                    disabled={hasPermanentAccountBan(formNick) && formCategory === 'account'}
                  >
                    Adicionar Banimento
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
          <CardDescription>
            Sistema de histórico completo de banimentos. Cada jogador pode ter no máximo 3 banimentos de conta.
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

          {/* Users Table */}
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Carregando...
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {searchTerm ? "Nenhum resultado encontrado" : "Nenhum banimento cadastrado"}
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
                            Ver Histórico
                          </Button>
                          {!summary.hasPermanentBan && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openNewBanDialog(summary.nick)}
                            >
                              <Plus className="w-4 h-4" />
                            </Button>
                          )}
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
              {/* Stats */}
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

              {/* Ban List */}
              <Tabs defaultValue="all" className="w-full">
                <TabsList>
                  <TabsTrigger value="all">Todos</TabsTrigger>
                  <TabsTrigger value="account">Conta</TabsTrigger>
                  <TabsTrigger value="chat">Chat</TabsTrigger>
                </TabsList>
                
                <TabsContent value="all" className="mt-4">
                  <BanList 
                    bans={selectedUser.bans} 
                    onDelete={handleDelete}
                    onPermanentDelete={handlePermanentDelete}
                    getCategoryBadge={getCategoryBadge}
                    getTypeBadge={getTypeBadge}
                    getStatusBadge={getStatusBadge}
                  />
                </TabsContent>
                <TabsContent value="account" className="mt-4">
                  <BanList 
                    bans={selectedUser.bans.filter(b => b.category === 'account')} 
                    onDelete={handleDelete}
                    onPermanentDelete={handlePermanentDelete}
                    getCategoryBadge={getCategoryBadge}
                    getTypeBadge={getTypeBadge}
                    getStatusBadge={getStatusBadge}
                  />
                </TabsContent>
                <TabsContent value="chat" className="mt-4">
                  <BanList 
                    bans={selectedUser.bans.filter(b => b.category === 'chat')} 
                    onDelete={handleDelete}
                    onPermanentDelete={handlePermanentDelete}
                    getCategoryBadge={getCategoryBadge}
                    getTypeBadge={getTypeBadge}
                    getStatusBadge={getStatusBadge}
                  />
                </TabsContent>
              </Tabs>

              {/* Actions */}
              {!selectedUser.hasPermanentBan && (
                <div className="flex justify-end">
                  <Button onClick={() => openNewBanDialog(selectedUser.nick)} className="gap-2">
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

// Sub-component for ban list
interface BanListProps {
  bans: BanHistoryRecord[];
  onDelete: (id: string) => void;
  onPermanentDelete: (id: string) => void;
  getCategoryBadge: (category: 'account' | 'chat') => JSX.Element;
  getTypeBadge: (type: 'temporary' | 'permanent') => JSX.Element;
  getStatusBadge: (status: string) => JSX.Element;
}

const BanList = ({ bans, onDelete, onPermanentDelete, getCategoryBadge, getTypeBadge, getStatusBadge }: BanListProps) => {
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

export default AdminBanHistory;
