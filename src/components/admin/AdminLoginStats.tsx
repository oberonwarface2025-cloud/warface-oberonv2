import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Users, Swords, Trophy, Star, Save, BarChart3, FileText } from "lucide-react";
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
  
  // Text descriptions
  const [tagline1, setTagline1] = useState("Entre na batalha.");
  const [tagline2, setTagline2] = useState("Domine o campo de guerra.");
  const [description, setDescription] = useState("Milhares de jogadores já estão online. Sua jornada épica começa aqui.");
  const [onlineCount, setOnlineCount] = useState("+2.500 jogadores online");
  const [onlineSubtext, setOnlineSubtext] = useState("Junte-se agora!");
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const { data } = await supabase
          .from("site_settings")
          .select("key, value")
          .in("key", [
            "login_stat_1", "login_stat_2", "login_stat_3", "login_stat_4",
            "login_tagline_1", "login_tagline_2", "login_description",
            "login_online_count", "login_online_subtext"
          ]);

        if (data && data.length > 0) {
          // Load stats
          setStats(prev => prev.map(stat => {
            const dbStat = data.find(d => d.key === stat.key);
            if (dbStat?.value) {
              const [label, value] = dbStat.value.split("|");
              return { ...stat, label: label || stat.defaultLabel, value: value || stat.defaultValue };
            }
            return stat;
          }));
          
          // Load texts
          data.forEach(item => {
            if (item.key === "login_tagline_1" && item.value) setTagline1(item.value);
            if (item.key === "login_tagline_2" && item.value) setTagline2(item.value);
            if (item.key === "login_description" && item.value) setDescription(item.value);
            if (item.key === "login_online_count" && item.value) setOnlineCount(item.value);
            if (item.key === "login_online_subtext" && item.value) setOnlineSubtext(item.value);
          });
        }
      } catch (error) {
        console.error("Error loading login settings:", error);
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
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
      // Save stats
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
      
      // Save text descriptions
      const textSettings = [
        { key: "login_tagline_1", value: tagline1 },
        { key: "login_tagline_2", value: tagline2 },
        { key: "login_description", value: description },
        { key: "login_online_count", value: onlineCount },
        { key: "login_online_subtext", value: onlineSubtext },
      ];
      
      for (const setting of textSettings) {
        await supabase
          .from("site_settings")
          .upsert({ 
            key: setting.key, 
            value: setting.value,
            updated_at: new Date().toISOString()
          }, { onConflict: "key" });
      }
      
      toast.success("Configurações do login salvas com sucesso!");
    } catch (error) {
      console.error("Error saving login settings:", error);
      toast.error("Erro ao salvar configurações");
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
    <div className="space-y-6">
      {/* Text Descriptions Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            <CardTitle>Textos da Página de Login</CardTitle>
          </div>
          <CardDescription>
            Configure os textos e descrições que aparecem na página de login/cadastro.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Tagline 1 */}
            <div className="space-y-2">
              <Label>Título Principal (Linha 1)</Label>
              <Input
                value={tagline1}
                onChange={(e) => setTagline1(e.target.value)}
                placeholder="Ex: Entre na batalha."
              />
              <p className="text-xs text-muted-foreground">Primeira linha do título em destaque</p>
            </div>
            
            {/* Tagline 2 */}
            <div className="space-y-2">
              <Label>Título Principal (Linha 2)</Label>
              <Input
                value={tagline2}
                onChange={(e) => setTagline2(e.target.value)}
                placeholder="Ex: Domine o campo de guerra."
              />
              <p className="text-xs text-muted-foreground">Segunda linha do título (aparece em cor primária)</p>
            </div>
          </div>
          
          {/* Description */}
          <div className="space-y-2">
            <Label>Descrição</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex: Milhares de jogadores já estão online..."
              rows={2}
            />
            <p className="text-xs text-muted-foreground">Texto descritivo abaixo do título</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Online Count */}
            <div className="space-y-2">
              <Label>Contador de Jogadores Online</Label>
              <Input
                value={onlineCount}
                onChange={(e) => setOnlineCount(e.target.value)}
                placeholder="Ex: +2.500 jogadores online"
              />
              <p className="text-xs text-muted-foreground">Texto do contador de jogadores</p>
            </div>
            
            {/* Online Subtext */}
            <div className="space-y-2">
              <Label>Subtexto do Contador</Label>
              <Input
                value={onlineSubtext}
                onChange={(e) => setOnlineSubtext(e.target.value)}
                placeholder="Ex: Junte-se agora!"
              />
              <p className="text-xs text-muted-foreground">Texto abaixo do contador</p>
            </div>
          </div>
          
          {/* Preview */}
          <div className="p-6 rounded-xl bg-background/50 border border-border">
            <div className="text-xs text-muted-foreground mb-4 uppercase tracking-wider">Preview:</div>
            <div className="space-y-4">
              <h2 className="text-2xl font-bold text-foreground leading-tight">
                {tagline1}
                <br />
                <span className="text-primary">{tagline2}</span>
              </h2>
              <p className="text-muted-foreground">{description}</p>
              <div className="flex items-center gap-2">
                <div className="text-sm font-medium text-foreground">{onlineCount}</div>
                <div className="text-xs text-muted-foreground">{onlineSubtext}</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-primary" />
            <CardTitle>Estatísticas da Página de Login</CardTitle>
          </div>
          <CardDescription>
            Configure as estatísticas que aparecem na página de login/cadastro.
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
              {saving ? "Salvando..." : "Salvar Configurações"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminLoginStats;
