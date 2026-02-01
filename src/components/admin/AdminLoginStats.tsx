import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Users, Swords, Trophy, Star, Save, BarChart3 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface LoginStat {
  key: string;
  label: string;
  value: string;
  icon: React.ElementType;
  defaultLabel: string;
  defaultValue: string;
}

const AdminLoginStats = () => {
  const [stats, setStats] = useState<LoginStat[]>([
    { key: "login_stat_1", label: "Comunidade Ativa", value: "10K+", icon: Users, defaultLabel: "Comunidade Ativa", defaultValue: "10K+" },
    { key: "login_stat_2", label: "Arsenal Completo", value: "500+", icon: Swords, defaultLabel: "Arsenal Completo", defaultValue: "500+" },
    { key: "login_stat_3", label: "Torneios", value: "24/7", icon: Trophy, defaultLabel: "Torneios", defaultValue: "24/7" },
    { key: "login_stat_4", label: "Eventos", value: "∞", icon: Star, defaultLabel: "Eventos", defaultValue: "∞" },
  ]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const { data } = await supabase
          .from("site_settings")
          .select("key, value")
          .in("key", ["login_stat_1", "login_stat_2", "login_stat_3", "login_stat_4"]);

        if (data && data.length > 0) {
          setStats(prev => prev.map(stat => {
            const dbStat = data.find(d => d.key === stat.key);
            if (dbStat?.value) {
              const [label, value] = dbStat.value.split("|");
              return { ...stat, label: label || stat.defaultLabel, value: value || stat.defaultValue };
            }
            return stat;
          }));
        }
      } catch (error) {
        console.error("Error loading login stats:", error);
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  const handleLabelChange = (key: string, label: string) => {
    setStats(prev => prev.map(stat => 
      stat.key === key ? { ...stat, label } : stat
    ));
  };

  const handleValueChange = (key: string, value: string) => {
    setStats(prev => prev.map(stat => 
      stat.key === key ? { ...stat, value } : stat
    ));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      for (const stat of stats) {
        const combinedValue = `${stat.label}|${stat.value}`;
        await supabase
          .from("site_settings")
          .upsert({ 
            key: stat.key, 
            value: combinedValue,
            updated_at: new Date().toISOString()
          }, { onConflict: "key" });
      }
      toast.success("Estatísticas do login salvas com sucesso!");
    } catch (error) {
      console.error("Error saving login stats:", error);
      toast.error("Erro ao salvar estatísticas");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          Carregando...
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-primary" />
          <CardTitle>Estatísticas da Página de Login</CardTitle>
        </div>
        <CardDescription>
          Configure as estatísticas que aparecem na página de login/cadastro. Cada estatística tem um rótulo e um valor.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div 
                key={stat.key}
                className="p-4 rounded-xl border border-border bg-card/50 space-y-4"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                    <Icon className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-medium text-muted-foreground">
                      Estatística {stat.key.replace("login_stat_", "")}
                    </div>
                  </div>
                </div>
                
                <div className="space-y-3">
                  <div>
                    <Label className="text-xs text-muted-foreground">Rótulo</Label>
                    <Input
                      value={stat.label}
                      onChange={(e) => handleLabelChange(stat.key, e.target.value)}
                      placeholder="Ex: Comunidade Ativa"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Valor</Label>
                    <Input
                      value={stat.value}
                      onChange={(e) => handleValueChange(stat.key, e.target.value)}
                      placeholder="Ex: 10K+"
                      className="mt-1"
                    />
                  </div>
                </div>

                {/* Preview */}
                <div className="pt-3 border-t border-border/50">
                  <div className="text-xs text-muted-foreground mb-2">Preview:</div>
                  <div className="p-3 rounded-lg bg-background/50 text-center">
                    <Icon className="w-5 h-5 text-primary mx-auto mb-1" />
                    <div className="text-lg font-black text-primary">{stat.value}</div>
                    <div className="text-xs text-muted-foreground uppercase tracking-wider">{stat.label}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex justify-end">
          <Button
            onClick={handleSave}
            disabled={saving}
            className="gap-2"
          >
            <Save className="w-4 h-4" />
            {saving ? "Salvando..." : "Salvar Estatísticas"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default AdminLoginStats;
