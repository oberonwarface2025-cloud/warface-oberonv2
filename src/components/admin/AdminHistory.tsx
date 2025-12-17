import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Loader2, ShoppingCart, Download, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface PurchaseHistory {
  id: string;
  created_at: string;
  payment_status: string;
  user_id: string;
  profiles: { email: string; nick: string | null } | null;
  shop_plans: { name: string; cash_amount: number; price: number } | null;
  cash_pins: { pin_code: string } | null;
}

interface DownloadLog {
  id: string;
  downloaded_at: string;
  user_email: string | null;
  user_nick: string | null;
  downloads: { title: string; version: string } | null;
}

export const AdminHistory = () => {
  const [purchases, setPurchases] = useState<PurchaseHistory[]>([]);
  const [downloadLogs, setDownloadLogs] = useState<DownloadLog[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    
    // Fetch purchases with related data
    const { data: purchasesData } = await supabase
      .from("purchases")
      .select(`
        id,
        created_at,
        payment_status,
        user_id,
        shop_plans(name, cash_amount, price),
        cash_pins(pin_code)
      `)
      .order("created_at", { ascending: false })
      .limit(100);

    // Fetch profiles separately to get user info
    let purchasesWithProfiles: PurchaseHistory[] = [];
    if (purchasesData && purchasesData.length > 0) {
      const userIds = [...new Set(purchasesData.map(p => p.user_id))];
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("id, email, nick")
        .in("id", userIds);

      const profilesMap = new Map(profilesData?.map(p => [p.id, p]) || []);
      
      purchasesWithProfiles = purchasesData.map(purchase => ({
        ...purchase,
        profiles: profilesMap.get(purchase.user_id) || null
      })) as unknown as PurchaseHistory[];
    }

    // Fetch download logs
    const { data: logsData } = await supabase
      .from("download_logs")
      .select(`
        id,
        downloaded_at,
        user_email,
        user_nick,
        downloads(title, version)
      `)
      .order("downloaded_at", { ascending: false })
      .limit(100);

    setPurchases(purchasesWithProfiles);
    if (logsData) setDownloadLogs(logsData as unknown as DownloadLog[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return <Badge className="bg-green-500">Aprovado</Badge>;
      case "pending":
        return <Badge className="bg-yellow-500">Pendente</Badge>;
      case "rejected":
        return <Badge variant="destructive">Rejeitado</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Histórico</h2>
        <Button variant="outline" onClick={fetchData}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Atualizar
        </Button>
      </div>

      <Tabs defaultValue="purchases" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="purchases" className="flex items-center gap-2">
            <ShoppingCart className="h-4 w-4" />
            Compras ({purchases.length})
          </TabsTrigger>
          <TabsTrigger value="downloads" className="flex items-center gap-2">
            <Download className="h-4 w-4" />
            Downloads ({downloadLogs.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="purchases">
          <Card>
            <CardHeader>
              <CardTitle>Histórico de Compras</CardTitle>
            </CardHeader>
            <CardContent>
              {purchases.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  Nenhuma compra registrada.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data</TableHead>
                      <TableHead>Usuário</TableHead>
                      <TableHead>Nick</TableHead>
                      <TableHead>Pacote</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>PIN</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {purchases.map((purchase) => (
                      <TableRow key={purchase.id}>
                        <TableCell className="text-sm">
                          {format(new Date(purchase.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                        </TableCell>
                        <TableCell className="text-sm">
                          {purchase.profiles?.email || "—"}
                        </TableCell>
                        <TableCell className="text-sm font-medium">
                          {purchase.profiles?.nick || "—"}
                        </TableCell>
                        <TableCell>
                          {purchase.shop_plans?.name || "—"}
                          {purchase.shop_plans && (
                            <span className="text-xs text-muted-foreground ml-1">
                              ({purchase.shop_plans.cash_amount} Cash)
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="font-medium text-primary">
                          {purchase.shop_plans ? `R$ ${purchase.shop_plans.price.toFixed(2)}` : "—"}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {purchase.cash_pins?.pin_code || "—"}
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(purchase.payment_status)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="downloads">
          <Card>
            <CardHeader>
              <CardTitle>Histórico de Downloads</CardTitle>
            </CardHeader>
            <CardContent>
              {downloadLogs.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  Nenhum download registrado.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data</TableHead>
                      <TableHead>Usuário</TableHead>
                      <TableHead>Nick</TableHead>
                      <TableHead>Arquivo</TableHead>
                      <TableHead>Versão</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {downloadLogs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="text-sm">
                          {format(new Date(log.downloaded_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                        </TableCell>
                        <TableCell className="text-sm">
                          {log.user_email || "Anônimo"}
                        </TableCell>
                        <TableCell className="text-sm font-medium">
                          {log.user_nick || "—"}
                        </TableCell>
                        <TableCell>
                          {log.downloads?.title || "—"}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {log.downloads?.version || "—"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
