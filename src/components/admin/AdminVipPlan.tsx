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
import { Star, Users, Sword, Coins, Save, Plus, Trash2, AlertCircle, Trophy, Bell, Pencil, UserPlus, RefreshCw, CalendarIcon } from "lucide-react";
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

interface VipPlan {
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

interface VipSubscription {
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

const AdminVipPlan = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreating, setIsCreating] = useState(false);
  const [activeSection, setActiveSection] = useState<"config" | "subscribers">("config");

  const [addSubOpen, setAddSubOpen] = useState(false);
  const [editSubOpen, setEditSubOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<VipSubscription | null>(null);
  const [newSubNick, setNewSubNick] = useState("");
  const [newSubExpiresAt, setNewSubExpiresAt] = useState("");
  const [editExpiresAt, setEditExpiresAt] = useState("");
  const [editStatus, setEditStatus] = useState("active");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedUserLabel, setSelectedUserLabel] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: "VIP",
    description: "",
    activation_price: 50,
    price: 30,
    cash_amount: 0,
    crown_amount: 0,
    gp_amount: 0,
    has_permanent_weapons: false,
    weapon_count: 0,
    temp_weapon_count: 0,
    renewal_weapon_count: 0,
    is_active: true,
    loyalty_months: 12,
    loyalty_discount_percent: 0,
  });

  const { data: vipPlan, isLoading } = useQuery({
    queryKey: ["vip-plan"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("shop_plans")
        .select("*")
        .eq("plan_type", "vip")
        .maybeSingle();
      if (error) throw error;
      return data as VipPlan | null;
    },
  });

  const { data: activeSubscriptions } = useQuery({
    queryKey: ["vip-subscriptions-count"],
    queryFn: async () => {
      if (!vipPlan) return 0;
      const { count, error } = await supabase
        .from("sponsor_subscriptions")
        .select("*", { count: "exact", head: true })
        .eq("shop_plan_id", vipPlan.id)
        .eq("status", "active");
      if (error) throw error;
      return count || 0;
    },
    enabled: !!vipPlan,
  });

  const { data: subscriptions, isLoading: subsLoading } = useQuery({
    queryKey: ["vip-subscriptions-all"],
    queryFn: async () => {
      if (!vipPlan) return [];
      const { data, error } = await supabase
        .from("sponsor_subscriptions")
        .select(`*, shop_plans (name, price)`)
        .eq("shop_plan_id", vipPlan.id)
        .order("expires_at", { ascending: true });
      if (error) throw error;

      const userIds = (data || []).map((s: any) => s.user_id);
      if (userIds.length === 0) return [];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, nick, email, phone_number")
        .in("id", userIds);

      const profileMap = new Map((profiles || []).map((p: any) => [p.id, p]));
      return (data || []).map((sub: any) => ({
        ...sub,
        profiles: profileMap.get(sub.user_id) || null,
      })) as VipSubscription[];
    },
    enabled: !!vipPlan,
  });

  const { data: searchProfiles } = useQuery({
    queryKey: ["search-profiles-vip", newSubNick],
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
      const planData = { ...data, plan_type: "vip", order_index: 0 };
      if (vipPlan) {
        const { error } = await supabase.from("shop_plans").update(planData).eq("id", vipPlan.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("shop_plans").insert(planData);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vip-plan"] });
      toast({ title: "Sucesso!", description: vipPlan ? "Plano VIP atualizado." : "Plano VIP criado." });
      setIsCreating(false);
    },
    onError: (error) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (!vipPlan) return;
      const { error } = await supabase.from("shop_plans").delete().eq("id", vipPlan.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vip-plan"] });
      toast({ title: "Removido", description: "Plano VIP removido da loja." });
    },
    onError: (error) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    },
  });

  const addSubMutation = useMutation({
    mutationFn: async ({ userId, expiresAt }: { userId: string; expiresAt: string }) => {
      if (!vipPlan) throw new Error("Plano VIP não configurado");
      const { error } = await supabase.from("sponsor_subscriptions").insert({
        user_id: userId,
        shop_plan_id: vipPlan.id,
        status: "active",
        started_at: new Date().toISOString(),
        expires_at: expiresAt,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vip-subscriptions-all"] });
      queryClient.invalidateQueries({ queryKey: ["vip-subscriptions-count"] });
      toast({ title: "Sucesso!", description: "VIP adicionado manualmente." });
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

  const updateSubMutation = useMutation({
    mutationFn: async ({ id, expires_at, status }: { id: string; expires_at: string; status: string }) => {
      const { error } = await supabase.from("sponsor_subscriptions").update({
        expires_at, status,
        notified_7_days: false, notified_3_days: false, notified_1_day: false,
      }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vip-subscriptions-all"] });
      queryClient.invalidateQueries({ queryKey: ["vip-subscriptions-count"] });
      toast({ title: "Atualizado!", description: "Assinatura VIP atualizada." });
      setEditSubOpen(false);
      setEditingSub(null);
    },
    onError: (error) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    },
  });

  const deleteSubMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("sponsor_subscriptions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vip-subscriptions-all"] });
      queryClient.invalidateQueries({ queryKey: ["vip-subscriptions-count"] });
      toast({ title: "Removido", description: "Assinatura removida." });
    },
    onError: (error) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    },
  });

  const loadPlanToForm = () => {
    if (vipPlan) {
      setFormData({
        name: vipPlan.name,
        description: vipPlan.description || "",
        activation_price: vipPlan.activation_price || 50,
        price: vipPlan.price,
        cash_amount: vipPlan.cash_amount,
        crown_amount: vipPlan.crown_amount,
        gp_amount: vipPlan.gp_amount,
        has_permanent_weapons: vipPlan.has_permanent_weapons,
        weapon_count: vipPlan.weapon_count,
        temp_weapon_count: vipPlan.temp_weapon_count || 0,
        renewal_weapon_count: vipPlan.renewal_weapon_count || 0,
        is_active: vipPlan.is_active,
        loyalty_months: (vipPlan as any).loyalty_months || 12,
        loyalty_discount_percent: (vipPlan as any).loyalty_discount_percent || 0,
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate(formData);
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
        <Card className="bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-blue-500/30">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-full bg-blue-500/20">
                <Star className="w-6 h-6 text-blue-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Status</p>
                <p className="text-2xl font-bold">
                  {vipPlan ? (
                    vipPlan.is_active ? <Badge className="bg-green-500">Ativo na Loja</Badge> : <Badge variant="secondary">Desativado</Badge>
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
                <p className="text-sm text-muted-foreground">VIPs Ativos</p>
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
                <p className="text-2xl font-bold">{vipPlan ? `R$ ${vipPlan.price.toFixed(2)}` : "---"}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Section Tabs */}
      <div className="flex gap-2">
        <Button variant={activeSection === "config" ? "default" : "outline"} onClick={() => setActiveSection("config")}>
          <Star className="w-4 h-4 mr-2" />
          Configuração do Plano
        </Button>
        <Button variant={activeSection === "subscribers" ? "default" : "outline"} onClick={() => setActiveSection("subscribers")}>
          <Users className="w-4 h-4 mr-2" />
          VIPs ({subscriptions?.filter(s => s.status === 'active').length || 0})
        </Button>
      </div>

      {activeSection === "subscribers" ? (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Gerenciar VIPs
                </CardTitle>
                <CardDescription>Adicione, edite ou remova assinantes VIP</CardDescription>
              </div>
              <Button onClick={() => setAddSubOpen(true)} className="gap-2" disabled={!vipPlan}>
                <UserPlus className="w-4 h-4" />
                Adicionar VIP
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {subsLoading ? (
              <div className="flex justify-center py-8">
                <div className="w-6 h-6 border-4 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : !subscriptions || subscriptions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Star className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>Nenhum assinante VIP ainda</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Usuário</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Expira em</TableHead>
                      <TableHead>Vencimento</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {subscriptions.map((sub) => (
                      <TableRow key={sub.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{sub.profiles?.nick || "Sem nick"}</p>
                            <p className="text-xs text-muted-foreground">{sub.profiles?.email}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={sub.status === "active" ? "default" : "destructive"}>
                            {sub.status === "active" ? "Ativo" : "Expirado"}
                          </Badge>
                        </TableCell>
                        <TableCell>{getExpiryBadge(sub.expires_at, sub.status)}</TableCell>
                        <TableCell className="text-sm">
                          {format(new Date(sub.expires_at), "dd/MM/yyyy", { locale: ptBR })}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => {
                                setEditingSub(sub);
                                setEditExpiresAt(sub.expires_at);
                                setEditStatus(sub.status);
                                setEditSubOpen(true);
                              }}
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button size="icon" variant="ghost" className="text-destructive">
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Remover VIP?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Isso removerá a assinatura VIP de {sub.profiles?.nick || sub.profiles?.email}.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => deleteSubMutation.mutate(sub.id)}>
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
        /* CONFIG SECTION */
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="w-5 h-5 text-blue-500" />
              {vipPlan ? "Editar Plano VIP" : "Criar Plano VIP"}
            </CardTitle>
            <CardDescription>
              Configure o plano VIP que aparecerá na loja ao lado do Patrocinador
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!vipPlan && !isCreating ? (
              <div className="text-center py-8">
                <Star className="w-16 h-16 mx-auto mb-4 text-blue-500/30" />
                <h3 className="text-lg font-bold mb-2">Nenhum Plano VIP Configurado</h3>
                <p className="text-muted-foreground mb-4">Crie um plano VIP para exibir na loja</p>
                <Button onClick={() => setIsCreating(true)} className="gap-2">
                  <Plus className="w-4 h-4" />
                  Criar Plano VIP
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                {vipPlan && !isCreating && (
                  <Button type="button" variant="outline" onClick={() => { loadPlanToForm(); setIsCreating(true); }} className="gap-2">
                    <Pencil className="w-4 h-4" />
                    Editar Configurações
                  </Button>
                )}

                {(isCreating || !vipPlan) && (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Nome do Plano</Label>
                        <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="VIP" />
                      </div>
                      <div className="space-y-2">
                        <Label>Preço Ativação (R$)</Label>
                        <Input type="number" step="0.01" value={formData.activation_price} onChange={(e) => setFormData({ ...formData, activation_price: parseFloat(e.target.value) || 0 })} />
                      </div>
                      <div className="space-y-2">
                        <Label>Mensalidade (R$)</Label>
                        <Input type="number" step="0.01" value={formData.price} onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })} />
                      </div>
                    </div>

                    <Separator />

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label>Cash por Mês</Label>
                        <Input type="number" value={formData.cash_amount} onChange={(e) => setFormData({ ...formData, cash_amount: parseInt(e.target.value) || 0 })} />
                      </div>
                      <div className="space-y-2">
                        <Label>Crown por Mês</Label>
                        <Input type="number" value={formData.crown_amount} onChange={(e) => setFormData({ ...formData, crown_amount: parseInt(e.target.value) || 0 })} />
                      </div>
                      <div className="space-y-2">
                        <Label>GP por Mês</Label>
                        <Input type="number" value={formData.gp_amount} onChange={(e) => setFormData({ ...formData, gp_amount: parseInt(e.target.value) || 0 })} />
                      </div>
                    </div>

                    <Separator />

                    <div className="space-y-4">
                      <div className="flex items-center gap-3">
                        <Switch checked={formData.has_permanent_weapons} onCheckedChange={(v) => setFormData({ ...formData, has_permanent_weapons: v })} />
                        <Label>Inclui Armas Permanentes</Label>
                      </div>
                      {formData.has_permanent_weapons && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="space-y-2">
                            <Label>Armas Permanentes (ativação)</Label>
                            <Input type="number" value={formData.weapon_count} onChange={(e) => setFormData({ ...formData, weapon_count: parseInt(e.target.value) || 0 })} />
                          </div>
                          <div className="space-y-2">
                            <Label>Armas Temporárias</Label>
                            <Input type="number" value={formData.temp_weapon_count} onChange={(e) => setFormData({ ...formData, temp_weapon_count: parseInt(e.target.value) || 0 })} />
                          </div>
                          <div className="space-y-2">
                            <Label>Armas/mês Renovação</Label>
                            <Input type="number" value={formData.renewal_weapon_count} onChange={(e) => setFormData({ ...formData, renewal_weapon_count: parseInt(e.target.value) || 0 })} />
                          </div>
                        </div>
                      )}
                    </div>

                    <Separator />

                    <div className="space-y-2">
                      <Label>Descrição / Benefícios</Label>
                      <Textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={4} placeholder="Liste os benefícios do plano VIP..." />
                    </div>

                    <div className="flex items-center gap-3">
                      <Switch checked={formData.is_active} onCheckedChange={(v) => setFormData({ ...formData, is_active: v })} />
                      <Label>Ativo na Loja</Label>
                    </div>

                    <div className="flex gap-3">
                      <Button type="submit" className="gap-2" disabled={saveMutation.isPending}>
                        <Save className="w-4 h-4" />
                        {saveMutation.isPending ? "Salvando..." : "Salvar"}
                      </Button>
                      {vipPlan && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="destructive" type="button" className="gap-2">
                              <Trash2 className="w-4 h-4" />
                              Remover
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Remover Plano VIP?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Isso removerá o plano VIP da loja. Assinantes existentes não serão afetados.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction onClick={() => deleteMutation.mutate()}>Remover</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                      {isCreating && vipPlan && (
                        <Button type="button" variant="outline" onClick={() => setIsCreating(false)}>Cancelar</Button>
                      )}
                    </div>
                  </>
                )}

                {vipPlan && !isCreating && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="p-3 bg-muted/50 rounded-lg">
                        <p className="text-xs text-muted-foreground">Ativação</p>
                        <p className="font-bold">R$ {(vipPlan.activation_price || vipPlan.price).toFixed(2)}</p>
                      </div>
                      <div className="p-3 bg-muted/50 rounded-lg">
                        <p className="text-xs text-muted-foreground">Mensalidade</p>
                        <p className="font-bold">R$ {vipPlan.price.toFixed(2)}</p>
                      </div>
                      <div className="p-3 bg-muted/50 rounded-lg">
                        <p className="text-xs text-muted-foreground">Cash/mês</p>
                        <p className="font-bold">{vipPlan.cash_amount.toLocaleString()}</p>
                      </div>
                      <div className="p-3 bg-muted/50 rounded-lg">
                        <p className="text-xs text-muted-foreground">Crown/mês</p>
                        <p className="font-bold">{vipPlan.crown_amount.toLocaleString()}</p>
                      </div>
                    </div>
                    {vipPlan.description && (
                      <div className="p-3 bg-muted/50 rounded-lg">
                        <p className="text-xs text-muted-foreground mb-1">Descrição</p>
                        <pre className="whitespace-pre-wrap text-sm">{vipPlan.description}</pre>
                      </div>
                    )}
                  </div>
                )}
              </form>
            )}
          </CardContent>
        </Card>
      )}

      {/* Add Subscriber Dialog */}
      <Dialog open={addSubOpen} onOpenChange={setAddSubOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adicionar VIP Manualmente</DialogTitle>
            <DialogDescription>Busque o usuário e defina a data de vencimento</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {selectedUserId ? (
              <div className="flex items-center gap-2">
                <Badge className="bg-blue-500/20 text-blue-400 px-3 py-1.5">{selectedUserLabel}</Badge>
                <Button variant="ghost" size="sm" onClick={() => { setSelectedUserId(null); setSelectedUserLabel(null); setNewSubNick(""); }}>
                  Trocar
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                <Label>Buscar por Nick ou Email</Label>
                <Input value={newSubNick} onChange={(e) => setNewSubNick(e.target.value)} placeholder="Digite nick ou email..." />
                {searchProfiles && searchProfiles.length > 0 && (
                  <div className="border rounded-lg max-h-40 overflow-y-auto">
                    {searchProfiles.map((p: any) => (
                      <button
                        key={p.id}
                        className="w-full text-left px-3 py-2 hover:bg-muted/50 text-sm border-b last:border-0"
                        onClick={() => {
                          setSelectedUserId(p.id);
                          setSelectedUserLabel(`${p.nick || "Sem nick"} (${p.email})`);
                        }}
                      >
                        <span className="font-medium">{p.nick || "Sem nick"}</span>
                        <span className="text-muted-foreground ml-2">{p.email}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            <div className="space-y-2">
              <Label>Data de Vencimento</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !newSubExpiresAt && "text-muted-foreground")}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {newSubExpiresAt ? format(new Date(newSubExpiresAt), "dd/MM/yyyy", { locale: ptBR }) : "Selecione a data"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={newSubExpiresAt ? new Date(newSubExpiresAt) : undefined}
                    onSelect={(date) => {
                      if (date) {
                        const y = date.getFullYear();
                        const m = date.getMonth();
                        const d = date.getDate();
                        setNewSubExpiresAt(new Date(y, m, d, 23, 59, 59).toISOString());
                      }
                    }}
                    disabled={(date) => date < new Date()}
                    locale={ptBR}
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddSubOpen(false)}>Cancelar</Button>
            <Button
              onClick={() => {
                if (!selectedUserId) { toast({ title: "Erro", description: "Selecione um usuário", variant: "destructive" }); return; }
                if (!newSubExpiresAt) { toast({ title: "Erro", description: "Selecione a data", variant: "destructive" }); return; }
                addSubMutation.mutate({ userId: selectedUserId, expiresAt: newSubExpiresAt });
              }}
              disabled={addSubMutation.isPending}
            >
              {addSubMutation.isPending ? "Adicionando..." : "Adicionar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Subscriber Dialog */}
      <Dialog open={editSubOpen} onOpenChange={setEditSubOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Assinatura VIP</DialogTitle>
            <DialogDescription>{editingSub?.profiles?.nick || editingSub?.profiles?.email}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={editStatus} onValueChange={setEditStatus}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Ativo</SelectItem>
                  <SelectItem value="expired">Expirado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Data de Vencimento</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className={cn("w-full justify-start text-left font-normal")}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {editExpiresAt ? format(new Date(editExpiresAt), "dd/MM/yyyy", { locale: ptBR }) : "Selecione"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={editExpiresAt ? new Date(editExpiresAt) : undefined}
                    onSelect={(date) => {
                      if (date) {
                        const y = date.getFullYear();
                        const m = date.getMonth();
                        const d = date.getDate();
                        setEditExpiresAt(new Date(y, m, d, 23, 59, 59).toISOString());
                      }
                    }}
                    locale={ptBR}
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditSubOpen(false)}>Cancelar</Button>
            <Button
              onClick={() => {
                if (!editingSub || !editExpiresAt) return;
                updateSubMutation.mutate({ id: editingSub.id, expires_at: editExpiresAt, status: editStatus });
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

export default AdminVipPlan;
