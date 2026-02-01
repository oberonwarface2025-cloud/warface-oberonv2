import { useState } from "react";
import { useTheme, SiteTheme } from "@/contexts/ThemeContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Palette, Monitor, Crosshair, Save, Zap, Shield, Gamepad2 } from "lucide-react";
import { toast } from "sonner";

const AdminTheme = () => {
  const { theme, setTheme } = useTheme();
  const [selectedTheme, setSelectedTheme] = useState<SiteTheme>(theme);
  const [saving, setSaving] = useState(false);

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
  ];

  const handleSave = async () => {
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
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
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
