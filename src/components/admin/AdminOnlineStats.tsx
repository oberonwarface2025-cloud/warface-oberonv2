import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from "recharts";
import { TrendingUp, Users } from "lucide-react";
import { format, subDays, subHours } from "date-fns";
import { ptBR } from "date-fns/locale";

interface PeakData {
  id: string;
  peak_count: number;
  recorded_at: string;
}

const AdminOnlineStats = () => {
  const [peaks, setPeaks] = useState<PeakData[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState("7d");
  const [maxPeak, setMaxPeak] = useState<{ count: number; date: string } | null>(null);

  useEffect(() => {
    fetchPeaks();
  }, [period]);

  const fetchPeaks = async () => {
    setLoading(true);
    
    let startDate: Date;
    switch (period) {
      case "24h":
        startDate = subHours(new Date(), 24);
        break;
      case "7d":
        startDate = subDays(new Date(), 7);
        break;
      case "30d":
        startDate = subDays(new Date(), 30);
        break;
      default:
        startDate = subDays(new Date(), 7);
    }

    const { data, error } = await supabase
      .from("online_peaks")
      .select("*")
      .gte("recorded_at", startDate.toISOString())
      .order("recorded_at", { ascending: true });

    if (!error && data) {
      setPeaks(data);
      
      // Find max peak
      if (data.length > 0) {
        const max = data.reduce((prev, current) => 
          prev.peak_count > current.peak_count ? prev : current
        );
        setMaxPeak({
          count: max.peak_count,
          date: format(new Date(max.recorded_at), "dd/MM/yyyy HH:mm", { locale: ptBR })
        });
      } else {
        setMaxPeak(null);
      }
    }
    
    setLoading(false);
  };

  const chartData = peaks.map(peak => ({
    time: format(new Date(peak.recorded_at), period === "24h" ? "HH:mm" : "dd/MM HH:mm", { locale: ptBR }),
    count: peak.peak_count,
    fullDate: format(new Date(peak.recorded_at), "dd/MM/yyyy HH:mm:ss", { locale: ptBR })
  }));

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-primary" />
          Histórico de Picos Online
        </CardTitle>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="24h">Últimas 24h</SelectItem>
            <SelectItem value="7d">Últimos 7 dias</SelectItem>
            <SelectItem value="30d">Últimos 30 dias</SelectItem>
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent>
        {maxPeak && (
          <div className="mb-6 p-4 bg-primary/10 rounded-lg border border-primary/20">
            <div className="flex items-center gap-2 text-primary mb-1">
              <Users className="w-5 h-5" />
              <span className="font-semibold">Recorde de Pico</span>
            </div>
            <p className="text-2xl font-bold text-primary">{maxPeak.count} usuários</p>
            <p className="text-sm text-muted-foreground">Em {maxPeak.date}</p>
          </div>
        )}

        {loading ? (
          <div className="h-64 flex items-center justify-center text-muted-foreground">
            Carregando dados...
          </div>
        ) : chartData.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-muted-foreground">
            Nenhum dado registrado ainda
          </div>
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="time" 
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickLine={false}
                />
                <YAxis 
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                    color: "hsl(var(--foreground))"
                  }}
                  formatter={(value: number) => [`${value} usuários`, "Online"]}
                  labelFormatter={(label, payload) => payload?.[0]?.payload?.fullDate || label}
                />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  fill="url(#colorCount)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AdminOnlineStats;
