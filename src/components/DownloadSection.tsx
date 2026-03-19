import { useEffect, useState } from "react";
import { Download, Check, Terminal, Shield, Cpu, HardDrive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/contexts/LanguageContext";

interface DownloadData {
  id: string;
  title: string;
  version: string;
  download_url: string;
  file_size: string;
}

const DownloadSection = () => {
  const [downloadData, setDownloadData] = useState<DownloadData | null>(null);
  const [features, setFeatures] = useState<string[]>(["Todos os mapas e modos", "Conteúdo exclusivo", "Suporte para mods", "Multiplayer e offline"]);
  const [requirements, setRequirements] = useState<string[]>(["Windows 10 64-bit", "Intel Core i5-6600K", "8 GB RAM", "NVIDIA GTX 1060 6GB"]);
  const { theme } = useTheme();
  const { user } = useAuth();
  const { t } = useLanguage();
  const isCombat = theme === "combat" || theme === "combat-v2";

  useEffect(() => {
    const fetchDownload = async () => {
      const { data } = await supabase
        .from("downloads")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (data) setDownloadData(data);
    };

    const fetchSettings = async () => {
      const { data } = await supabase
        .from("site_settings")
        .select("key, value")
        .in("key", ["download_features", "download_requirements"]);

      if (data) {
        data.forEach((item) => {
          if (item.key === "download_features" && item.value) {
            setFeatures(item.value.split("\n").filter(Boolean));
          }
          if (item.key === "download_requirements" && item.value) {
            setRequirements(item.value.split("\n").filter(Boolean));
          }
        });
      }
    };

    fetchDownload();
    fetchSettings();
  }, []);

  const handleDownload = async () => {
    if (!downloadData) return;

    const { data: profile } = user 
      ? await supabase.from("profiles").select("email, nick").eq("id", user.id).maybeSingle()
      : { data: null };

    await supabase.from("download_logs").insert({
      download_id: downloadData.id,
      user_id: user?.id || null,
      user_email: profile?.email || null,
      user_nick: profile?.nick || null,
    });

    window.open(downloadData.download_url, "_blank");
  };

  return (
    <section id="download" className={`py-20 relative ${isCombat ? "scanlines" : ""}`}>
      {isCombat && (
        <div className="absolute inset-0 opacity-5" style={{
          backgroundImage: `
            linear-gradient(90deg, hsl(0 85% 55% / 0.1) 1px, transparent 1px),
            linear-gradient(hsl(0 85% 55% / 0.1) 1px, transparent 1px)
          `,
          backgroundSize: "30px 30px"
        }} />
      )}
      
      <div className="container mx-auto px-4 relative">
        <div className="text-center mb-12">
          {isCombat && (
            <div className="flex items-center justify-center gap-2 mb-4 text-primary font-mono text-sm">
              <Terminal className="w-4 h-4" />
              <span>{t("download.system")}</span>
            </div>
          )}
          <h2 className={`mb-4 ${isCombat ? "text-4xl md:text-5xl font-mono font-bold tracking-wider" : "text-4xl md:text-5xl font-bold"}`}>
            {isCombat ? (
              <span className="text-primary cyber-glow">{t("download.title_combat")}</span>
            ) : (
              <>{t("download.title_prefix")}<span className="text-primary">Oberon Project</span></>
            )}
          </h2>
          <p className={`text-lg max-w-2xl mx-auto ${isCombat ? "font-mono text-muted-foreground" : "text-muted-foreground"}`}>
            {isCombat ? t("download.desc_combat") : t("download.desc_default")}
          </p>
        </div>

        <div className="max-w-4xl mx-auto">
          <Card className={`border-primary/20 shadow-intense ${isCombat ? "corner-cut bg-card/80 backdrop-blur-sm pulse-border" : ""}`}>
            <CardHeader>
              <CardTitle className={`text-2xl ${isCombat ? "font-mono flex items-center gap-2" : ""}`}>
                {isCombat && <Shield className="w-5 h-5 text-primary" />}
                {downloadData?.title || (isCombat ? "OBERON_PROJECT.exe" : "Oberon Project Client")}
              </CardTitle>
              <CardDescription className={isCombat ? "font-mono" : ""}>
                {isCombat ? `// ${t("download.version").toUpperCase()} ${downloadData?.version || "2.1.5"}` : `${t("download.version")} ${downloadData?.version || "2.1.5"}`}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h4 className={`font-semibold mb-3 ${isCombat ? "font-mono text-primary flex items-center gap-2" : ""}`}>
                    {isCombat && <Check className="w-4 h-4" />}
                    {isCombat ? t("download.features_combat") : t("download.features_default")}
                  </h4>
                  <ul className="space-y-2">
                    {features.map((item, i) => (
                      <li key={i} className={`flex items-center gap-2 text-sm ${isCombat ? "font-mono" : ""}`}>
                        <Check className={`w-4 h-4 ${isCombat ? "text-accent" : "text-primary"}`} />
                        <span>{isCombat ? item.toUpperCase() : item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className={`font-semibold mb-3 ${isCombat ? "font-mono text-primary flex items-center gap-2" : ""}`}>
                    {isCombat && <Cpu className="w-4 h-4" />}
                    {isCombat ? t("download.requirements_combat") : t("download.requirements_default")}
                  </h4>
                  <ul className={`space-y-2 text-sm ${isCombat ? "font-mono" : "text-muted-foreground"}`}>
                    {requirements.map((item, i) => (
                      <li key={i} className={isCombat ? "flex items-center gap-2" : ""}>
                        {isCombat && i === 0 && <HardDrive className="w-3 h-3 text-primary" />}
                        {isCombat && i === 1 && <Cpu className="w-3 h-3 text-primary" />}
                        {isCombat ? item.toUpperCase().replace(/ /g, "_") : `• ${item}`}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {user ? (
                <Button
                  size="lg"
                  className={`w-full shadow-glow hover:scale-105 transition-transform ${isCombat ? "corner-cut font-mono uppercase tracking-wider" : ""}`}
                  onClick={handleDownload}
                  disabled={!downloadData}
                >
                  <Download className="w-5 h-5 mr-2" />
                  {isCombat 
                    ? `${t("download.start_combat")} [${downloadData?.file_size || "4.2 GB"}]` 
                    : `${t("download.start_default")} (${downloadData?.file_size || "4.2 GB"})`}
                </Button>
              ) : (
                <div className="space-y-3">
                  <Button
                    size="lg"
                    className={`w-full ${isCombat ? "corner-cut font-mono uppercase tracking-wider" : ""}`}
                    variant="secondary"
                    disabled
                  >
                    <Download className="w-5 h-5 mr-2" />
                    {isCombat ? t("download.restricted_combat") : t("download.restricted_default")}
                  </Button>
                  <p className={`text-center text-sm text-muted-foreground ${isCombat ? "font-mono" : ""}`}>
                    {isCombat ? t("download.auth_combat") : t("download.auth_default")}
                  </p>
                  <Button
                    size="lg"
                    variant="outline"
                    className={`w-full ${isCombat ? "corner-cut font-mono uppercase tracking-wider" : ""}`}
                    onClick={() => window.location.href = "/auth"}
                  >
                    {isCombat ? t("download.login_combat") : t("download.login_default")}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
};

export default DownloadSection;
