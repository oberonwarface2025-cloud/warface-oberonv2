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
import { Loader2, Save, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

const AdminMigration = () => {
  const [weaponPrice, setWeaponPrice] = useState("0");
  const [ribbonPrice, setRibbonPrice] = useState("0");
  const [migrationDays, setMigrationDays] = useState("7");
  const [discordNotice, setDiscordNotice] = useState("");
  const [isEnabled, setIsEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settingsId, setSettingsId] = useState("");

  // Orders
  const [orders, setOrders] = useState<any[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);

  useEffect(() => {
    fetchSettings();
    fetchOrders();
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
        setRibbonPrice(String(data.ribbon_price));
        setMigrationDays(String(data.migration_days));
        setDiscordNotice(data.discord_notice || "");
        setIsEnabled(data.is_enabled);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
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
          ribbon_price: parseFloat(ribbonPrice) || 0,
          migration_days: parseInt(migrationDays) || 7,
          discord_notice: discordNotice,
          is_enabled: isEnabled,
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
      case "pending":
        return <Badge variant="outline" className="text-yellow-500 border-yellow-500/50">Pendente</Badge>;
      case "in_progress":
        return <Badge className="bg-blue-500">Em Andamento</Badge>;
      case "completed":
        return <Badge className="bg-green-500">Concluído</Badge>;
      case "cancelled":
        return <Badge variant="destructive">Cancelado</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getPaymentBadge = (status: string) => {
    switch (status) {
      case "approved":
        return <Badge className="bg-green-500">Aprovado</Badge>;
      case "pending":
        return <Badge variant="outline" className="text-yellow-500 border-yellow-500/50">Pendente</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (loading) {
    return <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      {/* Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Configurações de Migração</CardTitle>
          <CardDescription>Defina preços e prazo para migração de contas</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label>Migração Ativada</Label>
            <Switch checked={isEnabled} onCheckedChange={setIsEnabled} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Preço por Arma (R$)</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={weaponPrice}
                onChange={(e) => setWeaponPrice(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Preço por Fita (R$)</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={ribbonPrice}
                onChange={(e) => setRibbonPrice(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Prazo (dias)</Label>
              <Input
                type="number"
                min="1"
                max="365"
                value={migrationDays}
                onChange={(e) => setMigrationDays(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Aviso do Discord</Label>
            <Textarea
              value={discordNotice}
              onChange={(e) => setDiscordNotice(e.target.value)}
              placeholder="Mensagem exibida aos usuários sobre a necessidade de enviar vídeo..."
              rows={3}
            />
          </div>

          <Button onClick={handleSave} disabled={saving} className="gap-2">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Salvar Configurações
          </Button>
        </CardContent>
      </Card>

      {/* Orders */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Pedidos de Migração</CardTitle>
            <CardDescription>Gerencie as solicitações de migração de conta</CardDescription>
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
            <p className="text-center text-muted-foreground py-8">Nenhum pedido de migração ainda.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nick</TableHead>
                    <TableHead>Armas</TableHead>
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
                      <TableCell>{order.weapon_count}</TableCell>
                      <TableCell>{order.ribbon_count}</TableCell>
                      <TableCell>R$ {Number(order.total_price).toFixed(2)}</TableCell>
                      <TableCell>{getPaymentBadge(order.payment_status)}</TableCell>
                      <TableCell>{getStatusBadge(order.status)}</TableCell>
                      <TableCell className="text-xs">{format(new Date(order.created_at), "dd/MM/yyyy HH:mm")}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {order.status === "pending" && order.payment_status === "approved" && (
                            <Button size="sm" variant="outline" onClick={() => handleUpdateOrderStatus(order.id, "in_progress")}>
                              Iniciar
                            </Button>
                          )}
                          {order.status === "in_progress" && (
                            <Button size="sm" onClick={() => handleUpdateOrderStatus(order.id, "completed")}>
                              Concluir
                            </Button>
                          )}
                          {order.status !== "completed" && order.status !== "cancelled" && (
                            <Button size="sm" variant="destructive" onClick={() => handleUpdateOrderStatus(order.id, "cancelled")}>
                              Cancelar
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
    </div>
  );
};

export default AdminMigration;
