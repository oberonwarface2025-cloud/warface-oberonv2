import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Loader2, TrendingUp, TrendingDown, DollarSign, ShoppingCart, Package, RefreshCw, Lock, CalendarIcon, BarChart3, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { format, startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, subDays, subMonths, eachDayOfInterval, eachMonthOfInterval } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useAuth } from "@/hooks/useAuth";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, AreaChart, Area, CartesianGrid, Legend } from "recharts";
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

interface Purchase {
  id: string;
  created_at: string;
  payment_status: string;
  user_id: string;
  shop_plans: { name: string; cash_amount: number; price: number; crown_amount: number; gp_amount: number } | null;
}

interface PlanSummary {
  name: string;
  count: number;
  revenue: number;
}

const COLORS = ['hsl(var(--primary))', 'hsl(var(--accent))', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export const AdminFinancial = () => {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState<string>("month");
  const { hasFinancialAccess } = useAuth();

  const fetchData = async () => {
    setLoading(true);
    
    if (!hasFinancialAccess) {
      setLoading(false);
      return;
    }

    // Fetch all approved purchases for the last year
    const yearStart = startOfYear(new Date());
    const { data: purchasesData } = await supabase
      .from("purchases")
      .select(`
        id,
        created_at,
        payment_status,
        user_id,
        shop_plans(name, cash_amount, price, crown_amount, gp_amount)
      `)
      .eq("payment_status", "approved")
      .gte("created_at", yearStart.toISOString())
      .order("created_at", { ascending: true });

    if (purchasesData) {
      setPurchases(purchasesData as unknown as Purchase[]);
    }
    
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [hasFinancialAccess]);

  // Calculate metrics based on selected period
  const metrics = useMemo(() => {
    const now = new Date();
    
    // Define period ranges
    const periods = {
      today: {
        start: startOfDay(now),
        end: endOfDay(now),
        prevStart: startOfDay(subDays(now, 1)),
        prevEnd: endOfDay(subDays(now, 1)),
      },
      week: {
        start: startOfWeek(now, { locale: ptBR }),
        end: endOfWeek(now, { locale: ptBR }),
        prevStart: startOfWeek(subDays(now, 7), { locale: ptBR }),
        prevEnd: endOfWeek(subDays(now, 7), { locale: ptBR }),
      },
      month: {
        start: startOfMonth(now),
        end: endOfMonth(now),
        prevStart: startOfMonth(subMonths(now, 1)),
        prevEnd: endOfMonth(subMonths(now, 1)),
      },
      year: {
        start: startOfYear(now),
        end: endOfYear(now),
        prevStart: startOfYear(subMonths(now, 12)),
        prevEnd: endOfYear(subMonths(now, 12)),
      },
    };

    const period = periods[selectedPeriod as keyof typeof periods];
    
    // Filter purchases by period
    const currentPurchases = purchases.filter(p => {
      const date = new Date(p.created_at);
      return date >= period.start && date <= period.end;
    });

    const prevPurchases = purchases.filter(p => {
      const date = new Date(p.created_at);
      return date >= period.prevStart && date <= period.prevEnd;
    });

    // Calculate totals
    const currentRevenue = currentPurchases.reduce((sum, p) => sum + (p.shop_plans?.price || 0), 0);
    const prevRevenue = prevPurchases.reduce((sum, p) => sum + (p.shop_plans?.price || 0), 0);
    
    const currentSales = currentPurchases.length;
    const prevSales = prevPurchases.length;

    const currentCash = currentPurchases.reduce((sum, p) => sum + (p.shop_plans?.cash_amount || 0), 0);
    const prevCash = prevPurchases.reduce((sum, p) => sum + (p.shop_plans?.cash_amount || 0), 0);

    // Unique buyers
    const currentBuyers = new Set(currentPurchases.map(p => p.user_id)).size;
    const prevBuyers = new Set(prevPurchases.map(p => p.user_id)).size;

    // Calculate percentage changes
    const revenueChange = prevRevenue > 0 ? ((currentRevenue - prevRevenue) / prevRevenue) * 100 : 0;
    const salesChange = prevSales > 0 ? ((currentSales - prevSales) / prevSales) * 100 : 0;
    const cashChange = prevCash > 0 ? ((currentCash - prevCash) / prevCash) * 100 : 0;
    const buyersChange = prevBuyers > 0 ? ((currentBuyers - prevBuyers) / prevBuyers) * 100 : 0;

    // Average ticket
    const avgTicket = currentSales > 0 ? currentRevenue / currentSales : 0;

    return {
      revenue: currentRevenue,
      revenueChange,
      sales: currentSales,
      salesChange,
      cash: currentCash,
      cashChange,
      buyers: currentBuyers,
      buyersChange,
      avgTicket,
      purchases: currentPurchases,
    };
  }, [purchases, selectedPeriod]);

  // Chart data for daily/monthly breakdown
  const chartData = useMemo(() => {
    const now = new Date();
    
    if (selectedPeriod === "today" || selectedPeriod === "week") {
      // Show daily data for last 7 days
      const days = eachDayOfInterval({
        start: subDays(now, 6),
        end: now,
      });

      return days.map(day => {
        const dayPurchases = purchases.filter(p => {
          const date = new Date(p.created_at);
          return date >= startOfDay(day) && date <= endOfDay(day);
        });

        return {
          name: format(day, "dd/MM", { locale: ptBR }),
          vendas: dayPurchases.length,
          faturamento: dayPurchases.reduce((sum, p) => sum + (p.shop_plans?.price || 0), 0),
        };
      });
    } else if (selectedPeriod === "month") {
      // Show daily data for current month
      const days = eachDayOfInterval({
        start: startOfMonth(now),
        end: now,
      });

      return days.map(day => {
        const dayPurchases = purchases.filter(p => {
          const date = new Date(p.created_at);
          return date >= startOfDay(day) && date <= endOfDay(day);
        });

        return {
          name: format(day, "dd", { locale: ptBR }),
          vendas: dayPurchases.length,
          faturamento: dayPurchases.reduce((sum, p) => sum + (p.shop_plans?.price || 0), 0),
        };
      });
    } else {
      // Show monthly data for the year
      const months = eachMonthOfInterval({
        start: startOfYear(now),
        end: now,
      });

      return months.map(month => {
        const monthPurchases = purchases.filter(p => {
          const date = new Date(p.created_at);
          return date >= startOfMonth(month) && date <= endOfMonth(month);
        });

        return {
          name: format(month, "MMM", { locale: ptBR }),
          vendas: monthPurchases.length,
          faturamento: monthPurchases.reduce((sum, p) => sum + (p.shop_plans?.price || 0), 0),
        };
      });
    }
  }, [purchases, selectedPeriod]);

  // Plan breakdown for pie chart
  const planBreakdown = useMemo(() => {
    const planMap = new Map<string, PlanSummary>();
    
    metrics.purchases.forEach(p => {
      const planName = p.shop_plans?.name || "Desconhecido";
      const existing = planMap.get(planName) || { name: planName, count: 0, revenue: 0 };
      existing.count += 1;
      existing.revenue += p.shop_plans?.price || 0;
      planMap.set(planName, existing);
    });

    return Array.from(planMap.values()).sort((a, b) => b.revenue - a.revenue);
  }, [metrics.purchases]);

  // Recent sales for the table
  const recentSales = useMemo(() => {
    return [...purchases]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 10);
  }, [purchases]);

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

  const periodLabels: Record<string, string> = {
    today: "Hoje",
    week: "Esta Semana",
    month: "Este Mês",
    year: "Este Ano",
  };

  const chartConfig = {
    vendas: {
      label: "Vendas",
      color: "hsl(var(--primary))",
    },
    faturamento: {
      label: "Faturamento",
      color: "hsl(var(--accent))",
    },
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-primary" />
            Painel Financeiro
          </h2>
          <p className="text-muted-foreground">Acompanhe as métricas de vendas e faturamento</p>
        </div>
        <div className="flex items-center gap-2">
          <CalendarIcon className="h-4 w-4 text-muted-foreground" />
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Período" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="today">Hoje</SelectItem>
              <SelectItem value="week">Esta Semana</SelectItem>
              <SelectItem value="month">Este Mês</SelectItem>
              <SelectItem value="year">Este Ano</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" onClick={fetchData}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Faturamento</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">
              R$ {metrics.revenue.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              {metrics.revenueChange >= 0 ? (
                <TrendingUp className="h-3 w-3 text-green-500" />
              ) : (
                <TrendingDown className="h-3 w-3 text-red-500" />
              )}
              <span className={metrics.revenueChange >= 0 ? "text-green-500" : "text-red-500"}>
                {metrics.revenueChange >= 0 ? "+" : ""}{metrics.revenueChange.toFixed(1)}%
              </span>
              vs período anterior
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Vendas</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.sales}</div>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              {metrics.salesChange >= 0 ? (
                <TrendingUp className="h-3 w-3 text-green-500" />
              ) : (
                <TrendingDown className="h-3 w-3 text-red-500" />
              )}
              <span className={metrics.salesChange >= 0 ? "text-green-500" : "text-red-500"}>
                {metrics.salesChange >= 0 ? "+" : ""}{metrics.salesChange.toFixed(1)}%
              </span>
              vs período anterior
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Compradores</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.buyers}</div>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              {metrics.buyersChange >= 0 ? (
                <TrendingUp className="h-3 w-3 text-green-500" />
              ) : (
                <TrendingDown className="h-3 w-3 text-red-500" />
              )}
              <span className={metrics.buyersChange >= 0 ? "text-green-500" : "text-red-500"}>
                {metrics.buyersChange >= 0 ? "+" : ""}{metrics.buyersChange.toFixed(1)}%
              </span>
              vs período anterior
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ticket Médio</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              R$ {metrics.avgTicket.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">
              {metrics.cash.toLocaleString('pt-BR')} Cash vendido
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Faturamento - {periodLabels[selectedPeriod]}</CardTitle>
            <CardDescription>Evolução do faturamento no período</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-[300px]">
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="name" className="text-xs" />
                <YAxis className="text-xs" tickFormatter={(value) => `R$${value}`} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area
                  type="monotone"
                  dataKey="faturamento"
                  stroke="hsl(var(--primary))"
                  fill="hsl(var(--primary))"
                  fillOpacity={0.3}
                  name="Faturamento"
                />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Plan Distribution Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Pacotes Mais Vendidos</CardTitle>
            <CardDescription>Distribuição por plano</CardDescription>
          </CardHeader>
          <CardContent>
            {planBreakdown.length > 0 ? (
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={planBreakdown}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                      labelLine={false}
                    >
                      {planBreakdown.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <ChartTooltip 
                      formatter={(value, name, props) => [
                        `${value} vendas - R$ ${props.payload.revenue.toFixed(2)}`,
                        props.payload.name
                      ]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                Sem vendas no período
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Sales Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Vendas - {periodLabels[selectedPeriod]}</CardTitle>
          <CardDescription>Quantidade de vendas realizadas</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={chartConfig} className="h-[250px]">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="name" className="text-xs" />
              <YAxis className="text-xs" />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="vendas" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} name="Vendas" />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>

      {/* Plan Breakdown Table */}
      <Card>
        <CardHeader>
          <CardTitle>Resumo por Pacote - {periodLabels[selectedPeriod]}</CardTitle>
          <CardDescription>Detalhamento de vendas por plano</CardDescription>
        </CardHeader>
        <CardContent>
          {planBreakdown.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pacote</TableHead>
                  <TableHead className="text-right">Vendas</TableHead>
                  <TableHead className="text-right">Faturamento</TableHead>
                  <TableHead className="text-right">% do Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {planBreakdown.map((plan) => (
                  <TableRow key={plan.name}>
                    <TableCell className="font-medium">{plan.name}</TableCell>
                    <TableCell className="text-right">{plan.count}</TableCell>
                    <TableCell className="text-right font-medium text-primary">
                      R$ {plan.revenue.toFixed(2)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant="secondary">
                        {((plan.revenue / metrics.revenue) * 100).toFixed(1)}%
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-muted/50">
                  <TableCell className="font-bold">Total</TableCell>
                  <TableCell className="text-right font-bold">{metrics.sales}</TableCell>
                  <TableCell className="text-right font-bold text-primary">
                    R$ {metrics.revenue.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge>100%</Badge>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          ) : (
            <p className="text-center text-muted-foreground py-8">
              Nenhuma venda registrada no período.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Recent Sales */}
      <Card>
        <CardHeader>
          <CardTitle>Vendas Recentes</CardTitle>
          <CardDescription>Últimas 10 vendas aprovadas</CardDescription>
        </CardHeader>
        <CardContent>
          {recentSales.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Pacote</TableHead>
                  <TableHead>Cash</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentSales.map((sale) => (
                  <TableRow key={sale.id}>
                    <TableCell className="text-sm">
                      {format(new Date(sale.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                    </TableCell>
                    <TableCell>{sale.shop_plans?.name || "—"}</TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {sale.shop_plans?.cash_amount?.toLocaleString('pt-BR') || 0} Cash
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium text-primary">
                      R$ {sale.shop_plans?.price?.toFixed(2) || "0.00"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-center text-muted-foreground py-8">
              Nenhuma venda registrada.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
