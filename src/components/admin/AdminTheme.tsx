import { useState } from "react";
import { useTheme, SiteTheme } from "@/contexts/ThemeContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Palette, Monitor, Crosshair, Save } from "lucide-react";
import { toast } from "sonner";

const AdminTheme = () => {
  const { theme, setTheme } = useTheme();
  const [selectedTheme, setSelectedTheme] = useState<SiteTheme>(theme);
  const [saving, setSaving] = useState(false);

  const themes = [
    {
      id: "oberon" as SiteTheme,
      name: "Oberon Classic",
      description: "Tema clássico com tons vermelhos e pretos, visual elegante e sofisticado.",
      icon: Monitor,
      preview: "bg-gradient-to-br from-red-900 to-black",
    },
    {
      id: "combat" as SiteTheme,
      name: "Combat Mode",
      description: "Tema tático com visual FPS, efeitos neon, scanlines e animações cyber.",
      icon: Crosshair,
      preview: "bg-gradient-to-br from-cyan-900 to-black",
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
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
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
                  <div className="flex items-start gap-4">
                    <RadioGroupItem value={t.id} id={t.id} className="mt-1" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Icon className="w-5 h-5 text-primary" />
                        <span className="font-semibold">{t.name}</span>
                        {theme === t.id && (
                          <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded">
                            Atual
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mb-3">{t.description}</p>
                      <div className={`h-20 rounded-md ${t.preview} flex items-center justify-center`}>
                        <span className="text-white/50 text-sm">Preview</span>
                      </div>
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
          <p>• Mudanças de tema são propagadas em tempo real via WebSocket.</p>
          <p>• Apenas administradores podem alterar o tema global.</p>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminTheme;
