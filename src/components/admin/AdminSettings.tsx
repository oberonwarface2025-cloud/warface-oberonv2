import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Save, Image, Video, BarChart3 } from "lucide-react";

interface SiteSettings {
  hero_wallpaper: string;
  trailer_url: string;
  stat_players: string;
  stat_battles: string;
  stat_years: string;
}

const AdminSettings = () => {
  const [settings, setSettings] = useState<SiteSettings>({
    hero_wallpaper: "",
    trailer_url: "",
    stat_players: "50K+",
    stat_battles: "1M+",
    stat_years: "10+",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from("site_settings")
        .select("*");

      if (error) throw error;

      const settingsMap: SiteSettings = {
        hero_wallpaper: "",
        trailer_url: "",
        stat_players: "50K+",
        stat_battles: "1M+",
        stat_years: "10+",
      };

      data?.forEach((item) => {
        if (item.key in settingsMap) {
          settingsMap[item.key as keyof SiteSettings] = item.value;
        }
      });

      setSettings(settingsMap);
    } catch (error) {
      console.error("Error fetching settings:", error);
    } finally {
      setLoading(false);
    }
  };

  const saveSetting = async (key: string, value: string) => {
    setSaving(true);
    try {
      const { data: existing } = await supabase
        .from("site_settings")
        .select("id")
        .eq("key", key)
        .single();

      if (existing) {
        const { error } = await supabase
          .from("site_settings")
          .update({ value, updated_at: new Date().toISOString() })
          .eq("key", key);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("site_settings")
          .insert({ key, value });
        if (error) throw error;
      }

      toast({
        title: "Salvo!",
        description: "Configuração atualizada com sucesso.",
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível salvar a configuração.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const saveAllSettings = async () => {
    setSaving(true);
    try {
      for (const [key, value] of Object.entries(settings)) {
        const { data: existing } = await supabase
          .from("site_settings")
          .select("id")
          .eq("key", key)
          .single();

        if (existing) {
          await supabase
            .from("site_settings")
            .update({ value, updated_at: new Date().toISOString() })
            .eq("key", key);
        } else {
          await supabase
            .from("site_settings")
            .insert({ key, value });
        }
      }

      toast({
        title: "Salvo!",
        description: "Todas as configurações foram atualizadas.",
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível salvar as configurações.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="animate-pulse text-center py-8">Carregando...</div>;
  }

  return (
    <div className="space-y-6">
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Image className="w-5 h-5" />
            Wallpaper do Site
          </CardTitle>
          <CardDescription>
            URL da imagem de fundo da seção hero
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="wallpaper">URL do Wallpaper</Label>
            <Input
              id="wallpaper"
              value={settings.hero_wallpaper}
              onChange={(e) =>
                setSettings({ ...settings, hero_wallpaper: e.target.value })
              }
              placeholder="https://exemplo.com/imagem.jpg"
            />
          </div>
          {settings.hero_wallpaper && (
            <div className="mt-4">
              <p className="text-sm text-muted-foreground mb-2">Pré-visualização:</p>
              <img
                src={settings.hero_wallpaper}
                alt="Preview"
                className="max-h-40 rounded-lg border border-border"
              />
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Video className="w-5 h-5" />
            Trailer do Jogo
          </CardTitle>
          <CardDescription>
            Link do vídeo do trailer (YouTube embed)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="trailer">URL do Trailer (YouTube)</Label>
            <Input
              id="trailer"
              value={settings.trailer_url}
              onChange={(e) =>
                setSettings({ ...settings, trailer_url: e.target.value })
              }
              placeholder="https://www.youtube.com/embed/VIDEO_ID"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            Estatísticas da Tela Inicial
          </CardTitle>
          <CardDescription>
            Números exibidos na seção hero
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="players">Jogadores Ativos</Label>
              <Input
                id="players"
                value={settings.stat_players}
                onChange={(e) =>
                  setSettings({ ...settings, stat_players: e.target.value })
                }
                placeholder="50K+"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="battles">Batalhas Diárias</Label>
              <Input
                id="battles"
                value={settings.stat_battles}
                onChange={(e) =>
                  setSettings({ ...settings, stat_battles: e.target.value })
                }
                placeholder="1M+"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="years">Anos de História</Label>
              <Input
                id="years"
                value={settings.stat_years}
                onChange={(e) =>
                  setSettings({ ...settings, stat_years: e.target.value })
                }
                placeholder="10+"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={saveAllSettings} disabled={saving} className="gap-2">
          <Save className="w-4 h-4" />
          {saving ? "Salvando..." : "Salvar Todas as Configurações"}
        </Button>
      </div>
    </div>
  );
};

export default AdminSettings;