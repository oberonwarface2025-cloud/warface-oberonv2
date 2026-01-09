import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, Send, Bell, AlertCircle, CheckCircle, Clock, Sword } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

interface NotificationLog {
  id: string;
  purchase_id: string;
  notification_type: string;
  status: string;
  message_preview: string | null;
  error_message: string | null;
  created_at: string;
  sent_at: string | null;
}

interface WeaponRequest {
  id: string;
  purchase_id: string;
  status: string;
  weapon_count: number;
  weapons_selected: Array<{ name: string; category: string }> | null;
  created_at: string;
  profiles?: {
    nick: string | null;
  } | null;
  shop_plans?: {
    name: string;
  } | null;
}

interface Purchase {
  id: string;
  created_at: string;
  payment_status: string;
  price_paid: number | null;
  shop_plans: {
    name: string;
    price: number;
  };
  profiles: {
    nick: string | null;
    email: string;
  } | null;
}

const AdminNotificationLogs = () => {
  const [logs, setLogs] = useState<NotificationLog[]>([]);
  const [recentPurchases, setRecentPurchases] = useState<Purchase[]>([]);
  const [weaponRequests, setWeaponRequests] = useState<WeaponRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [resending, setResending] = useState<string | null>(null);
  const [resendingWeapon, setResendingWeapon] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch notification logs
      const { data: logsData, error: logsError } = await supabase
        .from('telegram_notification_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (logsError) throw logsError;
      setLogs(logsData || []);

      // Fetch recent approved purchases
      const { data: purchasesData, error: purchasesError } = await supabase
        .from('purchases')
        .select(`
          id,
          created_at,
          payment_status,
          price_paid,
          shop_plans(name, price),
          user_id
        `)
        .eq('payment_status', 'approved')
        .order('created_at', { ascending: false })
        .limit(20);

      if (purchasesError) throw purchasesError;

      // Fetch profiles for each purchase
      const purchasesWithProfiles = await Promise.all(
        (purchasesData || []).map(async (purchase: any) => {
          const { data: profile } = await supabase
            .from('profiles')
            .select('nick, email')
            .eq('id', purchase.user_id)
            .single();
          
          return {
            ...purchase,
            profiles: profile
          };
        })
      );

      setRecentPurchases(purchasesWithProfiles);

      // Fetch weapon requests with status pending
      const { data: weaponRequestsData, error: weaponRequestsError } = await supabase
        .from('weapon_requests')
        .select('id, purchase_id, status, weapon_count, weapons_selected, created_at, user_id, shop_plan_id')
        .order('created_at', { ascending: false })
        .limit(30);

      if (weaponRequestsError) throw weaponRequestsError;

      // Fetch profiles and plans for weapon requests
      const weaponRequestsWithDetails = await Promise.all(
        (weaponRequestsData || []).map(async (wr: any) => {
          const { data: profile } = await supabase
            .from('profiles')
            .select('nick')
            .eq('id', wr.user_id)
            .single();
          
          const { data: plan } = await supabase
            .from('shop_plans')
            .select('name')
            .eq('id', wr.shop_plan_id)
            .single();
          
          return {
            ...wr,
            profiles: profile,
            shop_plans: plan
          };
        })
      );

      setWeaponRequests(weaponRequestsWithDetails);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const resendNotification = async (purchaseId: string) => {
    setResending(purchaseId);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error('Não autenticado');
        return;
      }

      const response = await supabase.functions.invoke('resend-telegram-notification', {
        body: { purchaseId }
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      toast.success('Notificação reenviada com sucesso!');
      fetchData(); // Refresh logs
    } catch (error) {
      console.error('Error resending notification:', error);
      toast.error('Erro ao reenviar notificação');
    } finally {
      setResending(null);
    }
  };

  const resendWeaponNotification = async (weaponRequest: WeaponRequest) => {
    setResendingWeapon(weaponRequest.id);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error('Não autenticado');
        return;
      }

      // Send weapon request notification via telegram-weapon-request function
      const weaponsPayload = (weaponRequest.weapons_selected || []).map(w => ({
        name: w.name,
        category: w.category
      }));

      const { error } = await supabase.functions.invoke('telegram-weapon-request', {
        body: {
          weapons: weaponsPayload,
          playerNick: weaponRequest.profiles?.nick || 'Desconhecido',
          planName: weaponRequest.shop_plans?.name || 'Plano',
          requestDate: weaponRequest.created_at,
          weaponRequestId: weaponRequest.id
        }
      });

      if (error) {
        throw error;
      }

      toast.success('Notificação de armas reenviada com sucesso!');
      fetchData();
    } catch (error) {
      console.error('Error resending weapon notification:', error);
      toast.error('Erro ao reenviar notificação de armas');
    } finally {
      setResendingWeapon(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'success':
        return <Badge className="bg-green-500"><CheckCircle className="w-3 h-3 mr-1" /> Sucesso</Badge>;
      case 'failed':
        return <Badge variant="destructive"><AlertCircle className="w-3 h-3 mr-1" /> Falha</Badge>;
      case 'pending':
        return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" /> Pendente</Badge>;
      case 'completed':
        return <Badge className="bg-green-500"><CheckCircle className="w-3 h-3 mr-1" /> Entregue</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const hasNotification = (purchaseId: string) => {
    return logs.some(log => log.purchase_id === purchaseId && log.status === 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Bell className="w-6 h-6" />
          Logs de Notificações
        </h2>
        <Button onClick={fetchData} disabled={loading} variant="outline" size="sm">
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Atualizar
        </Button>
      </div>

      {/* Recent Purchases Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Compras Recentes (Aprovadas)</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Nick</TableHead>
                <TableHead>Plano</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Notificação</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentPurchases.map((purchase) => (
                <TableRow key={purchase.id}>
                  <TableCell>
                    {format(new Date(purchase.created_at), 'dd/MM/yyyy HH:mm')}
                  </TableCell>
                  <TableCell>{purchase.profiles?.nick || 'N/A'}</TableCell>
                  <TableCell>{purchase.shop_plans?.name}</TableCell>
                  <TableCell>
                    R$ {(purchase.price_paid || purchase.shop_plans?.price || 0).toFixed(2)}
                  </TableCell>
                  <TableCell>
                    {hasNotification(purchase.id) ? (
                      <Badge className="bg-green-500">Enviada</Badge>
                    ) : (
                      <Badge variant="destructive">Não enviada</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => resendNotification(purchase.id)}
                      disabled={resending === purchase.id}
                    >
                      {resending === purchase.id ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <Send className="w-4 h-4 mr-1" />
                          Reenviar
                        </>
                      )}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Weapon Requests Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Sword className="w-5 h-5" />
            Pedidos de Armas
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Nick</TableHead>
                <TableHead>Plano</TableHead>
                <TableHead>Armas</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {weaponRequests.map((wr) => (
                <TableRow key={wr.id}>
                  <TableCell>
                    {format(new Date(wr.created_at), 'dd/MM/yyyy HH:mm')}
                  </TableCell>
                  <TableCell>{wr.profiles?.nick || 'N/A'}</TableCell>
                  <TableCell>{wr.shop_plans?.name || 'N/A'}</TableCell>
                  <TableCell>
                    {wr.weapons_selected ? (
                      <span className="text-sm">
                        {wr.weapons_selected.length}/{wr.weapon_count} arma(s)
                      </span>
                    ) : (
                      <Badge variant="secondary">Não selecionadas</Badge>
                    )}
                  </TableCell>
                  <TableCell>{getStatusBadge(wr.status)}</TableCell>
                  <TableCell>
                    {wr.weapons_selected && wr.weapons_selected.length > 0 && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => resendWeaponNotification(wr)}
                        disabled={resendingWeapon === wr.id}
                      >
                        {resendingWeapon === wr.id ? (
                          <RefreshCw className="w-4 h-4 animate-spin" />
                        ) : (
                          <>
                            <Send className="w-4 h-4 mr-1" />
                            Reenviar
                          </>
                        )}
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {weaponRequests.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    Nenhum pedido de armas encontrado
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Notification Logs Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Histórico de Notificações</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Preview</TableHead>
                <TableHead>Erro</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell>
                    {format(new Date(log.created_at), 'dd/MM/yyyy HH:mm:ss')}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {log.notification_type === 'sale' ? 'Venda' : log.notification_type === 'weapon_request' ? 'Armas' : 'Reenvio'}
                    </Badge>
                  </TableCell>
                  <TableCell>{getStatusBadge(log.status)}</TableCell>
                  <TableCell className="max-w-xs truncate" title={log.message_preview || ''}>
                    {log.message_preview?.substring(0, 50)}...
                  </TableCell>
                  <TableCell className="max-w-xs truncate text-red-500" title={log.error_message || ''}>
                    {log.error_message || '-'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminNotificationLogs;
