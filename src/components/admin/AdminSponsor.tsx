import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Crown, Users, Calendar as CalendarIcon2, Sword, Coins, Save, Plus, Trash2, AlertCircle, Trophy, Bell, Pencil, UserPlus, RefreshCw, CalendarIcon } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface SponsorPlan {
  id: string;
  name: string;
  description: string | null;
  price: number;
  activation_price: number | null;
  cash_amount: number;
  crown_amount: number;
  gp_amount: number;
  has_permanent_weapons: boolean;
  weapon_count: number;
  temp_weapon_count: number;
  renewal_weapon_count: number;
  is_active: boolean;
  plan_type: string;
}

interface SponsorSubscription {
  id: string;
  user_id: string;
  shop_plan_id: string;
  status: string;
  started_at: string;
  expires_at: string;
  renewed_at: string | null;
  notified_7_days: boolean | null;
  notified_3_days: boolean | null;
  notified_1_day: boolean | null;
  profiles: {
    nick: string | null;
    email: string;
    phone_number: string | null;
  } | null;
  shop_plans: {
    name: string;
    price: number;
  } | null;
}

const AdminSponsor = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreating, setIsCreating] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SponsorPlan | null>(null);
  const [activeSection, setActiveSection] = useState<"config" | "subscribers">("config");

  // Subscriber management state
  const [addSubOpen, setAddSubOpen] = useState(false);
  const [editSubOpen, setEditSubOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<SponsorSubscription | null>(null);
  const [newSubNick, setNewSubNick] = useState("");
  const [newSubExpiresAt, setNewSubExpiresAt] = useState("");
  const [editExpiresAt, setEditExpiresAt] = useState("");
  const [editStatus, setEditStatus] = useState("active");
  const [checkingRenewal, setCheckingRenewal] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedUserLabel, setSelectedUserLabel] = useState<string | null>(null);

  // Renewal package state
  const [renewalFormData, setRenewalFormData] = useState({
    name: "Pacote Renovação Patrocinador",
    description: "",
    price: 0,
    cash_amount: 0,
    crown_amount: 0,
    gp_amount: 0,
    has_permanent_weapons: true,
    weapon_count: 2,
    temp_weapon_count: 0,
    is_active: true,
  });
  const [isEditingRenewal, setIsEditingRenewal] = useState(false);

  const [formData, setFormData] = useState({
    name: "Patrocinador",
    description: "",
    activation_price: 200,
    price: 150,
    cash_amount: 0,
    crown_amount: 0,
    gp_amount: 0,
    has_permanent_weapons: true,
    weapon_count: 6,
    temp_weapon_count: 3,
    renewal_weapon_count: 2,
    is_active: true,
    loyalty_months: 12,
    loyalty_discount_percent: 0,
  });

  const { data: sponsorPlan, isLoading } = useQuery({
    queryKey: ["sponsor-plan"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("shop_plans")
        .select("*")
        .eq("plan_type", "sponsor")
        .maybeSingle();

      if (error) throw error;
      return data as SponsorPlan | null;
    },
  });

  // Fetch renewal plan
  const { data: renewalPlan } = useQuery({
    queryKey: ["sponsor-renewal-plan"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("shop_plans")
        .select("*")
        .eq("plan_type", "sponsor_renewal")
        .maybeSingle();

      if (error) throw error;
      return data as SponsorPlan | null;
    },
  });

  const { data: activeSubscriptions } = useQuery({
    queryKey: ["sponsor-subscriptions-count"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("sponsor_subscriptions")
        .select("*", { count: "exact", head: true })
        .eq("status", "active");

      if (error) throw error;
      return count || 0;
    },
  });

  // Fetch all subscriptions with profiles
  const { data: subscriptions, isLoading: subsLoading } = useQuery({
    queryKey: ["sponsor-subscriptions-all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sponsor_subscriptions")
        .select(`
          *,
          shop_plans (name, price)
        `)
        .order("expires_at", { ascending: true });

      if (error) throw error;

      // Fetch profiles separately since there's no FK to profiles
      const userIds = (data || []).map((s: any) => s.user_id);
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, nick, email, phone_number")
        .in("id", userIds);

      const profileMap = new Map((profiles || []).map((p: any) => [p.id, p]));

      return (data || []).map((sub: any) => ({
        ...sub,
        profiles: profileMap.get(sub.user_id) || null,
      })) as SponsorSubscription[];
    },
  });

  // Fetch profiles for manual add (search by nick)
  const { data: searchProfiles } = useQuery({
    queryKey: ["search-profiles", newSubNick],
    queryFn: async () => {
      if (!newSubNick || newSubNick.length < 2) return [];
      const { data, error } = await supabase
        .from("profiles")
        .select("id, nick, email")
        .or(`nick.ilike.%${newSubNick}%,email.ilike.%${newSubNick}%`)
        .limit(10);
      if (error) throw error;
      return data || [];
    },
    enabled: newSubNick.length >= 2,
  });

  const saveMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const planData = {
        ...data,
        plan_type: "sponsor",
        order_index: 0,
      };

      if (sponsorPlan) {
        const { error } = await supabase
          .from("shop_plans")
          .update(planData)
          .eq("id", sponsorPlan.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("shop_plans")
          .insert(planData);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sponsor-plan"] });
      queryClient.invalidateQueries({ queryKey: ["shop-plans"] });
      toast({
        title: "Sucesso!",
        description: sponsorPlan ? "Plano atualizado com sucesso." : "Plano criado com sucesso.",
      });
      setIsCreating(false);
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: "Falha ao salvar plano: " + error.message,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (!sponsorPlan) return;
      const { error } = await supabase
        .from("shop_plans")
        .delete()
        .eq("id", sponsorPlan.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sponsor-plan"] });
      queryClient.invalidateQueries({ queryKey: ["shop-plans"] });
      toast({
        title: "Removido",
        description: "Plano patrocinador removido da loja.",
      });
      setFormData({
        name: "Patrocinador",
        description: "",
        activation_price: 200,
        price: 150,
        cash_amount: 0,
        crown_amount: 0,
        gp_amount: 0,
        has_permanent_weapons: true,
        weapon_count: 6,
        temp_weapon_count: 3,
        renewal_weapon_count: 2,
        is_active: true,
        loyalty_months: 12,
        loyalty_discount_percent: 0,
      });
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: "Falha ao remover: " + error.message,
        variant: "destructive",
      });
    },
  });

  // Save renewal plan mutation
  const saveRenewalMutation = useMutation({
    mutationFn: async (data: typeof renewalFormData) => {
      const planData = {
        ...data,
        plan_type: "sponsor_renewal",
        order_index: -1,
        admin_only: true,
        renewal_weapon_count: 0,
      };

      if (renewalPlan) {
        const { error } = await supabase
          .from("shop_plans")
          .update(planData)
          .eq("id", renewalPlan.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("shop_plans")
          .insert(planData);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sponsor-renewal-plan"] });
      toast({
        title: "Sucesso!",
        description: "Pacote de renovação salvo.",
      });
      setIsEditingRenewal(false);
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: "Falha ao salvar: " + error.message,
        variant: "destructive",
      });
    },
  });

  const deleteRenewalMutation = useMutation({
    mutationFn: async () => {
      if (!renewalPlan) return;
      const { error } = await supabase
        .from("shop_plans")
        .delete()
        .eq("id", renewalPlan.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sponsor-renewal-plan"] });
      toast({ title: "Removido", description: "Pacote de renovação removido." });
    },
    onError: (error) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    },
  });

  // Add subscription manually
  const addSubMutation = useMutation({
    mutationFn: async ({ userId, expiresAt }: { userId: string; expiresAt: string }) => {
      if (!sponsorPlan) throw new Error("Plano patrocinador não configurado");
      const { error } = await supabase
        .from("sponsor_subscriptions")
        .insert({
          user_id: userId,
          shop_plan_id: sponsorPlan.id,
          status: "active",
          started_at: new Date().toISOString(),
          expires_at: expiresAt,
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sponsor-subscriptions-all"] });
      queryClient.invalidateQueries({ queryKey: ["sponsor-subscriptions-count"] });
      toast({ title: "Sucesso!", description: "Patrocinador adicionado manualmente." });
      setAddSubOpen(false);
      setNewSubNick("");
      setNewSubExpiresAt("");
      setSelectedUserId(null);
      setSelectedUserLabel(null);
    },
    onError: (error) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    },
  });

  // Update subscription (date, status, reset notifications)
  const updateSubMutation = useMutation({
    mutationFn: async ({ id, expires_at, status }: { id: string; expires_at: string; status: string }) => {
      const { error } = await supabase
        .from("sponsor_subscriptions")
        .update({
          expires_at,
          status,
          notified_7_days: false,
          notified_3_days: false,
          notified_1_day: false,
        })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sponsor-subscriptions-all"] });
      queryClient.invalidateQueries({ queryKey: ["sponsor-subscriptions-count"] });
      toast({ title: "Atualizado!", description: "Assinatura atualizada. Notificações resetadas." });
      setEditSubOpen(false);
      setEditingSub(null);
    },
    onError: (error) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    },
  });

  // Delete subscription
  const deleteSubMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("sponsor_subscriptions")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sponsor-subscriptions-all"] });
      queryClient.invalidateQueries({ queryKey: ["sponsor-subscriptions-count"] });
      toast({ title: "Removido", description: "Assinatura removida." });
    },
    onError: (error) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    },
  });

  // Trigger renewal check
  const handleTriggerRenewalCheck = async () => {
    setCheckingRenewal(true);
    try {
      const { data, error } = await supabase.functions.invoke("sponsor-renewal-check");
      if (error) throw error;
      toast({
        title: "Verificação Concluída!",
        description: `Verificados: ${data?.results?.checked || 0} | Notificados: ${(data?.results?.notified_7_days || 0) + (data?.results?.notified_3_days || 0) + (data?.results?.notified_1_day || 0)} | Expirados: ${data?.results?.expired || 0}`,
      });
      queryClient.invalidateQueries({ queryKey: ["sponsor-subscriptions-all"] });
      queryClient.invalidateQueries({ queryKey: ["sponsor-subscriptions-count"] });
    } catch (error: any) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } finally {
      setCheckingRenewal(false);
    }
  };

  const loadPlanToForm = () => {
    if (sponsorPlan) {
      setFormData({
        name: sponsorPlan.name,
        description: sponsorPlan.description || "",
        activation_price: sponsorPlan.activation_price || 200,
        price: sponsorPlan.price,
        cash_amount: sponsorPlan.cash_amount,
        crown_amount: sponsorPlan.crown_amount,
        gp_amount: sponsorPlan.gp_amount,
        has_permanent_weapons: sponsorPlan.has_permanent_weapons,
        weapon_count: sponsorPlan.weapon_count,
        temp_weapon_count: sponsorPlan.temp_weapon_count || 0,
        renewal_weapon_count: sponsorPlan.renewal_weapon_count || 0,
        is_active: sponsorPlan.is_active,
        loyalty_months: (sponsorPlan as any).loyalty_months || 12,
        loyalty_discount_percent: (sponsorPlan as any).loyalty_discount_percent || 0,
      });
    }
  };

  const loadRenewalToForm = () => {
    if (renewalPlan) {
      setRenewalFormData({
        name: renewalPlan.name,
        description: renewalPlan.description || "",
        price: renewalPlan.price,
        cash_amount: renewalPlan.cash_amount,
        crown_amount: renewalPlan.crown_amount,
        gp_amount: renewalPlan.gp_amount,
        has_permanent_weapons: renewalPlan.has_permanent_weapons,
        weapon_count: renewalPlan.weapon_count,
        temp_weapon_count: renewalPlan.temp_weapon_count || 0,
        is_active: renewalPlan.is_active,
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate(formData);
  };

  const handleRenewalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveRenewalMutation.mutate(renewalFormData);
  };

  const getDaysUntilExpiry = (expiresAt: string) => {
    const now = new Date();
    const exp = new Date(expiresAt);
    return Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  };

  const getExpiryBadge = (expiresAt: string, status: string) => {
    if (status === "expired") return <Badge variant="destructive">Expirado</Badge>;
    const days = getDaysUntilExpiry(expiresAt);
    if (days <= 0) return <Badge variant="destructive">Expirado</Badge>;
    if (days <= 1) return <Badge className="bg-red-500">1 dia</Badge>;
    if (days <= 3) return <Badge className="bg-orange-500">{days} dias</Badge>;
    if (days <= 7) return <Badge className="bg-yellow-500 text-black">{days} dias</Badge>;
    return <Badge className="bg-green-500">{days} dias</Badge>;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-amber-500/10 to-yellow-500/10 border-amber-500/30">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-full bg-amber-500/20">
                <Crown className="w-6 h-6 text-amber-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Status</p>
                <p className="text-2xl font-bold">
                  {sponsorPlan ? (
                    sponsorPlan.is_active ? (
                      <Badge className="bg-green-500">Ativo na Loja</Badge>
                    ) : (
                      <Badge variant="secondary">Desativado</Badge>
                    )
                  ) : (
                    <Badge variant="outline">Não Configurado</Badge>
                  )}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-full bg-primary/20">
                <Users className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Patrocinadores Ativos</p>
                <p className="text-2xl font-bold">{activeSubscriptions || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-full bg-green-500/20">
                <Coins className="w-6 h-6 text-green-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Valor Mensal</p>
                <p className="text-2xl font-bold">
                  {sponsorPlan ? `R$ ${sponsorPlan.price.toFixed(2)}` : "---"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Section Tabs */}
      <div className="flex gap-2">
        <Button
          variant={activeSection === "config" ? "default" : "outline"}
          onClick={() => setActiveSection("config")}
        >
          <Crown className="w-4 h-4 mr-2" />
          Configuração do Plano
        </Button>
        <Button
          variant={activeSection === "subscribers" ? "default" : "outline"}
          onClick={() => setActiveSection("subscribers")}
        >
          <Users className="w-4 h-4 mr-2" />
          Patrocinadores ({subscriptions?.filter(s => s.status === 'active').length || 0})
        </Button>
      </div>

      {activeSection === "subscribers" ? (
        /* ============ SUBSCRIBERS SECTION ============ */
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Gerenciar Patrocinadores
                </CardTitle>
                <CardDescription>
                  Visualize, adicione e edite assinaturas de patrocinadores
                </CardDescription>
              </div>
              <div className="flex gap-2 flex-wrap">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleTriggerRenewalCheck}
                  disabled={checkingRenewal}
                >
                  {checkingRenewal ? (
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Bell className="w-4 h-4 mr-2" />
                  )}
                  {checkingRenewal ? "Verificando..." : "Verificar Renovações (Telegram)"}
                </Button>
                <Button size="sm" onClick={() => setAddSubOpen(true)} disabled={!sponsorPlan}>
                  <UserPlus className="w-4 h-4 mr-2" />
                  Adicionar Manual
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {subsLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : !subscriptions?.length ? (
              <div className="text-center py-12 text-muted-foreground">
                <Users className="w-12 h-12 mx-auto mb-4 opacity-30" />
                <p>Nenhum patrocinador encontrado</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Player</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Início</TableHead>
                      <TableHead>Vencimento</TableHead>
                      <TableHead>Restante</TableHead>
                      <TableHead>Notificações</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {subscriptions.map((sub) => (
                      <TableRow key={sub.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{(sub.profiles as any)?.nick || "Sem nick"}</p>
                            <p className="text-xs text-muted-foreground">{(sub.profiles as any)?.email}</p>
                            {(sub.profiles as any)?.phone_number && (
                              <p className="text-xs text-muted-foreground">📱 {(sub.profiles as any)?.phone_number}</p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {sub.status === "active" ? (
                            <Badge className="bg-green-500">Ativo</Badge>
                          ) : (
                            <Badge variant="destructive">Expirado</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-sm">
                          {new Date(sub.started_at).toLocaleDateString("pt-BR")}
                        </TableCell>
                        <TableCell className="text-sm">
                          {new Date(sub.expires_at).toLocaleDateString("pt-BR")}
                        </TableCell>
                        <TableCell>
                          {getExpiryBadge(sub.expires_at, sub.status)}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {sub.notified_7_days && <Badge variant="outline" className="text-xs">7d</Badge>}
                            {sub.notified_3_days && <Badge variant="outline" className="text-xs">3d</Badge>}
                            {sub.notified_1_day && <Badge variant="outline" className="text-xs">1d</Badge>}
                            {!sub.notified_7_days && !sub.notified_3_days && !sub.notified_1_day && (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex gap-1 justify-end">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setEditingSub(sub);
                                setEditExpiresAt(sub.expires_at.split("T")[0]);
                                setEditStatus(sub.status);
                                setEditSubOpen(true);
                              }}
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="text-destructive">
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Remover Patrocinador?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Isso removerá a assinatura de {(sub.profiles as any)?.nick || "este usuário"}.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => deleteSubMutation.mutate(sub.id)}
                                    className="bg-destructive text-destructive-foreground"
                                  >
                                    Remover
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
          </CardContent>
        </Card>
      ) : (
        /* ============ CONFIG SECTION (existing) ============ */
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Crown className="w-5 h-5 text-amber-500" />
                  Configuração do Plano Patrocinador
                </CardTitle>
                <CardDescription>
                  Configure os benefícios e valores do plano de assinatura mensal
                </CardDescription>
              </div>
              {sponsorPlan && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" size="sm">
                      <Trash2 className="w-4 h-4 mr-2" />
                      Remover
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Remover Plano Patrocinador?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Isso removerá o plano da loja. Assinaturas existentes não serão afetadas.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => deleteMutation.mutate()}
                        className="bg-destructive text-destructive-foreground"
                      >
                        Remover
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {!sponsorPlan && !isCreating ? (
              <div className="text-center py-12">
                <Crown className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
                <h3 className="text-lg font-medium mb-2">Nenhum plano configurado</h3>
                <p className="text-muted-foreground mb-6">
                  Crie o plano patrocinador para exibi-lo na loja
                </p>
                <Button onClick={() => setIsCreating(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Criar Plano Patrocinador
                </Button>
              </div>
            ) : sponsorPlan && !isCreating ? (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h4 className="font-medium flex items-center gap-2">
                      <CalendarIcon2 className="w-4 h-4" />
                      Detalhes do Plano
                    </h4>
                    <div className="space-y-3 p-4 rounded-lg bg-muted/50">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Nome:</span>
                        <span className="font-medium">{sponsorPlan.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Ativação:</span>
                        <span className="font-medium text-amber-500">R$ {sponsorPlan.activation_price?.toFixed(2) || '0.00'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Mensalidade:</span>
                        <span className="font-medium text-green-500">R$ {sponsorPlan.price.toFixed(2)}</span>
                      </div>
                      <Separator />
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Cash/mês:</span>
                        <span className="font-medium">{sponsorPlan.cash_amount.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Crown/mês:</span>
                        <span className="font-medium">{sponsorPlan.crown_amount.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">GP/mês:</span>
                        <span className="font-medium">{sponsorPlan.gp_amount.toLocaleString()}</span>
                      </div>
                      {sponsorPlan.has_permanent_weapons && (
                        <>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Armas Perm. (ativação):</span>
                            <span className="font-medium">{sponsorPlan.weapon_count}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Armas Temp. (ativação):</span>
                            <span className="font-medium">{sponsorPlan.temp_weapon_count || 0}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Armas Perm. (renovação):</span>
                            <span className="font-medium">{sponsorPlan.renewal_weapon_count || 0}</span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="font-medium flex items-center gap-2">
                      <Sword className="w-4 h-4" />
                      Descrição
                    </h4>
                    <div className="p-4 rounded-lg bg-muted/50 max-h-[300px] overflow-y-auto">
                      <pre className="whitespace-pre-wrap text-sm font-sans">
                        {sponsorPlan.description || "Sem descrição"}
                      </pre>
                    </div>
                  </div>
                </div>

                <Button onClick={() => {
                  loadPlanToForm();
                  setIsCreating(true);
                }}>
                  Editar Plano
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h4 className="font-medium flex items-center gap-2">
                      <CalendarIcon2 className="w-4 h-4" />
                      Informações Básicas
                    </h4>
                    
                    <div className="space-y-2">
                      <Label htmlFor="name">Nome do Plano</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Ex: Patrocinador VIP"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="activation_price">Valor de Ativação (R$)</Label>
                      <Input
                        id="activation_price"
                        type="number"
                        step="0.01"
                        value={formData.activation_price}
                        onChange={(e) => setFormData({ ...formData, activation_price: parseFloat(e.target.value) || 0 })}
                      />
                      <p className="text-xs text-muted-foreground">
                        Valor cobrado na primeira compra
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="price">Valor da Mensalidade (R$)</Label>
                      <Input
                        id="price"
                        type="number"
                        step="0.01"
                        value={formData.price}
                        onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                      />
                      <p className="text-xs text-muted-foreground">
                        Valor cobrado nas renovações mensais
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="description">Descrição (aparece na loja)</Label>
                      <Textarea
                        id="description"
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="Descreva todos os benefícios do plano..."
                        rows={4}
                      />
                    </div>

                    <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                      <div>
                        <Label htmlFor="is_active">Ativo na Loja</Label>
                        <p className="text-xs text-muted-foreground">
                          Exibir plano para compra
                        </p>
                      </div>
                      <Switch
                        id="is_active"
                        checked={formData.is_active}
                        onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="font-medium flex items-center gap-2">
                      <Sword className="w-4 h-4" />
                      Benefícios da Ativação (Primeira Compra)
                    </h4>
                    <p className="text-xs text-muted-foreground -mt-2">
                      Esses valores são entregues apenas na ativação. Para renovação, configure o "Pacote de Renovação" abaixo.
                    </p>

                    <div className="space-y-2">
                      <Label htmlFor="cash_amount">Cash na Ativação</Label>
                      <Input
                        id="cash_amount"
                        type="number"
                        value={formData.cash_amount}
                        onChange={(e) => setFormData({ ...formData, cash_amount: parseInt(e.target.value) || 0 })}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="crown_amount">Crown na Ativação</Label>
                      <Input
                        id="crown_amount"
                        type="number"
                        value={formData.crown_amount}
                        onChange={(e) => setFormData({ ...formData, crown_amount: parseInt(e.target.value) || 0 })}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="gp_amount">GP na Ativação</Label>
                      <Input
                        id="gp_amount"
                        type="number"
                        value={formData.gp_amount}
                        onChange={(e) => setFormData({ ...formData, gp_amount: parseInt(e.target.value) || 0 })}
                      />
                    </div>

                    <Separator />

                    <h4 className="font-medium flex items-center gap-2">
                      <Trophy className="w-4 h-4" />
                      Pacote Fidelidade
                    </h4>

                    <div className="space-y-2">
                      <Label htmlFor="loyalty_months">Duração (meses)</Label>
                      <Input
                        id="loyalty_months"
                        type="number"
                        min="2"
                        max="24"
                        value={formData.loyalty_months}
                        onChange={(e) => setFormData({ ...formData, loyalty_months: parseInt(e.target.value) || 12 })}
                      />
                      <p className="text-xs text-muted-foreground">
                        Total de meses do pacote fidelidade (ex: 12 = ativação + 11 renovações)
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="loyalty_discount_percent">Desconto Fidelidade (%)</Label>
                      <Input
                        id="loyalty_discount_percent"
                        type="number"
                        min="0"
                        max="100"
                        step="0.5"
                        value={formData.loyalty_discount_percent}
                        onChange={(e) => setFormData({ ...formData, loyalty_discount_percent: parseFloat(e.target.value) || 0 })}
                      />
                      <p className="text-xs text-muted-foreground">
                        Desconto aplicado sobre o valor total do pacote fidelidade. 0 = desativado.
                      </p>
                      {formData.loyalty_discount_percent > 0 && (
                        <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/30 text-sm">
                          <p className="text-green-500 font-medium">Simulação:</p>
                          <p className="text-muted-foreground">
                            Ativação: R$ {formData.activation_price.toFixed(2)} + {formData.loyalty_months - 1} meses × R$ {formData.price.toFixed(2)} = R$ {(formData.activation_price + formData.price * (formData.loyalty_months - 1)).toFixed(2)}
                          </p>
                          <p className="text-green-500 font-bold">
                            Com {formData.loyalty_discount_percent}% desconto: R$ {(
                              (formData.activation_price + formData.price * (formData.loyalty_months - 1)) * (1 - formData.loyalty_discount_percent / 100)
                            ).toFixed(2)}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                      <div>
                        <Label htmlFor="has_weapons">Armas Permanentes</Label>
                        <p className="text-xs text-muted-foreground">
                          Permitir escolha de armas todo mês
                        </p>
                      </div>
                      <Switch
                        id="has_weapons"
                        checked={formData.has_permanent_weapons}
                        onCheckedChange={(checked) => setFormData({ ...formData, has_permanent_weapons: checked })}
                      />
                    </div>

                    {formData.has_permanent_weapons && (
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="weapon_count">Armas Permanentes na Ativação</Label>
                          <Input
                            id="weapon_count"
                            type="number"
                            min="0"
                            value={formData.weapon_count}
                            onChange={(e) => setFormData({ ...formData, weapon_count: parseInt(e.target.value) || 0 })}
                          />
                          <p className="text-xs text-muted-foreground">
                            Quantidade de armas permanentes na primeira compra
                          </p>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="temp_weapon_count">Armas Temporárias na Ativação</Label>
                          <Input
                            id="temp_weapon_count"
                            type="number"
                            min="0"
                            value={formData.temp_weapon_count}
                            onChange={(e) => setFormData({ ...formData, temp_weapon_count: parseInt(e.target.value) || 0 })}
                          />
                          <p className="text-xs text-muted-foreground">
                            Quantidade de armas temporárias na primeira compra
                          </p>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="renewal_weapon_count">Armas Permanentes na Renovação</Label>
                          <Input
                            id="renewal_weapon_count"
                            type="number"
                            min="0"
                            value={formData.renewal_weapon_count}
                            onChange={(e) => setFormData({ ...formData, renewal_weapon_count: parseInt(e.target.value) || 0 })}
                          />
                          <p className="text-xs text-muted-foreground">
                            Quantidade de armas permanentes a cada renovação mensal
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <Separator />

                <div className="flex items-center gap-4">
                  <Button type="submit" disabled={saveMutation.isPending}>
                    <Save className="w-4 h-4 mr-2" />
                    {saveMutation.isPending ? "Salvando..." : sponsorPlan ? "Atualizar Plano" : "Criar Plano"}
                  </Button>
                  {isCreating && (
                    <Button type="button" variant="outline" onClick={() => setIsCreating(false)}>
                      Cancelar
                    </Button>
                  )}
                </div>

                {sponsorPlan && (
                  <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/30">
                    <div className="flex gap-2">
                      <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
                      <div className="text-sm">
                        <p className="font-medium text-amber-500">Vinculado à Loja</p>
                        <p className="text-muted-foreground">
                          Este plano aparece automaticamente na página da loja com destaque especial.
                          Alterações aqui serão refletidas imediatamente.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </form>
            )}
          </CardContent>
        </Card>
      )}

      {/* ============ RENEWAL PACKAGE CONFIG ============ */}
      {activeSection === "config" && (
        <Card className="mt-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <RefreshCw className="w-5 h-5 text-green-500" />
                  Pacote de Renovação
                </CardTitle>
                <CardDescription>
                  Configure os benefícios que o patrocinador recebe a cada renovação mensal. 
                  Gere PINs separados para este pacote na aba de PINs.
                </CardDescription>
              </div>
              {renewalPlan && !isEditingRenewal && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" size="sm">
                      <Trash2 className="w-4 h-4 mr-2" />
                      Remover
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Remover Pacote de Renovação?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Isso removerá o pacote de renovação. PINs existentes não serão afetados.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => deleteRenewalMutation.mutate()}
                        className="bg-destructive text-destructive-foreground"
                      >
                        Remover
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {!renewalPlan && !isEditingRenewal ? (
              <div className="text-center py-8">
                <RefreshCw className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                <h3 className="text-lg font-medium mb-2">Nenhum pacote de renovação configurado</h3>
                <p className="text-muted-foreground mb-4 text-sm">
                  Configure quanto de Cash, Crown, GP e armas o patrocinador recebe ao renovar
                </p>
                <Button onClick={() => setIsEditingRenewal(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Criar Pacote de Renovação
                </Button>
              </div>
            ) : renewalPlan && !isEditingRenewal ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-4 rounded-lg bg-muted/50 text-center">
                    <p className="text-xs text-muted-foreground mb-1">Cash</p>
                    <p className="text-xl font-bold">{renewalPlan.cash_amount.toLocaleString()}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-muted/50 text-center">
                    <p className="text-xs text-muted-foreground mb-1">Crown</p>
                    <p className="text-xl font-bold">{renewalPlan.crown_amount.toLocaleString()}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-muted/50 text-center">
                    <p className="text-xs text-muted-foreground mb-1">GP</p>
                    <p className="text-xl font-bold">{renewalPlan.gp_amount.toLocaleString()}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-muted/50 text-center">
                    <p className="text-xs text-muted-foreground mb-1">Armas</p>
                    <p className="text-xl font-bold">{renewalPlan.weapon_count}</p>
                  </div>
                </div>
                <Button onClick={() => { loadRenewalToForm(); setIsEditingRenewal(true); }}>
                  Editar Pacote
                </Button>
              </div>
            ) : (
              <form onSubmit={handleRenewalSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Cash na Renovação</Label>
                      <Input
                        type="number"
                        value={renewalFormData.cash_amount}
                        onChange={(e) => setRenewalFormData({ ...renewalFormData, cash_amount: parseInt(e.target.value) || 0 })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Crown na Renovação</Label>
                      <Input
                        type="number"
                        value={renewalFormData.crown_amount}
                        onChange={(e) => setRenewalFormData({ ...renewalFormData, crown_amount: parseInt(e.target.value) || 0 })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>GP na Renovação</Label>
                      <Input
                        type="number"
                        value={renewalFormData.gp_amount}
                        onChange={(e) => setRenewalFormData({ ...renewalFormData, gp_amount: parseInt(e.target.value) || 0 })}
                      />
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Armas Permanentes na Renovação</Label>
                      <Input
                        type="number"
                        min="0"
                        value={renewalFormData.weapon_count}
                        onChange={(e) => setRenewalFormData({ ...renewalFormData, weapon_count: parseInt(e.target.value) || 0 })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Armas Temporárias na Renovação</Label>
                      <Input
                        type="number"
                        min="0"
                        value={renewalFormData.temp_weapon_count}
                        onChange={(e) => setRenewalFormData({ ...renewalFormData, temp_weapon_count: parseInt(e.target.value) || 0 })}
                      />
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                      <div>
                        <Label>Permitir Seleção de Armas</Label>
                        <p className="text-xs text-muted-foreground">Habilitar escolha de armas na renovação</p>
                      </div>
                      <Switch
                        checked={renewalFormData.has_permanent_weapons}
                        onCheckedChange={(checked) => setRenewalFormData({ ...renewalFormData, has_permanent_weapons: checked })}
                      />
                    </div>
                    <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-sm">
                      <p className="text-amber-500 font-medium flex items-center gap-1">
                        <AlertCircle className="w-4 h-4" /> Importante
                      </p>
                      <p className="text-muted-foreground mt-1">
                        Gere os PINs de renovação na aba "PINs de Cash" selecionando o plano "Pacote Renovação Patrocinador".
                        Esses PINs serão atribuídos automaticamente quando o pagamento da renovação for aprovado.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <Button type="submit" disabled={saveRenewalMutation.isPending}>
                    <Save className="w-4 h-4 mr-2" />
                    {saveRenewalMutation.isPending ? "Salvando..." : renewalPlan ? "Atualizar" : "Criar"}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setIsEditingRenewal(false)}>
                    Cancelar
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      )}

      {/* ============ ADD SUBSCRIBER DIALOG ============ */}
      <Dialog open={addSubOpen} onOpenChange={setAddSubOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adicionar Patrocinador Manualmente</DialogTitle>
            <DialogDescription>
              Busque o usuário pelo nick ou email e defina a data de vencimento.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Buscar Usuário (nick ou email)</Label>
              {selectedUserId && selectedUserLabel ? (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50 border">
                  <div className="flex-1">
                    <p className="font-medium text-sm">{selectedUserLabel}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedUserId(null);
                      setSelectedUserLabel(null);
                      setNewSubNick("");
                    }}
                  >
                    Trocar
                  </Button>
                </div>
              ) : (
                <>
                  <Input
                    value={newSubNick}
                    onChange={(e) => {
                      setNewSubNick(e.target.value);
                      setSelectedUserId(null);
                      setSelectedUserLabel(null);
                    }}
                    placeholder="Digite pelo menos 2 caracteres..."
                  />
                  {searchProfiles && searchProfiles.length > 0 && !selectedUserId && (
                    <div className="border rounded-md max-h-40 overflow-y-auto">
                      {searchProfiles.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          className="w-full text-left px-3 py-2 hover:bg-muted/50 text-sm border-b last:border-b-0"
                          onClick={() => {
                            setSelectedUserId(p.id);
                            setSelectedUserLabel(`${p.nick || "Sem nick"} — ${p.email}`);
                            setNewSubNick(p.nick || p.email);
                          }}
                        >
                          <span className="font-medium">{p.nick || "Sem nick"}</span>
                          <span className="text-muted-foreground ml-2">{p.email}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
            <div className="space-y-2">
              <Label>Data de Vencimento</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full gap-2 border-green-500/30 text-green-400 hover:bg-green-500/10"
                onClick={() => {
                  const today = new Date();
                  const expires = new Date(today);
                  expires.setMonth(expires.getMonth() + 1);
                  const y = expires.getFullYear();
                  const m = String(expires.getMonth() + 1).padStart(2, "0");
                  const d = String(expires.getDate()).padStart(2, "0");
                  setNewSubExpiresAt(`${y}-${m}-${d}`);
                }}
              >
                <CalendarIcon className="w-4 h-4" />
                ⚡ Ativou Hoje (vence em 30 dias)
              </Button>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !newSubExpiresAt && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {newSubExpiresAt ? format(new Date(newSubExpiresAt + "T12:00:00"), "dd/MM/yyyy") : "Ou selecione a data manualmente"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={newSubExpiresAt ? new Date(newSubExpiresAt + "T12:00:00") : undefined}
                    onSelect={(date) => {
                      if (date) {
                        const y = date.getFullYear();
                        const m = String(date.getMonth() + 1).padStart(2, "0");
                        const d = String(date.getDate()).padStart(2, "0");
                        setNewSubExpiresAt(`${y}-${m}-${d}`);
                      }
                    }}
                    locale={ptBR}
                    initialFocus
                    className={cn("p-3 pointer-events-auto")}
                  />
                </PopoverContent>
              </Popover>
              {newSubExpiresAt && (
                <p className="text-xs text-muted-foreground">
                  📅 Vencimento: {format(new Date(newSubExpiresAt + "T12:00:00"), "dd/MM/yyyy")} — Notificações automáticas serão enviadas no Telegram aos 7, 3 e 1 dia(s) antes.
                </p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddSubOpen(false)}>Cancelar</Button>
            <Button
              onClick={() => {
                if (!selectedUserId) {
                  toast({ title: "Erro", description: "Selecione um usuário da lista.", variant: "destructive" });
                  return;
                }
                if (!newSubExpiresAt) {
                  toast({ title: "Erro", description: "Defina a data de vencimento.", variant: "destructive" });
                  return;
                }
                addSubMutation.mutate({ userId: selectedUserId, expiresAt: new Date(newSubExpiresAt).toISOString() });
              }}
              disabled={addSubMutation.isPending}
            >
              {addSubMutation.isPending ? "Adicionando..." : "Adicionar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ============ EDIT SUBSCRIBER DIALOG ============ */}
      <Dialog open={editSubOpen} onOpenChange={setEditSubOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Assinatura</DialogTitle>
            <DialogDescription>
              Altere a data de vencimento ou status. As flags de notificação serão resetadas ao salvar.
            </DialogDescription>
          </DialogHeader>
          {editingSub && (
            <div className="space-y-4">
              <div className="p-3 rounded-lg bg-muted/50">
                <p className="font-medium">{(editingSub.profiles as any)?.nick || "Sem nick"}</p>
                <p className="text-sm text-muted-foreground">{(editingSub.profiles as any)?.email}</p>
              </div>
              <div className="space-y-2">
                <Label>Data de Vencimento</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full gap-2 border-green-500/30 text-green-400 hover:bg-green-500/10"
                  onClick={() => {
                    const today = new Date();
                    const expires = new Date(today);
                    expires.setMonth(expires.getMonth() + 1);
                    const y = expires.getFullYear();
                    const m = String(expires.getMonth() + 1).padStart(2, "0");
                    const d = String(expires.getDate()).padStart(2, "0");
                    setEditExpiresAt(`${y}-${m}-${d}`);
                    setEditStatus("active");
                  }}
                >
                  <RefreshCw className="w-4 h-4" />
                  🔄 Renovou Hoje (+ 30 dias)
                </Button>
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
                      {editExpiresAt ? format(new Date(`${editExpiresAt}T12:00:00`), "dd/MM/yyyy") : "Ou selecione a data manualmente"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 pointer-events-auto" align="start">
                    <Calendar
                      mode="single"
                      selected={editExpiresAt ? new Date(`${editExpiresAt}T12:00:00`) : undefined}
                      onSelect={(date) => {
                        if (date) {
                          const y = date.getFullYear();
                          const m = String(date.getMonth() + 1).padStart(2, "0");
                          const d = String(date.getDate()).padStart(2, "0");
                          setEditExpiresAt(`${y}-${m}-${d}`);
                        }
                      }}
                      locale={ptBR}
                      initialFocus
                      className={cn("p-3 pointer-events-auto")}
                    />
                  </PopoverContent>
                </Popover>
                {editExpiresAt && (
                  <p className="text-xs text-muted-foreground">
                    📅 Novo vencimento: {format(new Date(`${editExpiresAt}T12:00:00`), "dd/MM/yyyy")} — Notificações serão resetadas e reenviadas automaticamente.
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={editStatus} onValueChange={setEditStatus}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Ativo</SelectItem>
                    <SelectItem value="expired">Expirado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-sm">
                <p className="text-amber-500 font-medium flex items-center gap-1">
                  <Bell className="w-4 h-4" /> Notificações
                </p>
                <p className="text-muted-foreground mt-1">
                  Ao salvar, as flags de notificação (7d, 3d, 1d) serão resetadas.
                  Depois clique em "Verificar Renovações (Telegram)" para enviar as notificações.
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditSubOpen(false)}>Cancelar</Button>
            <Button
              onClick={() => {
                if (!editingSub || !editExpiresAt) return;
                updateSubMutation.mutate({
                  id: editingSub.id,
                  expires_at: `${editExpiresAt}T12:00:00.000Z`,
                  status: editStatus,
                });
              }}
              disabled={updateSubMutation.isPending}
            >
              {updateSubMutation.isPending ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminSponsor;
