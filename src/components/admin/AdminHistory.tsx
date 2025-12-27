import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Loader2, ShoppingCart, Download, RefreshCw, FileText, CalendarIcon, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { format, startOfMonth, endOfMonth, setMonth, setYear } from "date-fns";
import { ptBR } from "date-fns/locale";
import jsPDF from "jspdf";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface WeaponSelected {
  id: string;
  name: string;
  category: string;
}

interface PurchaseHistory {
  id: string;
  created_at: string;
  payment_status: string;
  user_id: string;
  price_paid: number | null;
  profiles: { email: string; nick: string | null } | null;
  shop_plans: { name: string; cash_amount: number; price: number; has_permanent_weapons: boolean } | null;
  cash_pins: { pin_code: string } | null;
  weapon_requests: { weapons_selected: WeaponSelected[] | null } | null;
}

interface DownloadLog {
  id: string;
  downloaded_at: string;
  user_email: string | null;
  user_nick: string | null;
  downloads: { title: string; version: string } | null;
}

const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

export const AdminHistory = () => {
  const [purchases, setPurchases] = useState<PurchaseHistory[]>([]);
  const [downloadLogs, setDownloadLogs] = useState<DownloadLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState<string>(String(new Date().getMonth()));
  const [selectedYear, setSelectedYear] = useState<string>(String(new Date().getFullYear()));
  const { hasFinancialAccess } = useAuth();
  
  // Edit price modal state
  const [editingPurchase, setEditingPurchase] = useState<PurchaseHistory | null>(null);
  const [editPriceValue, setEditPriceValue] = useState<string>("");
  const [savingPrice, setSavingPrice] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    
    // Only fetch purchases if user has financial access
    if (hasFinancialAccess) {
      // Fetch purchases with related data
      const { data: purchasesData } = await supabase
        .from("purchases")
        .select(`
          id,
          created_at,
          payment_status,
          user_id,
          price_paid,
          shop_plans(name, cash_amount, price, has_permanent_weapons),
          cash_pins(pin_code)
        `)
        .order("created_at", { ascending: false })
        .limit(100);

      // Fetch weapon requests for purchases with permanent weapons
      const purchaseIds = purchasesData?.map(p => p.id) || [];
      const { data: weaponRequestsData } = await supabase
        .from("weapon_requests")
        .select("purchase_id, weapons_selected")
        .in("purchase_id", purchaseIds);

      const weaponRequestsMap = new Map(weaponRequestsData?.map(wr => [wr.purchase_id, wr]) || []);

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
          profiles: profilesMap.get(purchase.user_id) || null,
          weapon_requests: weaponRequestsMap.get(purchase.id) || null
        })) as unknown as PurchaseHistory[];
      }
      setPurchases(purchasesWithProfiles);
    }

    // Fetch download logs (available to all admins)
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

    if (logsData) setDownloadLogs(logsData as unknown as DownloadLog[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [hasFinancialAccess]);

  const handleEditPrice = (purchase: PurchaseHistory) => {
    setEditingPurchase(purchase);
    const currentPrice = purchase.price_paid ?? purchase.shop_plans?.price ?? 0;
    setEditPriceValue(currentPrice.toFixed(2));
  };

  const handleSavePrice = async () => {
    if (!editingPurchase) return;
    
    const newPrice = parseFloat(editPriceValue.replace(",", "."));
    if (isNaN(newPrice) || newPrice < 0) {
      toast.error("Valor inválido");
      return;
    }

    setSavingPrice(true);
    const { error } = await supabase
      .from("purchases")
      .update({ price_paid: newPrice })
      .eq("id", editingPurchase.id);

    if (error) {
      toast.error("Erro ao atualizar preço");
      console.error(error);
    } else {
      toast.success("Preço atualizado com sucesso!");
      setPurchases(prev => 
        prev.map(p => p.id === editingPurchase.id ? { ...p, price_paid: newPrice } : p)
      );
      setEditingPurchase(null);
    }
    setSavingPrice(false);
  };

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

  const exportSalesReport = () => {
    if (!hasFinancialAccess) {
      toast.error("Você não tem acesso ao painel financeiro");
      return;
    }

    // Filter by selected month and year - only approved sales
    const monthStart = startOfMonth(setYear(setMonth(new Date(), parseInt(selectedMonth)), parseInt(selectedYear)));
    const monthEnd = endOfMonth(monthStart);
    
    const filteredPurchases = purchases.filter(p => {
      const purchaseDate = new Date(p.created_at);
      return p.payment_status === "approved" && purchaseDate >= monthStart && purchaseDate <= monthEnd;
    });
    
    if (filteredPurchases.length === 0) {
      toast.error(`Nenhuma venda aprovada em ${MONTHS[parseInt(selectedMonth)]}/${selectedYear}`);
      return;
    }

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    
    // Header
    doc.setFontSize(20);
    doc.setFont("helvetica", "bold");
    doc.text("RELATÓRIO DE VENDAS", pageWidth / 2, 20, { align: "center" });
    
    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");
    doc.text(`${MONTHS[parseInt(selectedMonth)]} de ${selectedYear}`, pageWidth / 2, 28, { align: "center" });
    
    doc.setFontSize(9);
    doc.text(`Gerado em: ${format(new Date(), "dd/MM/yyyy HH:mm", { locale: ptBR })}`, pageWidth / 2, 34, { align: "center" });
    
    // Calculate totals - use price_paid if available, fallback to shop_plans.price
    const totalRevenue = filteredPurchases.reduce((sum, p) => sum + (p.price_paid ?? p.shop_plans?.price ?? 0), 0);
    const totalCash = filteredPurchases.reduce((sum, p) => sum + (p.shop_plans?.cash_amount || 0), 0);
    
    // Summary box
    doc.setFillColor(240, 240, 240);
    doc.rect(14, 40, pageWidth - 28, 25, "F");
    
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("RESUMO", 20, 50);
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Total de Vendas: ${filteredPurchases.length}`, 20, 57);
    doc.text(`Total Cash Vendido: ${totalCash.toLocaleString('pt-BR')}`, 80, 57);
    
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 128, 0);
    doc.text(`SALDO TOTAL: R$ ${totalRevenue.toFixed(2)}`, pageWidth - 20, 52, { align: "right" });
    doc.setTextColor(0, 0, 0);
    
    // Table header
    let yPos = 70;
    doc.setFillColor(50, 50, 50);
    doc.rect(14, yPos - 5, pageWidth - 28, 8, "F");
    
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(255, 255, 255);
    doc.text("DATA", 16, yPos);
    doc.text("USUÁRIO", 45, yPos);
    doc.text("PACOTE", 100, yPos);
    doc.text("CASH", 145, yPos);
    doc.text("VALOR", 175, yPos);
    doc.setTextColor(0, 0, 0);
    
    yPos += 8;
    
    // Table rows
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    
    filteredPurchases.forEach((purchase, index) => {
      if (yPos > 270) {
        doc.addPage();
        yPos = 20;
      }
      
      if (index % 2 === 0) {
        doc.setFillColor(248, 248, 248);
        doc.rect(14, yPos - 4, pageWidth - 28, 7, "F");
      }
      
      const dateStr = format(new Date(purchase.created_at), "dd/MM/yy HH:mm", { locale: ptBR });
      const userStr = purchase.profiles?.nick || purchase.profiles?.email?.split("@")[0] || "—";
      const planStr = purchase.shop_plans?.name || "—";
      const cashStr = purchase.shop_plans?.cash_amount?.toLocaleString('pt-BR') || "—";
      const priceValue = purchase.price_paid ?? purchase.shop_plans?.price ?? 0;
      const priceStr = `R$ ${priceValue.toFixed(2)}`;
      
      doc.text(dateStr, 16, yPos);
      doc.text(userStr.substring(0, 20), 45, yPos);
      doc.text(planStr.substring(0, 18), 100, yPos);
      doc.text(cashStr, 145, yPos);
      doc.text(priceStr, 175, yPos);
      
      yPos += 7;
    });
    
    // Footer
    yPos += 10;
    doc.setDrawColor(200, 200, 200);
    doc.line(14, yPos, pageWidth - 14, yPos);
    
    yPos += 10;
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text(`TOTAL ARRECADADO: R$ ${totalRevenue.toFixed(2)}`, pageWidth / 2, yPos, { align: "center" });
    
    doc.save(`relatorio-vendas-${MONTHS[parseInt(selectedMonth)].toLowerCase()}-${selectedYear}.pdf`);
    toast.success("Relatório de vendas exportado com sucesso!");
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
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">Histórico</h2>
        <div className="flex flex-wrap items-center gap-2">
          {hasFinancialAccess && (
            <>
              <div className="flex items-center gap-2">
                <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                  <SelectTrigger className="w-[130px]">
                    <SelectValue placeholder="Mês" />
                  </SelectTrigger>
                  <SelectContent>
                    {MONTHS.map((month, index) => (
                      <SelectItem key={index} value={String(index)}>
                        {month}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={selectedYear} onValueChange={setSelectedYear}>
                  <SelectTrigger className="w-[90px]">
                    <SelectValue placeholder="Ano" />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map((year) => (
                      <SelectItem key={year} value={String(year)}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button variant="outline" onClick={exportSalesReport}>
                <FileText className="h-4 w-4 mr-2" />
                Exportar PDF
              </Button>
            </>
          )}
          <Button variant="outline" onClick={fetchData}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar
          </Button>
        </div>
      </div>

      <Tabs defaultValue={hasFinancialAccess ? "purchases" : "downloads"} className="w-full">
        <TabsList className={`grid w-full ${hasFinancialAccess ? "grid-cols-2" : "grid-cols-1"}`}>
          {hasFinancialAccess && (
            <TabsTrigger value="purchases" className="flex items-center gap-2">
              <ShoppingCart className="h-4 w-4" />
              Compras ({purchases.length})
            </TabsTrigger>
          )}
          <TabsTrigger value="downloads" className="flex items-center gap-2">
            <Download className="h-4 w-4" />
            Downloads ({downloadLogs.length})
          </TabsTrigger>
        </TabsList>

        {hasFinancialAccess && (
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
                        <TableHead>Armas</TableHead>
                        <TableHead>Valor</TableHead>
                        <TableHead>PIN</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="w-10"></TableHead>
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
                            {purchase.shop_plans && purchase.shop_plans.cash_amount > 0 && (
                              <span className="text-xs text-muted-foreground ml-1">
                                ({purchase.shop_plans.cash_amount} Cash)
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-sm">
                            {purchase.weapon_requests?.weapons_selected && purchase.weapon_requests.weapons_selected.length > 0 ? (
                              <div className="flex flex-col gap-1">
                                {purchase.weapon_requests.weapons_selected.map((weapon, idx) => (
                                  <Badge key={idx} variant="outline" className="text-xs w-fit">
                                    {weapon.name}
                                  </Badge>
                                ))}
                              </div>
                            ) : purchase.shop_plans?.has_permanent_weapons ? (
                              <span className="text-muted-foreground">Não selecionadas</span>
                            ) : (
                              "—"
                            )}
                          </TableCell>
                          <TableCell className="font-medium text-primary">
                            {purchase.price_paid 
                              ? `R$ ${purchase.price_paid.toFixed(2)}` 
                              : purchase.shop_plans 
                                ? `R$ ${purchase.shop_plans.price.toFixed(2)}` 
                                : "—"}
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {purchase.cash_pins?.pin_code || "—"}
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(purchase.payment_status)}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEditPrice(purchase)}
                              title="Editar preço pago"
                            >
                              <Pencil className="h-4 w-4" />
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
        )}

        {/* Edit Price Modal */}
        <Dialog open={!!editingPurchase} onOpenChange={(open) => !open && setEditingPurchase(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Editar Preço Pago</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Usuário</Label>
                <p className="text-sm text-muted-foreground">
                  {editingPurchase?.profiles?.nick || editingPurchase?.profiles?.email || "—"}
                </p>
              </div>
              <div className="space-y-2">
                <Label>Pacote</Label>
                <p className="text-sm text-muted-foreground">
                  {editingPurchase?.shop_plans?.name || "—"}
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="price">Preço Pago (R$)</Label>
                <Input
                  id="price"
                  type="text"
                  value={editPriceValue}
                  onChange={(e) => setEditPriceValue(e.target.value)}
                  placeholder="0.00"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingPurchase(null)}>
                Cancelar
              </Button>
              <Button onClick={handleSavePrice} disabled={savingPrice}>
                {savingPrice && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Salvar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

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
