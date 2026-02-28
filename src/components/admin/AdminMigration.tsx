import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, Save, RefreshCw, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface DiscountTier {
  id?: string;
  min_weapons: number;
  max_weapons: number | null;
  price_per_weapon: number;
}

const AdminMigration = () => {
  // General settings
  const [weaponPrice, setWeaponPrice] = useState("0");
  const [pistolPrice, setPistolPrice] = useState("0");
  const [knifePrice, setKnifePrice] = useState("0");
  const [ribbonPrice, setRibbonPrice] = useState("0");
  const [migrationDays, setMigrationDays] = useState("7");
  const [discordNotice, setDiscordNotice] = useState("");
  const [isEnabled, setIsEnabled] = useState(true);
  const [settingsId, setSettingsId] = useState("");

  // Simple plan
  const [simplePlanEnabled, setSimplePlanEnabled] = useState(true);
  const [simplePlanName, setSimplePlanName] = useState("Migração Simples");
  const [simplePlanPrice, setSimplePlanPrice] = useState("0");
  const [simpleWeaponCount, setSimpleWeaponCount] = useState("5");
  const [simplePistolCount, setSimplePistolCount] = useState("1");
  const [simpleKnifeCount, setSimpleKnifeCount] = useState("1");
  const [simpleRibbonCount, setSimpleRibbonCount] = useState("3");

  // General plan
  const [generalPlanEnabled, setGeneralPlanEnabled] = useState(true);
  const [generalPlanName, setGeneralPlanName] = useState("Migração Geral");

  // Discount tiers
  const [discountTiers, setDiscountTiers] = useState<DiscountTier[]>([]);

  // Orders & loading
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [savingTiers, setSavingTiers] = useState(false);

  useEffect(() => {
    fetchSettings();
    fetchOrders();
    fetchDiscountTiers();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from("migration_settings")
        .select("*")
        .limit(1)
        .single();
      if (error) throw error;
      if (data) {
        setSettingsId(data.id);
        setWeaponPrice(String(data.weapon_price));
        setPistolPrice(String(data.pistol_price ?? 0));
        setKnifePrice(String(data.knife_price ?? 0));
        setRibbonPrice(String(data.ribbon_price));
        setMigrationDays(String(data.migration_days));
        setDiscordNotice(data.discord_notice || "");
        setIsEnabled(data.is_enabled);
        setSimplePlanEnabled(data.simple_plan_enabled ?? true);
        setSimplePlanName(data.simple_plan_name ?? "Migração Simples");
        setSimplePlanPrice(String(data.simple_plan_price ?? 0));
        setSimpleWeaponCount(String(data.simple_weapon_count ?? 5));
        setSimplePistolCount(String(data.simple_pistol_count ?? 1));
        setSimpleKnifeCount(String(data.simple_knife_count ?? 1));
        setSimpleRibbonCount(String(data.simple_ribbon_count ?? 3));
        setGeneralPlanEnabled(data.general_plan_enabled ?? true);
        setGeneralPlanName(data.general_plan_name ?? "Migração Geral");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchDiscountTiers = async () => {
    try {
      const { data, error } = await supabase
        .from("migration_discount_tiers")
        .select("*")
        .order("min_weapons", { ascending: true });
      if (error) throw error;
      setDiscountTiers(data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchOrders = async () => {
    setOrdersLoading(true);
    try {
      const { data, error } = await supabase
        .from("migration_orders")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      setOrders(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setOrdersLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from("migration_settings")
        .update({
          weapon_price: parseFloat(weaponPrice) || 0,
          pistol_price: parseFloat(pistolPrice) || 0,
          knife_price: parseFloat(knifePrice) || 0,
          ribbon_price: parseFloat(ribbonPrice) || 0,
          migration_days: parseInt(migrationDays) || 7,
          discord_notice: discordNotice,
          is_enabled: isEnabled,
          simple_plan_enabled: simplePlanEnabled,
          simple_plan_name: simplePlanName,
          simple_plan_price: parseFloat(simplePlanPrice) || 0,
          simple_weapon_count: parseInt(simpleWeaponCount) || 0,
          simple_pistol_count: parseInt(simplePistolCount) || 0,
          simple_knife_count: parseInt(simpleKnifeCount) || 0,
          simple_ribbon_count: parseInt(simpleRibbonCount) || 0,
          general_plan_enabled: generalPlanEnabled,
          general_plan_name: generalPlanName,
          updated_at: new Date().toISOString(),
        })
        .eq("id", settingsId);
      if (error) throw error;
      toast.success("Configurações salvas!");
    } catch (err: any) {
      toast.error("Erro ao salvar: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTiers = async () => {
    setSavingTiers(true);
    try {
      // Delete existing
      await supabase.from("migration_discount_tiers").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      // Insert new
      if (discountTiers.length > 0) {
        const toInsert = discountTiers.map(t => ({
          min_weapons: t.min_weapons,
          max_weapons: t.max_weapons,
          price_per_weapon: t.price_per_weapon,
        }));
        const { error } = await supabase.from("migration_discount_tiers").insert(toInsert);
        if (error) throw error;
      }
      toast.success("Faixas de desconto salvas!");
      fetchDiscountTiers();
    } catch (err: any) {
      toast.error("Erro ao salvar faixas: " + err.message);
    } finally {
      setSavingTiers(false);
    }
  };

  const addTier = () => {
    const lastMax = discountTiers.length > 0 ? (discountTiers[discountTiers.length - 1].max_weapons ?? 0) + 1 : 1;
    setDiscountTiers([...discountTiers, { min_weapons: lastMax, max_weapons: null, price_per_weapon: 0 }]);
  };

  const removeTier = (index: number) => {
    setDiscountTiers(discountTiers.filter((_, i) => i !== index));
  };

  const updateTier = (index: number, field: keyof DiscountTier, value: any) => {
    const updated = [...discountTiers];
    updated[index] = { ...updated[index], [field]: value };
    setDiscountTiers(updated);
  };

  const handleUpdateOrderStatus = async (orderId: string, status: string) => {
    try {
      const { error } = await supabase
        .from("migration_orders")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", orderId);
      if (error) throw error;
      toast.success(`Status atualizado para: ${status}`);
      fetchOrders();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending": return <Badge variant="outline" className="text-yellow-500 border-yellow-500/50">Pendente</Badge>;
      case "in_progress": return <Badge className="bg-blue-500">Em Andamento</Badge>;
      case "completed": return <Badge className="bg-green-500">Concluído</Badge>;
      case "cancelled": return <Badge variant="destructive">Cancelado</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getPaymentBadge = (status: string) => {
    switch (status) {
      case "approved": return <Badge className="bg-green-500">Aprovado</Badge>;
      case "pending": return <Badge variant="outline" className="text-yellow-500 border-yellow-500/50">Pendente</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getPlanTypeBadge = (type: string) => {
    switch (type) {
      case "simple": return <Badge className="bg-purple-500">Simples</Badge>;
      case "general": return <Badge className="bg-blue-500">Geral</Badge>;
      default: return <Badge variant="outline">{type}</Badge>;
    }
  };

  if (loading) {
    return <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      <Tabs defaultValue="settings">
        <TabsList className="grid grid-cols-3 w-full max-w-md">
          <TabsTrigger value="settings">Configurações</TabsTrigger>
          <TabsTrigger value="discounts">Descontos</TabsTrigger>
          <TabsTrigger value="orders">Pedidos</TabsTrigger>
        </TabsList>

        {/* SETTINGS TAB */}
        <TabsContent value="settings" className="space-y-6">
          {/* Global */}
          <Card>
            <CardHeader>
              <CardTitle>Configurações Gerais</CardTitle>
              <CardDescription>Ativar/desativar migração, prazo e aviso</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Label>Migração Ativada</Label>
                <Switch checked={isEnabled} onCheckedChange={setIsEnabled} />
              </div>
              <div className="space-y-2">
                <Label>Prazo (dias)</Label>
                <Input type="number" min="1" max="365" value={migrationDays} onChange={(e) => setMigrationDays(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Aviso do Discord</Label>
                <Textarea value={discordNotice} onChange={(e) => setDiscordNotice(e.target.value)} placeholder="Mensagem exibida aos usuários..." rows={3} />
              </div>
            </CardContent>
          </Card>

          {/* Simple Plan */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                Plano Simples
                <Badge className="bg-purple-500">Pacote</Badge>
              </CardTitle>
              <CardDescription>Pacote com itens selecionáveis pelo usuário</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Label>Plano Ativo</Label>
                <Switch checked={simplePlanEnabled} onCheckedChange={setSimplePlanEnabled} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Nome do Plano</Label>
                  <Input value={simplePlanName} onChange={(e) => setSimplePlanName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Preço Total (R$)</Label>
                  <Input type="number" step="0.01" min="0" value={simplePlanPrice} onChange={(e) => setSimplePlanPrice(e.target.value)} />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label>Armas</Label>
                  <Input type="number" min="0" value={simpleWeaponCount} onChange={(e) => setSimpleWeaponCount(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Pistolas</Label>
                  <Input type="number" min="0" value={simplePistolCount} onChange={(e) => setSimplePistolCount(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Facas</Label>
                  <Input type="number" min="0" value={simpleKnifeCount} onChange={(e) => setSimpleKnifeCount(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Fitas</Label>
                  <Input type="number" min="0" value={simpleRibbonCount} onChange={(e) => setSimpleRibbonCount(e.target.value)} />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* General Plan */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                Plano Geral
                <Badge className="bg-blue-500">Por Item</Badge>
              </CardTitle>
              <CardDescription>Preço por item com descontos por volume</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Label>Plano Ativo</Label>
                <Switch checked={generalPlanEnabled} onCheckedChange={setGeneralPlanEnabled} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="space-y-2">
                  <Label>Nome do Plano</Label>
                  <Input value={generalPlanName} onChange={(e) => setGeneralPlanName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Preço por Arma (R$)</Label>
                  <Input type="number" step="0.01" min="0" value={weaponPrice} onChange={(e) => setWeaponPrice(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Preço por Pistola (R$)</Label>
                  <Input type="number" step="0.01" min="0" value={pistolPrice} onChange={(e) => setPistolPrice(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Preço por Faca (R$)</Label>
                  <Input type="number" step="0.01" min="0" value={knifePrice} onChange={(e) => setKnifePrice(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Preço por Fita (R$)</Label>
                  <Input type="number" step="0.01" min="0" value={ribbonPrice} onChange={(e) => setRibbonPrice(e.target.value)} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Button onClick={handleSave} disabled={saving} className="gap-2">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Salvar Todas as Configurações
          </Button>
        </TabsContent>

        {/* DISCOUNTS TAB */}
        <TabsContent value="discounts" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Faixas de Desconto por Volume</CardTitle>
              <CardDescription>Configure preços diferenciados baseados na quantidade de armas (Migração Geral)</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {discountTiers.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Nenhuma faixa configurada. Será usado o preço base por arma.
                </p>
              ) : (
                <div className="space-y-3">
                  {discountTiers.map((tier, index) => (
                    <div key={index} className="flex items-end gap-3 p-3 rounded-lg border border-border/50 bg-card">
                      <div className="space-y-1 flex-1">
                        <Label className="text-xs">De (armas)</Label>
                        <Input
                          type="number"
                          min="0"
                          value={tier.min_weapons}
                          onChange={(e) => updateTier(index, "min_weapons", parseInt(e.target.value) || 0)}
                        />
                      </div>
                      <div className="space-y-1 flex-1">
                        <Label className="text-xs">Até (armas)</Label>
                        <Input
                          type="number"
                          min="0"
                          placeholder="Sem limite"
                          value={tier.max_weapons ?? ""}
                          onChange={(e) => updateTier(index, "max_weapons", e.target.value ? parseInt(e.target.value) : null)}
                        />
                      </div>
                      <div className="space-y-1 flex-1">
                        <Label className="text-xs">Preço/arma (R$)</Label>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          value={tier.price_per_weapon}
                          onChange={(e) => updateTier(index, "price_per_weapon", parseFloat(e.target.value) || 0)}
                        />
                      </div>
                      <Button variant="destructive" size="icon" onClick={() => removeTier(index)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex gap-3">
                <Button variant="outline" onClick={addTier} className="gap-2">
                  <Plus className="w-4 h-4" />
                  Adicionar Faixa
                </Button>
                <Button onClick={handleSaveTiers} disabled={savingTiers} className="gap-2">
                  {savingTiers ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Salvar Faixas
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ORDERS TAB */}
        <TabsContent value="orders" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Pedidos de Migração</CardTitle>
                <CardDescription>Gerencie as solicitações de migração</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={fetchOrders} className="gap-2">
                <RefreshCw className="w-4 h-4" />
                Atualizar
              </Button>
            </CardHeader>
            <CardContent>
              {ordersLoading ? (
                <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin" /></div>
              ) : orders.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">Nenhum pedido ainda.</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nick</TableHead>
                        <TableHead>Plano</TableHead>
                        <TableHead>Armas</TableHead>
                        <TableHead>Pistolas</TableHead>
                        <TableHead>Facas</TableHead>
                        <TableHead>Fitas</TableHead>
                        <TableHead>Total</TableHead>
                        <TableHead>Pagamento</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Data</TableHead>
                        <TableHead>Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {orders.map((order) => (
                        <TableRow key={order.id}>
                          <TableCell className="font-medium">{order.nick}</TableCell>
                          <TableCell>{getPlanTypeBadge(order.plan_type || "general")}</TableCell>
                          <TableCell>{order.weapon_count}</TableCell>
                          <TableCell>{order.pistol_count || 0}</TableCell>
                          <TableCell>{order.knife_count || 0}</TableCell>
                          <TableCell>{order.ribbon_count}</TableCell>
                          <TableCell>R$ {Number(order.total_price).toFixed(2)}</TableCell>
                          <TableCell>{getPaymentBadge(order.payment_status)}</TableCell>
                          <TableCell>{getStatusBadge(order.status)}</TableCell>
                          <TableCell className="text-xs">{format(new Date(order.created_at), "dd/MM/yyyy HH:mm")}</TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              {order.status === "pending" && order.payment_status === "approved" && (
                                <Button size="sm" variant="outline" onClick={() => handleUpdateOrderStatus(order.id, "in_progress")}>Iniciar</Button>
                              )}
                              {order.status === "in_progress" && (
                                <Button size="sm" onClick={() => handleUpdateOrderStatus(order.id, "completed")}>Concluir</Button>
                              )}
                              {order.status !== "completed" && order.status !== "cancelled" && (
                                <Button size="sm" variant="destructive" onClick={() => handleUpdateOrderStatus(order.id, "cancelled")}>Cancelar</Button>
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
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminMigration;
