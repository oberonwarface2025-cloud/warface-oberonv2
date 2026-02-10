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
import { Crown, Users, Calendar, Sword, Coins, Save, Plus, Trash2, AlertCircle, Trophy } from "lucide-react";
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

const AdminSponsor = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreating, setIsCreating] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SponsorPlan | null>(null);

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

  // Load existing plan data into form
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate(formData);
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

      {/* Main Config Card */}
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
            /* Show existing plan details */
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Plan Details */}
                <div className="space-y-4">
                  <h4 className="font-medium flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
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

                {/* Description */}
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
                {/* Basic Info */}
                <div className="space-y-4">
                  <h4 className="font-medium flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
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

                {/* Benefits */}
                <div className="space-y-4">
                  <h4 className="font-medium flex items-center gap-2">
                    <Sword className="w-4 h-4" />
                    Benefícios Mensais
                  </h4>

                  <div className="space-y-2">
                    <Label htmlFor="cash_amount">Cash por Mês</Label>
                    <Input
                      id="cash_amount"
                      type="number"
                      value={formData.cash_amount}
                      onChange={(e) => setFormData({ ...formData, cash_amount: parseInt(e.target.value) || 0 })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="crown_amount">Crowns por Mês</Label>
                    <Input
                      id="crown_amount"
                      type="number"
                      value={formData.crown_amount}
                      onChange={(e) => setFormData({ ...formData, crown_amount: parseInt(e.target.value) || 0 })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="gp_amount">GP por Mês</Label>
                    <Input
                      id="gp_amount"
                      type="number"
                      value={formData.gp_amount}
                      onChange={(e) => setFormData({ ...formData, gp_amount: parseInt(e.target.value) || 0 })}
                    />
                  </div>

                  <Separator />

                  {/* Loyalty Package Config */}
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
    </div>
  );
};

export default AdminSponsor;
