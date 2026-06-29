import { useState, useEffect } from "react";
import { useTheme, SiteTheme } from "@/contexts/ThemeContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Palette, Monitor, Crosshair, Save, Zap, Shield, Gamepad2, Layout, PanelLeft, PanelRight, Menu, Rows3, PanelTop, Flame } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

const OWNER_EMAIL = "weltomtavares01@gmail.com";

type NavLayout = "hamburger" | "dock-left" | "dock-right" | "bottom-bar" | "top-bar";

const themeColors = [
  { id: "blue", name: "Azul", hue: "210", preview: "bg-blue-500" },
  { id: "cyan", name: "Ciano", hue: "180", preview: "bg-cyan-500" },
  { id: "green", name: "Verde", hue: "142", preview: "bg-green-500" },
  { id: "purple", name: "Roxo", hue: "270", preview: "bg-purple-500" },
  { id: "orange", name: "Laranja", hue: "25", preview: "bg-orange-500" },
  { id: "pink", name: "Rosa", hue: "330", preview: "bg-pink-500" },
  { id: "red", name: "Vermelho", hue: "0", preview: "bg-red-500" },
  { id: "emerald", name: "Esmeralda", hue: "160", preview: "bg-emerald-500" },
];

const navLayouts = [
  { id: "hamburger" as NavLayout, name: "Menu Hamburger", icon: Menu, description: "Menu lateral deslizante" },
  { id: "dock-left" as NavLayout, name: "Dock Esquerda", icon: PanelLeft, description: "Barra fixa na esquerda" },
  { id: "dock-right" as NavLayout, name: "Dock Direita", icon: PanelRight, description: "Barra fixa na direita" },
  { id: "top-bar" as NavLayout, name: "Barra Superior", icon: PanelTop, description: "Navegação fixa no topo" },
  { id: "bottom-bar" as NavLayout, name: "Barra Inferior", icon: Rows3, description: "Navegação na parte inferior" },
];

const AdminTheme = () => {
  const { theme, setTheme } = useTheme();
  const { user } = useAuth();
  const isOwner = user?.email === OWNER_EMAIL;
  const [selectedTheme, setSelectedTheme] = useState<SiteTheme>(theme);
  const [saving, setSaving] = useState(false);
  
  // E-sports customization
  const [esportsLayout, setEsportsLayout] = useState<NavLayout>("hamburger");
  const [esportsColor, setEsportsColor] = useState("blue");
  const [loadingEsportsSettings, setLoadingEsportsSettings] = useState(true);

  // Load E-sports settings from database
  useEffect(() => {
    const loadEsportsSettings = async () => {
      try {
        const { data: layoutData } = await supabase
          .from("site_settings")
          .select("value")
          .eq("key", "esports_layout")
          .maybeSingle();
        
        const { data: colorData } = await supabase
          .from("site_settings")
          .select("value")
          .eq("key", "esports_color")
          .maybeSingle();

        if (layoutData?.value) {
          setEsportsLayout(layoutData.value as NavLayout);
        }
        if (colorData?.value) {
          setEsportsColor(colorData.value);
        }
      } catch (error) {
        console.error("Error loading esports settings:", error);
      } finally {
        setLoadingEsportsSettings(false);
      }
    };

    loadEsportsSettings();
  }, []);

  const themes = [
    {
      id: "oberon" as SiteTheme,
      name: "Clássico",
      description: "Tema clássico com tons vermelhos e pretos, visual elegante e sofisticado.",
      icon: Monitor,
      preview: "bg-gradient-to-br from-red-900 to-black",
    },
    {
      id: "combat" as SiteTheme,
      name: "Tático",
      description: "Tema tático vermelho/preto com visual FPS, efeitos de HUD e animações militares.",
      icon: Crosshair,
      preview: "bg-gradient-to-br from-red-800 to-black",
    },
    {
      id: "futurista" as SiteTheme,
      name: "Futurista",
      description: "Tema cyberpunk com neon vermelho/laranja, animações holográficas e visual de ficção científica.",
      icon: Zap,
      preview: "bg-gradient-to-br from-red-600 via-orange-500 to-black",
    },
    {
      id: "warfare" as SiteTheme,
      name: "Warfare",
      description: "Layout completamente diferente! Estilo militar vermelho/preto, estrutura bento grid e visual de elite.",
      icon: Shield,
      preview: "bg-gradient-to-br from-red-700 via-red-900 to-black",
    },
    {
      id: "esports" as SiteTheme,
      name: "E-sports",
      description: "Visual Gaming/E-sports com azul vibrante, menu hamburger e cards flutuantes de estatísticas.",
      icon: Gamepad2,
      preview: "bg-gradient-to-br from-blue-600 via-cyan-500 to-slate-900",
    },
    {
      id: "combat-v2" as SiteTheme,
      name: "Tático V2",
      description: "Tema tático premium repaginado com fontes Teko/Space Grotesk, header glassmorphism, logo destacada e efeitos refinados.",
      icon: Crosshair,
      preview: "bg-gradient-to-br from-red-600 via-red-900 to-black",
    },
    {
      id: "warface" as SiteTheme,
      name: "WARFACE",
      description: "Tema completamente novo: marca WARFACE, layout militar agressivo preto/vermelho/cinza, tipografia stencil pesada e header de elite.",
      icon: Flame,
      preview: "bg-gradient-to-br from-red-700 via-zinc-800 to-black",
    },
    {
      id: "origin" as SiteTheme,
      name: "ORIGIN",
      description: "Projeto exclusivo: marca ORIGIN, paleta laranja inferno + grafite, tipografia stencil futurista e layout totalmente reformulado.",
      icon: Flame,
      preview: "bg-gradient-to-br from-orange-500 via-zinc-800 to-black",
      ownerOnly: true,
    },
  ].filter((t: any) => !t.ownerOnly || isOwner);

  const handleSave = async () => {
    if (selectedTheme === "origin" && !isOwner) {
      toast.error("Apenas o proprietário pode ativar o tema ORIGIN.");
      return;
    }
    if (theme === "origin" && selectedTheme !== "origin" && !isOwner) {
      toast.error("Apenas o proprietário pode desativar o tema ORIGIN.");
      return;
    }
    setSaving(true);
    try {
      await setTheme(selectedTheme);
      toast.success("Tema atualizado com sucesso!", {
        description: "O novo tema foi aplicado globalmente para todos os usuários.",
      });
    } catch (error) {
      toast.error("Erro ao salvar tema", {
        description: "Tente novamente mais tarde.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEsportsLayout = async (layout: NavLayout) => {
    setEsportsLayout(layout);
    try {
      const { error } = await supabase
        .from("site_settings")
        .upsert({ 
          key: "esports_layout", 
          value: layout,
          updated_at: new Date().toISOString()
        }, { onConflict: "key" });

      if (error) throw error;
      toast.success("Layout do E-sports atualizado!");
    } catch (error) {
      console.error("Error saving esports layout:", error);
      toast.error("Erro ao salvar layout");
    }
  };

  const handleSaveEsportsColor = async (colorId: string) => {
    setEsportsColor(colorId);
    try {
      const { error } = await supabase
        .from("site_settings")
        .upsert({ 
          key: "esports_color", 
          value: colorId,
          updated_at: new Date().toISOString()
        }, { onConflict: "key" });

      if (error) throw error;
      toast.success("Cor do E-sports atualizada!");
    } catch (error) {
      console.error("Error saving esports color:", error);
      toast.error("Erro ao salvar cor");
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5 text-primary" />
            <CardTitle>Tema Global do Site</CardTitle>
          </div>
          <CardDescription>
            Altere o tema visual do site. Esta mudança será aplicada globalmente para todos os visitantes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RadioGroup
            value={selectedTheme}
            onValueChange={(value) => setSelectedTheme(value as SiteTheme)}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {themes.map((t) => {
              const Icon = t.icon;
              return (
                <Label
                  key={t.id}
                  htmlFor={t.id}
                  className={`cursor-pointer rounded-lg border-2 p-4 transition-all ${
                    selectedTheme === t.id
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/50"
                  }`}
                >
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-2">
                      <RadioGroupItem value={t.id} id={t.id} />
                      <Icon className="w-5 h-5 text-primary" />
                      <span className="font-semibold">{t.name}</span>
                      {theme === t.id && (
                        <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded ml-auto">
                          Atual
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{t.description}</p>
                    <div className={`h-16 rounded-md ${t.preview} flex items-center justify-center`}>
                      <span className="text-white/70 text-xs font-medium">Preview</span>
                    </div>
                  </div>
                </Label>
              );
            })}
          </RadioGroup>

          <div className="mt-6 flex justify-end">
            <Button
              onClick={handleSave}
              disabled={saving || selectedTheme === theme}
              className="gap-2"
            >
              <Save className="w-4 h-4" />
              {saving ? "Salvando..." : "Aplicar Tema"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* E-sports Customization */}
      <Card className={theme !== "esports" ? "opacity-60" : ""}>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-primary" />
            <CardTitle>Personalização do Tema E-sports</CardTitle>
          </div>
          <CardDescription>
            {theme === "esports" 
              ? "Configure o layout de navegação e a cor principal do tema E-sports."
              : "Ative o tema E-sports acima para personalizar estas opções."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Layout Selection */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Layout className="w-4 h-4 text-muted-foreground" />
              <Label className="text-base font-medium">Layout de Navegação</Label>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {navLayouts.map((layout) => {
                const Icon = layout.icon;
                return (
                  <button
                    key={layout.id}
                    onClick={() => handleSaveEsportsLayout(layout.id)}
                    disabled={theme !== "esports" || loadingEsportsSettings}
                    className={`p-4 rounded-lg border-2 transition-all flex flex-col items-center gap-2 ${
                      esportsLayout === layout.id
                        ? "border-primary bg-primary/10"
                        : "border-border hover:border-primary/50"
                    } ${theme !== "esports" ? "cursor-not-allowed" : "cursor-pointer"}`}
                  >
                    <Icon className={`w-6 h-6 ${esportsLayout === layout.id ? "text-primary" : "text-muted-foreground"}`} />
                    <span className="text-sm font-medium">{layout.name}</span>
                    <span className="text-xs text-muted-foreground text-center">{layout.description}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color Selection */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-muted-foreground" />
              <Label className="text-base font-medium">Cor Principal</Label>
            </div>
            <div className="grid grid-cols-4 md:grid-cols-8 gap-3">
              {themeColors.map((color) => (
                <button
                  key={color.id}
                  onClick={() => handleSaveEsportsColor(color.id)}
                  disabled={theme !== "esports" || loadingEsportsSettings}
                  className={`group relative p-1 rounded-lg transition-all ${
                    esportsColor === color.id
                      ? "ring-2 ring-primary ring-offset-2 ring-offset-background"
                      : ""
                  } ${theme !== "esports" ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
                  title={color.name}
                >
                  <div className={`w-full aspect-square rounded-md ${color.preview} flex items-center justify-center`}>
                    {esportsColor === color.id && (
                      <div className="w-2 h-2 rounded-full bg-white" />
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground mt-1 block text-center">{color.name}</span>
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Informações</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>• O tema selecionado será aplicado instantaneamente para todos os usuários do site.</p>
          <p>• Mudanças de tema são propagadas em tempo real.</p>
          <p>• Apenas administradores podem alterar o tema global.</p>
          <p>• <strong>Clássico:</strong> Visual limpo e elegante, ideal para foco no conteúdo.</p>
          <p>• <strong>Tático:</strong> Visual militar com efeitos HUD e animações de combate.</p>
          <p>• <strong>Futurista:</strong> Visual cyberpunk com neons, hologramas e animações modernas.</p>
          <p>• <strong>Warfare:</strong> Layout totalmente repaginado! Estrutura bento grid, cores vermelhas, visual de elite militar.</p>
          <p>• <strong>E-sports:</strong> Visual gaming azul vibrante com menu hamburger e estatísticas em cards flutuantes.</p>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminTheme;
