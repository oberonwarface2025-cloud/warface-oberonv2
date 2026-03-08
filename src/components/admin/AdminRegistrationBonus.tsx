import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Gift, Plus, Loader2, Check, X, Copy, User, Phone, Trash2, RefreshCw, Download, CheckSquare, CalendarIcon } from "lucide-react";
import { format, isSameDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import jsPDF from "jspdf";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface BonusSettings {
  id: string;
  is_enabled: boolean;
  welcome_message: string;
  discord_link: string;
}

interface BonusPin {
  id: string;
  pin_code: string;
  cash_amount: number;
  gp_amount: number;
  crown_amount: number;
  is_assigned: boolean;
  assigned_to: string | null;
  assigned_at: string | null;
  created_at: string;
}

interface UserBonus {
  id: string;
  user_id: string;
  pin_id: string | null;
  phone_verified: boolean;
  phone_number: string | null;
  claimed_at: string;
  profiles?: {
    email: string;
    nick: string | null;
    phone_number: string | null;
  };
  registration_bonus_pins?: {
    pin_code: string;
    cash_amount: number;
    gp_amount: number;
    crown_amount: number;
  };
}

const BonusLogsTab = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("bonus_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    setLogs(data || []);
    setLoading(false);
  };

  const getActionBadge = (action: string) => {
    switch (action) {
      case "granted":
        return <Badge className="bg-green-500/20 text-green-400 border-green-500/30">Concedido</Badge>;
      case "blocked_nick_used":
        return <Badge variant="destructive">Nick já usado</Badge>;
      case "blocked_not_first_purchase":
        return <Badge variant="secondary">Não é 1ª compra</Badge>;
      case "blocked_no_pins":
        return <Badge variant="destructive">Sem PINs</Badge>;
      case "blocked_no_nick":
        return <Badge variant="secondary">Sem nick</Badge>;
      default:
        return <Badge variant="outline">{action}</Badge>;
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">Logs de Bônus</CardTitle>
            <CardDescription>Histórico de concessões e tentativas de uso do bônus de primeira compra</CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={fetchLogs} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Atualizar
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin" /></div>
        ) : logs.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">Nenhum log encontrado</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Nick</TableHead>
                <TableHead>Ação</TableHead>
                <TableHead>PIN</TableHead>
                <TableHead>Detalhes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="text-xs">
                    {format(new Date(log.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                  </TableCell>
                  <TableCell className="font-medium">{log.nick}</TableCell>
                  <TableCell>{getActionBadge(log.action)}</TableCell>
                  <TableCell className="font-mono text-xs">{log.bonus_pin_code || "—"}</TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-[300px] truncate">{log.details || "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};

const AdminRegistrationBonus = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<BonusSettings | null>(null);
  const [pins, setPins] = useState<BonusPin[]>([]);
  const [userBonuses, setUserBonuses] = useState<UserBonus[]>([]);
  const [saving, setSaving] = useState(false);
  
  // Form states for creating PINs
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [createForm, setCreateForm] = useState({
    quantity: 1,
    cash_amount: 0,
    gp_amount: 0,
    crown_amount: 0,
  });
  const [creating, setCreating] = useState(false);
  const [selectedPins, setSelectedPins] = useState<Set<string>>(new Set());
  const [deletingSelected, setDeletingSelected] = useState(false);
  const [exportDate, setExportDate] = useState<Date | undefined>(undefined);
  const [assignEmail, setAssignEmail] = useState("");
  const [assigningPin, setAssigningPin] = useState<string | null>(null);
  const [assigning, setAssigning] = useState(false);
  const [emailSuggestions, setEmailSuggestions] = useState<Array<{ id: string; email: string; nick: string | null }>>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchingEmails, setSearchingEmails] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch settings
      const { data: settingsData, error: settingsError } = await supabase
        .from("registration_bonus_settings")
        .select("*")
        .single();

      if (settingsError && settingsError.code !== "PGRST116") {
        console.error("Error fetching settings:", settingsError);
      }
      setSettings(settingsData);

      // Fetch all bonus PINs
      const { data: pinsData, error: pinsError } = await supabase
        .from("registration_bonus_pins")
        .select("*")
        .order("created_at", { ascending: false });

      if (pinsError) {
        console.error("Error fetching pins:", pinsError);
      }
      setPins(pinsData || []);

      // Fetch user bonuses
      const { data: bonusesData, error: bonusesError } = await supabase
        .from("user_registration_bonus")
        .select("*")
        .order("claimed_at", { ascending: false });

      if (bonusesError) {
        console.error("Error fetching user bonuses:", bonusesError);
      }

      // Fetch related data separately
      if (bonusesData && bonusesData.length > 0) {
        const userIds = bonusesData.map(b => b.user_id);
        const pinIds = bonusesData.filter(b => b.pin_id).map(b => b.pin_id);

        const [profilesRes, pinsRes] = await Promise.all([
          supabase.from("profiles").select("id, email, nick, phone_number").in("id", userIds),
          pinIds.length > 0 
            ? supabase.from("registration_bonus_pins").select("id, pin_code, cash_amount, gp_amount, crown_amount").in("id", pinIds)
            : { data: [] }
        ]);

        const profilesMap = new Map((profilesRes.data || []).map(p => [p.id, p]));
        const pinsMap = new Map((pinsRes.data || []).map(p => [p.id, p]));

        const enrichedBonuses = bonusesData.map(bonus => ({
          ...bonus,
          profiles: profilesMap.get(bonus.user_id) || undefined,
          registration_bonus_pins: bonus.pin_id ? pinsMap.get(bonus.pin_id) || undefined : undefined,
        }));

        setUserBonuses(enrichedBonuses as UserBonus[]);
      } else {
        setUserBonuses([]);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const toggleBonusSystem = async (enabled: boolean) => {
    setSaving(true);
    try {
      const updates: any = { 
        is_enabled: enabled,
        updated_at: new Date().toISOString(),
        updated_by: user?.id
      };
      // When enabling, save the current timestamp so only new accounts see the popup
      if (enabled) {
        updates.enabled_at = new Date().toISOString();
      }
      const { error } = await supabase
        .from("registration_bonus_settings")
        .update(updates)
        .eq("id", settings?.id);

      if (error) throw error;

      setSettings(prev => prev ? { ...prev, is_enabled: enabled } : null);
      toast({
        title: enabled ? "Sistema ativado" : "Sistema desativado",
        description: enabled 
          ? "Novos cadastros receberão bônus de registro" 
          : "Bônus de registro desativado",
      });
    } catch (error: any) {
      toast({
        title: "Erro ao salvar",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const generatePinCode = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let code = "";
    for (let i = 0; i < 9; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  const createPins = async () => {
    if (createForm.cash_amount === 0 && createForm.gp_amount === 0 && createForm.crown_amount === 0) {
      toast({
        title: "Valores inválidos",
        description: "Defina pelo menos um valor (Cash, GP ou Crown)",
        variant: "destructive",
      });
      return;
    }

    setCreating(true);
    try {
      const newPins = [];
      for (let i = 0; i < createForm.quantity; i++) {
        newPins.push({
          pin_code: generatePinCode(),
          cash_amount: createForm.cash_amount,
          gp_amount: createForm.gp_amount,
          crown_amount: createForm.crown_amount,
          created_by: user?.id,
        });
      }

      const { error } = await supabase
        .from("registration_bonus_pins")
        .insert(newPins);

      if (error) throw error;

      toast({
        title: "PINs criados",
        description: `${createForm.quantity} PIN(s) de bônus criado(s) com sucesso`,
      });

      setShowCreateDialog(false);
      setCreateForm({ quantity: 1, cash_amount: 0, gp_amount: 0, crown_amount: 0 });
      fetchData();
    } catch (error: any) {
      toast({
        title: "Erro ao criar PINs",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setCreating(false);
    }
  };

  const deletePin = async (pinId: string) => {
    try {
      const { error } = await supabase
        .from("registration_bonus_pins")
        .delete()
        .eq("id", pinId)
        .eq("is_assigned", false);

      if (error) throw error;

      toast({
        title: "PIN removido",
        description: "PIN de bônus removido com sucesso",
      });
      fetchData();
    } catch (error: any) {
      toast({
        title: "Erro ao remover",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copiado!",
      description: "PIN copiado para a área de transferência",
    });
  };

  const togglePinSelection = (pinId: string) => {
    const newSelected = new Set(selectedPins);
    if (newSelected.has(pinId)) {
      newSelected.delete(pinId);
    } else {
      newSelected.add(pinId);
    }
    setSelectedPins(newSelected);
  };

  const toggleSelectAllAvailable = () => {
    if (selectedPins.size === availablePins.length && availablePins.length > 0) {
      setSelectedPins(new Set());
    } else {
      setSelectedPins(new Set(availablePins.map(p => p.id)));
    }
  };

  const deleteSelectedPins = async () => {
    if (selectedPins.size === 0) return;
    setDeletingSelected(true);
    try {
      const { error } = await supabase
        .from("registration_bonus_pins")
        .delete()
        .in("id", Array.from(selectedPins));
      if (error) throw error;
      toast({
        title: "PINs removidos",
        description: `${selectedPins.size} PIN(s) removido(s) com sucesso`,
      });
      setSelectedPins(new Set());
      fetchData();
    } catch (error: any) {
      toast({ title: "Erro ao remover", description: error.message, variant: "destructive" });
    } finally {
      setDeletingSelected(false);
    }
  };

  const searchEmails = async (query: string) => {
    if (query.length < 2) {
      setEmailSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    setSearchingEmails(true);
    try {
      const { data } = await supabase
        .from("profiles")
        .select("id, email, nick")
        .or(`email.ilike.%${query}%,nick.ilike.%${query}%`)
        .limit(8);
      setEmailSuggestions(data || []);
      setShowSuggestions((data || []).length > 0);
    } catch {
      setEmailSuggestions([]);
    } finally {
      setSearchingEmails(false);
    }
  };

  const handleEmailChange = (value: string) => {
    setAssignEmail(value);
    searchEmails(value);
  };

  const selectSuggestion = (email: string) => {
    setAssignEmail(email);
    setShowSuggestions(false);
  };

  const assignPinToUser = async (pinId: string) => {
    if (!assignEmail.trim()) {
      toast({ title: "Digite o email do usuário", variant: "destructive" });
      return;
    }
    setAssigning(true);
    try {
      // Find user by email
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("id, email, nick")
        .eq("email", assignEmail.trim().toLowerCase())
        .maybeSingle();

      if (profileError) throw profileError;
      if (!profile) {
        toast({ title: "Usuário não encontrado", description: "Nenhuma conta com esse email.", variant: "destructive" });
        setAssigning(false);
        return;
      }

      // Mark pin as assigned
      const { error: pinError } = await supabase
        .from("registration_bonus_pins")
        .update({
          is_assigned: true,
          assigned_to: profile.id,
          assigned_at: new Date().toISOString(),
        })
        .eq("id", pinId);

      if (pinError) throw pinError;

      // Create user_registration_bonus record
      const pin = pins.find(p => p.id === pinId);
      await supabase.from("user_registration_bonus").insert({
        user_id: profile.id,
        pin_id: pinId,
        nick: profile.nick || "",
        claimed_at: new Date().toISOString(),
        phone_verified: true,
      });

      toast({
        title: "PIN atribuído!",
        description: `PIN atribuído para ${profile.email} (${profile.nick || "sem nick"})`,
      });

      setAssignEmail("");
      setAssigningPin(null);
      fetchData();
    } catch (error: any) {
      toast({ title: "Erro ao atribuir", description: error.message, variant: "destructive" });
    } finally {
      setAssigning(false);
    }
  };

  const exportBonusPinsToPDF = () => {
    let availableForExport = pins.filter(p => !p.is_assigned);
    
    if (exportDate) {
      availableForExport = availableForExport.filter(p => isSameDay(new Date(p.created_at), exportDate));
    }
    
    if (availableForExport.length === 0) {
      toast({ title: "Aviso", description: exportDate ? "Nenhum PIN disponível nessa data." : "Nenhum PIN disponível para exportar.", variant: "destructive" });
      return;
    }

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    let yPosition = 20;
    const lineHeight = 6;
    const marginLeft = 20;

    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text("PINs de Bônus de Registro", pageWidth / 2, yPosition, { align: "center" });
    yPosition += 10;

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Exportado em: ${new Date().toLocaleString("pt-BR")}`, pageWidth / 2, yPosition, { align: "center" });
    yPosition += 10;
    doc.text(`Total disponíveis: ${availableForExport.length}`, pageWidth / 2, yPosition, { align: "center" });
    yPosition += 15;

    const getCurrencyCode = (type: string): string => {
      switch (type) {
        case 'CASH': return 'cry';
        case 'GP': return 'game';
        case 'CROWN': return 'crown';
        default: return 'cry';
      }
    };

    // Group by currency type and generate commands
    const currencyTypes = [
      { key: 'cash_amount', label: 'CASH', code: 'cry' },
      { key: 'gp_amount', label: 'GP', code: 'game' },
      { key: 'crown_amount', label: 'CROWN', code: 'crown' },
    ] as const;

    currencyTypes.forEach(({ key, label, code }) => {
      const pinsWithCurrency = availableForExport.filter(p => (p as any)[key] > 0);
      if (pinsWithCurrency.length === 0) return;

      if (yPosition > 250) { doc.addPage(); yPosition = 20; }

      // Section header
      doc.setFillColor(220, 38, 38);
      doc.rect(marginLeft - 5, yPosition - 5, pageWidth - 30, 10, "F");
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(255, 255, 255);
      doc.text(`PINs ${label} (${pinsWithCurrency.length})`, marginLeft, yPosition + 2);
      doc.setTextColor(0, 0, 0);
      yPosition += 12;

      doc.setFontSize(7);
      doc.setFont("courier", "normal");

      pinsWithCurrency.forEach((pin) => {
        if (yPosition > 280) { doc.addPage(); yPosition = 20; }
        const amount = (pin as any)[key];
        const command = `/create_pin ${pin.pin_code} 1 /addmoney {0} ${code} ${amount}`;
        doc.text(command, marginLeft, yPosition);
        yPosition += lineHeight;
      });

      yPosition += 8;
    });

    const dateStr = format(new Date(), "dd-MM-yyyy_HH-mm", { locale: ptBR });
    doc.save(`bonus-registro-pins-${dateStr}.pdf`);
    toast({ title: "PDF exportado!", description: `${availableForExport.length} PINs exportados.` });
  };

  const availablePins = pins.filter(p => !p.is_assigned);
  const assignedPins = pins.filter(p => p.is_assigned);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Settings Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Gift className="w-6 h-6 text-primary" />
              <div>
                <CardTitle>Sistema de Recompensa de Registro</CardTitle>
                <CardDescription>
                  Configure o popup de recompensa que aparece ao cadastrar uma conta
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground">
                {settings?.is_enabled ? "Ativado" : "Desativado"}
              </span>
              <Switch
                checked={settings?.is_enabled || false}
                onCheckedChange={toggleBonusSystem}
                disabled={saving}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Link do Discord (botão de resgate)</Label>
            <div className="flex gap-2">
              <Input
                placeholder="https://discord.gg/..."
                value={settings?.discord_link || ""}
                onChange={(e) => setSettings(prev => prev ? { ...prev, discord_link: e.target.value } : null)}
              />
              <Button
                onClick={async () => {
                  if (!settings) return;
                  setSaving(true);
                  try {
                    const { error } = await supabase
                      .from("registration_bonus_settings")
                      .update({
                        discord_link: settings.discord_link,
                        welcome_message: settings.welcome_message,
                        updated_at: new Date().toISOString(),
                        updated_by: user?.id,
                      })
                      .eq("id", settings.id);
                    if (error) throw error;
                    toast({ title: "Configurações salvas!" });
                  } catch (error: any) {
                    toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" });
                  } finally {
                    setSaving(false);
                  }
                }}
                disabled={saving}
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Salvar"}
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Mensagem de boas-vindas</Label>
            <Input
              placeholder="Parabéns! Resgate sua recompensa no Discord!"
              value={settings?.welcome_message || ""}
              onChange={(e) => setSettings(prev => prev ? { ...prev, welcome_message: e.target.value } : null)}
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-muted/50">
              <CardContent className="pt-4">
                <div className="text-2xl font-bold text-primary">{availablePins.length}</div>
                <div className="text-sm text-muted-foreground">PINs Disponíveis</div>
              </CardContent>
            </Card>
            <Card className="bg-muted/50">
              <CardContent className="pt-4">
                <div className="text-2xl font-bold text-accent-foreground">{assignedPins.length}</div>
                <div className="text-sm text-muted-foreground">PINs Atribuídos</div>
              </CardContent>
            </Card>
            <Card className="bg-muted/50">
              <CardContent className="pt-4">
                <div className="text-2xl font-bold text-secondary-foreground">
                  {userBonuses.filter(b => b.phone_verified).length}
                </div>
                <div className="text-sm text-muted-foreground">Telefones Verificados</div>
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="users" className="space-y-4">
        <div className="flex items-center justify-between">
          <TabsList>
            <TabsTrigger value="pins">PINs de Bônus</TabsTrigger>
            <TabsTrigger value="users">Usuários Bonificados</TabsTrigger>
            <TabsTrigger value="logs">Logs de Bônus</TabsTrigger>
          </TabsList>
          <div className="flex items-center gap-2 flex-wrap">
            {selectedPins.size > 0 && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="sm" disabled={deletingSelected}>
                    {deletingSelected ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Trash2 className="w-4 h-4 mr-2" />}
                    Apagar {selectedPins.size} selecionado(s)
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
                    <AlertDialogDescription>
                      Tem certeza que deseja apagar {selectedPins.size} PIN(s) selecionado(s)? Esta ação não pode ser desfeita.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={deleteSelectedPins}>Apagar</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className={cn(!exportDate && "text-muted-foreground")}>
                  <CalendarIcon className="w-4 h-4 mr-2" />
                  {exportDate ? format(exportDate, "dd/MM/yyyy") : "Filtrar data"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  mode="single"
                  selected={exportDate}
                  onSelect={setExportDate}
                  initialFocus
                  className={cn("p-3 pointer-events-auto")}
                />
                {exportDate && (
                  <div className="p-2 border-t">
                    <Button variant="ghost" size="sm" className="w-full" onClick={() => setExportDate(undefined)}>
                      Limpar filtro
                    </Button>
                  </div>
                )}
              </PopoverContent>
            </Popover>
            <Button variant="outline" size="sm" onClick={exportBonusPinsToPDF}>
              <Download className="w-4 h-4 mr-2" />
              Exportar PDF
            </Button>
            <Button variant="outline" size="sm" onClick={fetchData}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Atualizar
            </Button>
            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="w-4 h-4 mr-2" />
                  Criar PINs
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Criar PINs de Bônus de Registro</DialogTitle>
                  <DialogDescription>
                    Esses PINs serão atribuídos automaticamente a novos usuários que verificarem o telefone.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Quantidade de PINs</Label>
                    <Input
                      type="number"
                      min={1}
                      max={100}
                      value={createForm.quantity}
                      onChange={(e) => setCreateForm({ ...createForm, quantity: parseInt(e.target.value) || 1 })}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Cash</Label>
                      <Input
                        type="number"
                        min={0}
                        value={createForm.cash_amount}
                        onChange={(e) => setCreateForm({ ...createForm, cash_amount: parseInt(e.target.value) || 0 })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>GP</Label>
                      <Input
                        type="number"
                        min={0}
                        value={createForm.gp_amount}
                        onChange={(e) => setCreateForm({ ...createForm, gp_amount: parseInt(e.target.value) || 0 })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Crown</Label>
                      <Input
                        type="number"
                        min={0}
                        value={createForm.crown_amount}
                        onChange={(e) => setCreateForm({ ...createForm, crown_amount: parseInt(e.target.value) || 0 })}
                      />
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                    Cancelar
                  </Button>
                  <Button onClick={createPins} disabled={creating}>
                    {creating && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    Criar {createForm.quantity} PIN(s)
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <TabsContent value="pins" className="space-y-6">
          {/* Available PINs */}
          <Card className="border-green-500/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-green-500">
                <Gift className="w-5 h-5" />
                PINs Disponíveis ({availablePins.length})
              </CardTitle>
              <CardDescription>
                PINs que serão atribuídos a novos usuários na primeira compra
              </CardDescription>
            </CardHeader>
            <CardContent>
              {availablePins.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Gift className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Nenhum PIN disponível</p>
                  <p className="text-sm">Clique em "Criar PINs" para começar</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10">
                        <Checkbox
                          checked={availablePins.length > 0 && selectedPins.size === availablePins.length}
                          onCheckedChange={toggleSelectAllAvailable}
                        />
                      </TableHead>
                      <TableHead>PIN</TableHead>
                      <TableHead>Cash</TableHead>
                      <TableHead>GP</TableHead>
                      <TableHead>Crown</TableHead>
                      <TableHead>Criado em</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {availablePins.map((pin) => (
                      <TableRow key={pin.id}>
                        <TableCell>
                          <Checkbox
                            checked={selectedPins.has(pin.id)}
                            onCheckedChange={() => togglePinSelection(pin.id)}
                          />
                        </TableCell>
                        <TableCell className="font-mono font-bold">{pin.pin_code}</TableCell>
                        <TableCell>{pin.cash_amount}</TableCell>
                        <TableCell>{pin.gp_amount}</TableCell>
                        <TableCell>{pin.crown_amount}</TableCell>
                        <TableCell>
                          {format(new Date(pin.created_at), "dd/MM/yyyy", { locale: ptBR })}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            {assigningPin === pin.id ? (
                              <div className="flex items-center gap-2">
                              <div className="relative">
                                <Input
                                  type="email"
                                  placeholder="Email ou nick..."
                                  value={assignEmail}
                                  onChange={(e) => handleEmailChange(e.target.value)}
                                  onFocus={() => emailSuggestions.length > 0 && setShowSuggestions(true)}
                                  onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                                  className="h-8 w-56 text-xs"
                                  onKeyDown={(e) => e.key === "Enter" && assignPinToUser(pin.id)}
                                  autoComplete="off"
                                />
                                {showSuggestions && emailSuggestions.length > 0 && (
                                  <div className="absolute z-50 top-full mt-1 w-72 bg-popover border border-border rounded-md shadow-lg max-h-48 overflow-y-auto">
                                    {emailSuggestions.map((s) => (
                                      <button
                                        key={s.id}
                                        type="button"
                                        className="w-full text-left px-3 py-2 text-xs hover:bg-accent hover:text-accent-foreground flex flex-col"
                                        onMouseDown={(e) => { e.preventDefault(); selectSuggestion(s.email); }}
                                      >
                                        <span className="font-medium truncate">{s.email}</span>
                                        {s.nick && <span className="text-muted-foreground">Nick: {s.nick}</span>}
                                      </button>
                                    ))}
                                  </div>
                                )}
                                {searchingEmails && (
                                  <div className="absolute right-2 top-1/2 -translate-y-1/2">
                                    <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />
                                  </div>
                                )}
                              </div>
                                <Button
                                  size="sm"
                                  className="h-8"
                                  onClick={() => assignPinToUser(pin.id)}
                                  disabled={assigning}
                                >
                                  {assigning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8"
                                  onClick={() => { setAssigningPin(null); setAssignEmail(""); }}
                                >
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>
                            ) : (
                              <>
                                <Button
                                  variant="outline"
                                  size="icon"
                                  className="h-8 w-8"
                                  title="Atribuir a usuário"
                                  onClick={() => { setAssigningPin(pin.id); setAssignEmail(""); }}
                                >
                                  <User className="w-4 h-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => copyToClipboard(pin.pin_code)}>
                                  <Copy className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-destructive hover:text-destructive"
                                  onClick={() => deletePin(pin.id)}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {/* Assigned PINs */}
          <Card className="border-purple-500/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-purple-500">
                <CheckSquare className="w-5 h-5" />
                PINs Atribuídos ({assignedPins.length})
              </CardTitle>
              <CardDescription>
                PINs já concedidos como bônus de primeira compra
              </CardDescription>
            </CardHeader>
            <CardContent>
              {assignedPins.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p>Nenhum PIN atribuído ainda</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>PIN</TableHead>
                      <TableHead>Cash</TableHead>
                      <TableHead>GP</TableHead>
                      <TableHead>Crown</TableHead>
                      <TableHead>Atribuído em</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {assignedPins.map((pin) => (
                      <TableRow key={pin.id} className="opacity-70">
                        <TableCell className="font-mono font-bold">{pin.pin_code}</TableCell>
                        <TableCell>{pin.cash_amount}</TableCell>
                        <TableCell>{pin.gp_amount}</TableCell>
                        <TableCell>{pin.crown_amount}</TableCell>
                        <TableCell>
                          {pin.assigned_at
                            ? format(new Date(pin.assigned_at), "dd/MM/yyyy HH:mm", { locale: ptBR })
                            : "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="icon" onClick={() => copyToClipboard(pin.pin_code)}>
                            <Copy className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <CardTitle>Usuários que Receberam Bônus</CardTitle>
                  <CardDescription>
                    Histórico de bônus atribuídos e status de verificação
                  </CardDescription>
                </div>
                <Input
                  placeholder="Pesquisar por nick ou email..."
                  value={userSearchQuery}
                  onChange={(e) => setUserSearchQuery(e.target.value)}
                  className="w-64"
                />
              </div>
            </CardHeader>
            <CardContent>
              {(() => {
                const query = userSearchQuery.toLowerCase().trim();
                const filtered = query
                  ? userBonuses.filter(b =>
                      (b.profiles?.nick || "").toLowerCase().includes(query) ||
                      (b.profiles?.email || "").toLowerCase().includes(query)
                    )
                  : userBonuses;

                if (filtered.length === 0) {
                  return (
                    <div className="text-center py-8 text-muted-foreground">
                      <User className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>{query ? "Nenhum usuário encontrado com essa busca" : "Nenhum usuário recebeu bônus ainda"}</p>
                    </div>
                  );
                }
                return (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Usuário</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Telefone</TableHead>
                      <TableHead>Verificado</TableHead>
                      <TableHead>PIN Atribuído</TableHead>
                      <TableHead>Data</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((bonus) => (
                      <TableRow key={bonus.id}>
                        <TableCell className="font-medium">
                          {bonus.profiles?.nick || "—"}
                        </TableCell>
                        <TableCell>{bonus.profiles?.email || "—"}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Phone className="w-4 h-4 text-muted-foreground" />
                            {bonus.phone_number || "—"}
                          </div>
                        </TableCell>
                        <TableCell>
                          {bonus.phone_verified ? (
                            <Badge className="bg-accent/20 text-accent-foreground">
                              <Check className="w-3 h-3 mr-1" />
                              Verificado
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-muted-foreground border-muted-foreground">
                              <X className="w-3 h-3 mr-1" />
                              Pendente
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {bonus.registration_bonus_pins ? (
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-sm">
                                {bonus.registration_bonus_pins.pin_code}
                              </span>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onClick={() => copyToClipboard(bonus.registration_bonus_pins!.pin_code)}
                              >
                                <Copy className="w-3 h-3" />
                              </Button>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {format(new Date(bonus.claimed_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                );
              })()}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Logs Tab */}
        <TabsContent value="logs">
          <BonusLogsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminRegistrationBonus;
