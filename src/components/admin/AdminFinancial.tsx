import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, DollarSign, RefreshCw, Lock, CalendarIcon, BarChart3, FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  format,
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  subDays,
  subMonths,
  setMonth,
  setYear,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import { useAuth } from "@/hooks/useAuth";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";

interface Purchase {
  id: string;
  created_at: string;
  payment_status: string;
  user_id: string;
  is_test: boolean | null;
  price_paid: number | null;
  shop_plans: { name: string; price: number } | null;
  profiles?: { nick: string | null; email: string } | null;
}

type ProfileRow = { id: string; nick: string | null; email: string };

export const AdminFinancial = () => {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState<string>("since_yesterday");
  const [customMonth, setCustomMonth] = useState<number>(new Date().getMonth());
  const [customYear, setCustomYear] = useState<number>(new Date().getFullYear());
  const { hasFinancialAccess } = useAuth();

  const fetchData = async () => {
    setLoading(true);

    if (!hasFinancialAccess) {
      setLoading(false);
      return;
    }

    const { data: purchasesData, error } = await supabase
      .from("purchases")
      .select(
        `
        id,
        created_at,
        payment_status,
        user_id,
        is_test,
        price_paid,
        shop_plans(name, price)
      `
      )
      .order("created_at", { ascending: false });

    if (error) {
      toast.error("Erro ao carregar vendas");
      setPurchases([]);
      setLoading(false);
      return;
    }

    const basePurchases = ((purchasesData as unknown as Purchase[]) ?? []).map((p) => ({
      ...p,
      profiles: null,
    }));

    const userIds = Array.from(new Set(basePurchases.map((p) => p.user_id).filter(Boolean)));

    if (userIds.length > 0) {
      const { data: profilesData, error: profilesError } = await supabase
        .from("profiles")
        .select("id, nick, email")
        .in("id", userIds);

      if (profilesError) {
        toast.error("Erro ao carregar usuários");
        setPurchases(basePurchases);
        setLoading(false);
        return;
      }

      const profileById = new Map<string, ProfileRow>();
      (profilesData ?? []).forEach((pr) => profileById.set(pr.id, pr as ProfileRow));

      setPurchases(
        basePurchases.map((p) => ({
          ...p,
          profiles: profileById.get(p.user_id)
            ? {
                nick: profileById.get(p.user_id)!.nick,
                email: profileById.get(p.user_id)!.email,
              }
            : null,
        }))
      );
      setLoading(false);
      return;
    }

    setPurchases(basePurchases);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [hasFinancialAccess]);

  const toggleTestStatus = async (purchaseId: string, currentStatus: boolean) => {
    const { error } = await supabase
      .from("purchases")
      .update({ is_test: !currentStatus })
      .eq("id", purchaseId);

    if (error) {
      toast.error("Erro ao atualizar status de teste");
      return;
    }

    setPurchases(prev => 
      prev.map(p => p.id === purchaseId ? { ...p, is_test: !currentStatus } : p)
    );
    toast.success(!currentStatus ? "Marcado como teste" : "Removido de teste");
  };

  // Filter purchases by period and exclude test sales from revenue
  // Using Brazil timezone (UTC-3) for correct date filtering
  const { filteredPurchases, totalRevenue } = useMemo(() => {
    // Get current time in Brazil timezone
    const now = new Date();
    const brazilOffset = -3 * 60; // UTC-3 in minutes
    const localOffset = now.getTimezoneOffset();
    const diff = brazilOffset - localOffset;
    const brazilNow = new Date(now.getTime() + diff * 60 * 1000);
    
    let periodStart: Date;
    let periodEnd: Date;

    if (selectedPeriod === "custom_month") {
      const customDate = setYear(setMonth(brazilNow, customMonth), customYear);
      periodStart = startOfMonth(customDate);
      periodEnd = endOfMonth(customDate);
    } else {
      const periods = {
        since_yesterday: {
          start: startOfDay(subDays(brazilNow, 1)),
          end: brazilNow,
        },
        today: {
          start: startOfDay(brazilNow),
          end: endOfDay(brazilNow),
        },
        week: {
          start: startOfWeek(brazilNow, { locale: ptBR }),
          end: endOfWeek(brazilNow, { locale: ptBR }),
        },
        month: {
          start: startOfMonth(brazilNow),
          end: endOfMonth(brazilNow),
        },
      };
      const period = periods[selectedPeriod as keyof typeof periods] || periods.today;
      periodStart = period.start;
      periodEnd = period.end;
    }
    
    const filtered = purchases.filter(p => {
      const purchaseDate = new Date(p.created_at);
      const purchaseBrazil = new Date(purchaseDate.getTime() + diff * 60 * 1000);
      return purchaseBrazil >= periodStart && purchaseBrazil <= periodEnd;
    });

    const revenue = filtered
      .filter((p) => p.is_test !== true && p.payment_status === "approved")
      .reduce((sum, p) => sum + (p.price_paid ?? p.shop_plans?.price ?? 0), 0);

    return { filteredPurchases: filtered, totalRevenue: revenue };
  }, [purchases, selectedPeriod, customMonth, customYear]);

  if (!hasFinancialAccess) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Lock className="h-16 w-16 text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Acesso Restrito</h2>
        <p className="text-muted-foreground max-w-md">
          Você não tem permissão para acessar o painel financeiro. 
          Entre em contato com o administrador para solicitar acesso.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const monthNames = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
  ];

  const periodLabels: Record<string, string> = {
    since_yesterday: "Desde ontem",
    today: "Hoje",
    week: "Esta Semana",
    month: "Este Mês",
    custom_month: `${monthNames[customMonth]} ${customYear}`,
  };

  // Generate year options (last 3 years)
  const currentYear = new Date().getFullYear();
  const yearOptions = [currentYear, currentYear - 1, currentYear - 2];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-primary" />
            Painel Financeiro
          </h2>
          <p className="text-muted-foreground">Rendimentos do período selecionado</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CalendarIcon className="h-4 w-4 text-muted-foreground" />
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Período" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="since_yesterday">Desde ontem</SelectItem>
              <SelectItem value="today">Diário</SelectItem>
              <SelectItem value="week">Semanal</SelectItem>
              <SelectItem value="month">Mês atual</SelectItem>
              <SelectItem value="custom_month">Mês específico</SelectItem>
            </SelectContent>
          </Select>
          {selectedPeriod === "custom_month" && (
            <>
              <Select value={String(customMonth)} onValueChange={(v) => setCustomMonth(Number(v))}>
                <SelectTrigger className="w-[130px]">
                  <SelectValue placeholder="Mês" />
                </SelectTrigger>
                <SelectContent>
                  {monthNames.map((name, i) => (
                    <SelectItem key={i} value={String(i)}>{name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={String(customYear)} onValueChange={(v) => setCustomYear(Number(v))}>
                <SelectTrigger className="w-[90px]">
                  <SelectValue placeholder="Ano" />
                </SelectTrigger>
                <SelectContent>
                  {yearOptions.map((y) => (
                    <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          )}
          <Button variant="outline" size="icon" onClick={fetchData}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Revenue Card */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Rendimento {periodLabels[selectedPeriod]}
          </CardTitle>
          <DollarSign className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-primary">
            R$ {totalRevenue.toFixed(2)}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {filteredPurchases.filter((p) => p.is_test !== true && p.payment_status === "approved").length} aprovadas ·{" "}
            {filteredPurchases.filter((p) => p.is_test === true && p.payment_status === "approved").length} testes aprovados ·{" "}
            {filteredPurchases.filter((p) => p.payment_status !== "approved").length} não aprovadas
          </p>
        </CardContent>
      </Card>

      {/* Sales Table */}
      <Card>
        <CardHeader>
          <CardTitle>Vendas - {periodLabels[selectedPeriod]}</CardTitle>
        </CardHeader>
        <CardContent>
          {filteredPurchases.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Nenhuma venda no período selecionado
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Nick</TableHead>
                  <TableHead>Plano</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead className="text-center">Teste</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPurchases.map((purchase) => (
                  <TableRow key={purchase.id} className={purchase.is_test === true ? "opacity-50" : ""}>
                    <TableCell>
                      {format(new Date(purchase.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                    </TableCell>
                    <TableCell>
                      {purchase.profiles?.nick || purchase.profiles?.email || "Desconhecido"}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {purchase.shop_plans?.name || "Desconhecido"}
                      </Badge>
                    </TableCell>
                    <TableCell className={purchase.is_test === true ? "line-through" : "font-medium text-primary"}>
                      R$ {(purchase.price_paid ?? purchase.shop_plans?.price ?? 0).toFixed(2)}
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-2">
                        <Switch
                          checked={purchase.is_test === true}
                          onCheckedChange={() => toggleTestStatus(purchase.id, purchase.is_test === true)}
                        />
                        {purchase.is_test === true && (
                          <FlaskConical className="h-4 w-4 text-muted-foreground" />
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
    </div>
  );
};
