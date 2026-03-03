import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Users, Swords, Trophy, Star, Save, BarChart3, FileText, Sparkles, Zap, Box, Type, Layout, Layers } from "lucide-react";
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

type AnimationType = "none" | "particles" | "neon" | "parallax" | "typing";
type LoginLayout = "original" | "glassmorphism";

const LAYOUT_OPTIONS: { value: LoginLayout; label: string; description: string; icon: React.ElementType }[] = [
  { value: "original", label: "Original", description: "Layout padrão com branding lateral e card de login", icon: Layout },
  { value: "glassmorphism", label: "Glassmorphism", description: "Design moderno com card de vidro fosco e formas coloridas animadas", icon: Layers },
];

const ANIMATION_OPTIONS: { value: AnimationType; label: string; description: string; icon: React.ElementType }[] = [
  { value: "none", label: "Sem Animação", description: "Fundo limpo sem efeitos", icon: Box },
  { value: "particles", label: "Partículas Flutuantes", description: "Partículas brilhantes conectadas com efeito glassmorphism", icon: Sparkles },
  { value: "neon", label: "Gradientes Neon", description: "Gradientes animados com anéis neon pulsantes", icon: Zap },
  { value: "parallax", label: "3D Parallax", description: "Formas geométricas 3D com efeito parallax no mouse", icon: Box },
  { value: "typing", label: "Matrix / Cyber", description: "Efeito matrix com linhas de scan e cantos pulsantes", icon: Type },
];

const AdminLoginStats = () => {
  const [stats, setStats] = useState<LoginStat[]>([
    { key: "login_stat_1", label: "Comunidade Ativa", value: "10K+", icon: Users, defaultLabel: "Comunidade Ativa", defaultValue: "10K+" },
    { key: "login_stat_2", label: "Arsenal Completo", value: "500+", icon: Swords, defaultLabel: "Arsenal Completo", defaultValue: "500+" },
    { key: "login_stat_3", label: "Torneios", value: "24/7", icon: Trophy, defaultLabel: "Torneios", defaultValue: "24/7" },
    { key: "login_stat_4", label: "Eventos", value: "∞", icon: Star, defaultLabel: "Eventos", defaultValue: "∞" },
  ]);
  
  const [tagline1, setTagline1] = useState("Entre na batalha.");
  const [tagline2, setTagline2] = useState("Domine o campo de guerra.");
  const [description, setDescription] = useState("Milhares de jogadores já estão online. Sua jornada épica começa aqui.");
  const [onlineCount, setOnlineCount] = useState("+2.500 jogadores online");
  const [onlineSubtext, setOnlineSubtext] = useState("Junte-se agora!");
  const [animationType, setAnimationType] = useState<AnimationType>("particles");
  const [loginLayout, setLoginLayout] = useState<LoginLayout>("original");
  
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
            "login_online_count", "login_online_subtext", "login_animation_type", "login_layout"
          ]);

        if (data && data.length > 0) {
          setStats(prev => prev.map(stat => {
            const dbStat = data.find(d => d.key === stat.key);
            if (dbStat?.value) {
              const [label, value] = dbStat.value.split("|");
              return { ...stat, label: label || stat.defaultLabel, value: value || stat.defaultValue };
            }
            return stat;
          }));
          
          data.forEach(item => {
            if (item.key === "login_tagline_1" && item.value) setTagline1(item.value);
            if (item.key === "login_tagline_2" && item.value) setTagline2(item.value);
            if (item.key === "login_description" && item.value) setDescription(item.value);
            if (item.key === "login_online_count" && item.value) setOnlineCount(item.value);
            if (item.key === "login_online_subtext" && item.value) setOnlineSubtext(item.value);
            if (item.key === "login_animation_type" && item.value) setAnimationType(item.value as AnimationType);
            if (item.key === "login_layout" && item.value) setLoginLayout(item.value as LoginLayout);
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
    setStats(prev => prev.map(stat => stat.key === key ? { ...stat, label } : stat));
  };

  const handleValueChange = (key: string, value: string) => {
    setStats(prev => prev.map(stat => stat.key === key ? { ...stat, value } : stat));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      for (const stat of stats) {
        const combinedValue = `${stat.label}|${stat.value}`;
        await supabase.from("site_settings").upsert({ key: stat.key, value: combinedValue, updated_at: new Date().toISOString() }, { onConflict: "key" });
      }
      
      const textSettings = [
        { key: "login_tagline_1", value: tagline1 },
        { key: "login_tagline_2", value: tagline2 },
        { key: "login_description", value: description },
        { key: "login_online_count", value: onlineCount },
        { key: "login_online_subtext", value: onlineSubtext },
        { key: "login_animation_type", value: animationType },
        { key: "login_layout", value: loginLayout },
      ];
      
      for (const setting of textSettings) {
        await supabase.from("site_settings").upsert({ key: setting.key, value: setting.value, updated_at: new Date().toISOString() }, { onConflict: "key" });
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
    return <Card><CardContent className="py-8 text-center text-muted-foreground">Carregando...</CardContent></Card>;
  }

  return (
    <div className="space-y-6">
      {/* Layout Selector Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Layout className="w-5 h-5 text-primary" />
            <CardTitle>Layout da Página de Login</CardTitle>
          </div>
          <CardDescription>
            Escolha o modelo visual da página de login/cadastro.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {LAYOUT_OPTIONS.map((option) => {
              const Icon = option.icon;
              const isSelected = loginLayout === option.value;
              return (
                <button
                  key={option.value}
                  onClick={() => setLoginLayout(option.value)}
                  className={`p-5 rounded-xl border-2 text-left transition-all duration-200 ${
                    isSelected
                      ? "border-primary bg-primary/10 shadow-lg shadow-primary/20"
                      : "border-border hover:border-primary/40 bg-card/50 hover:bg-card"
                  }`}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      isSelected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                    }`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className={`font-semibold ${isSelected ? "text-primary" : "text-foreground"}`}>
                      {option.label}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">{option.description}</p>
                  {isSelected && (
                    <div className="mt-2 flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                      <span className="text-xs text-primary font-medium">Ativo</span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
          {loginLayout === "glassmorphism" && (
            <p className="mt-3 text-xs text-muted-foreground bg-muted/50 p-3 rounded-lg">
              💡 No layout Glassmorphism, as animações e textos do layout Original não são exibidos. O card usa seu próprio estilo visual.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Animation Selector Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            <CardTitle>Animação da Página de Login</CardTitle>
          </div>
          <CardDescription>
            Escolha o estilo de animação de fundo para a página de login/cadastro.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {ANIMATION_OPTIONS.map((option) => {
              const Icon = option.icon;
              const isSelected = animationType === option.value;
              return (
                <button
                  key={option.value}
                  onClick={() => setAnimationType(option.value)}
                  className={`p-4 rounded-xl border-2 text-left transition-all duration-200 ${
                    isSelected
                      ? "border-primary bg-primary/10 shadow-lg shadow-primary/20"
                      : "border-border hover:border-primary/40 bg-card/50 hover:bg-card"
                  }`}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      isSelected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                    }`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className={`font-semibold text-sm ${isSelected ? "text-primary" : "text-foreground"}`}>
                      {option.label}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">{option.description}</p>
                  {isSelected && (
                    <div className="mt-2 flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                      <span className="text-xs text-primary font-medium">Ativo</span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Text Descriptions Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            <CardTitle>Textos da Página de Login</CardTitle>
          </div>
          <CardDescription>Configure os textos e descrições que aparecem na página de login/cadastro.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>Título Principal (Linha 1)</Label>
              <Input value={tagline1} onChange={(e) => setTagline1(e.target.value)} placeholder="Ex: Entre na batalha." />
              <p className="text-xs text-muted-foreground">Primeira linha do título em destaque</p>
            </div>
            <div className="space-y-2">
              <Label>Título Principal (Linha 2)</Label>
              <Input value={tagline2} onChange={(e) => setTagline2(e.target.value)} placeholder="Ex: Domine o campo de guerra." />
              <p className="text-xs text-muted-foreground">Segunda linha do título (aparece em cor primária)</p>
            </div>
          </div>
          
          <div className="space-y-2">
            <Label>Descrição</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ex: Milhares de jogadores já estão online..." rows={2} />
            <p className="text-xs text-muted-foreground">Texto descritivo abaixo do título</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>Contador de Jogadores Online</Label>
              <Input value={onlineCount} onChange={(e) => setOnlineCount(e.target.value)} placeholder="Ex: +2.500 jogadores online" />
            </div>
            <div className="space-y-2">
              <Label>Subtexto do Contador</Label>
              <Input value={onlineSubtext} onChange={(e) => setOnlineSubtext(e.target.value)} placeholder="Ex: Junte-se agora!" />
            </div>
          </div>
          
          <div className="p-6 rounded-xl bg-background/50 border border-border">
            <div className="text-xs text-muted-foreground mb-4 uppercase tracking-wider">Preview:</div>
            <div className="space-y-4">
              <h2 className="text-2xl font-bold text-foreground leading-tight">
                {tagline1}<br /><span className="text-primary">{tagline2}</span>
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
          <CardDescription>Configure as estatísticas que aparecem na página de login/cadastro.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.key} className="p-4 rounded-xl border border-border bg-card/50 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                      <Icon className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-medium text-muted-foreground">Estatística {stat.key.replace("login_stat_", "")}</div>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <Label className="text-xs text-muted-foreground">Rótulo</Label>
                      <Input value={stat.label} onChange={(e) => handleLabelChange(stat.key, e.target.value)} placeholder="Ex: Comunidade Ativa" className="mt-1" />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Valor</Label>
                      <Input value={stat.value} onChange={(e) => handleValueChange(stat.key, e.target.value)} placeholder="Ex: 10K+" className="mt-1" />
                    </div>
                  </div>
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
            <Button onClick={handleSave} disabled={saving} className="gap-2">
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
