import { useEffect, useState } from "react";
import { Download, Check, Terminal, Shield, Cpu, HardDrive, Crosshair, Zap, Server } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/hooks/useAuth";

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
  const isCombat = theme === "combat";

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

    // Log the download
    const { data: profile } = user 
      ? await supabase.from("profiles").select("email, nick").eq("id", user.id).maybeSingle()
      : { data: null };

    await supabase.from("download_logs").insert({
      download_id: downloadData.id,
      user_id: user?.id || null,
      user_email: profile?.email || null,
      user_nick: profile?.nick || null,
    });

    // Open download URL
    window.open(downloadData.download_url, "_blank");
  };

  return (
    <section id="download" className={`py-20 relative overflow-hidden ${isCombat ? "scan-line-overlay" : ""}`}>
      {/* Combat theme background */}
      {isCombat && (
        <>
          <div className="absolute inset-0 tactical-grid-enhanced" />
          <div className="absolute inset-0 warzone-gradient" />
          {/* Decorative elements */}
          <div className="absolute top-10 left-10 w-32 h-32 border border-primary/20 rotate-45 opacity-30" />
          <div className="absolute bottom-10 right-10 w-24 h-24 border border-primary/20 rotate-12 opacity-20" />
          <div className="absolute top-1/2 right-20 targeting-reticle opacity-10" />
        </>
      )}
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center mb-12">
          {isCombat ? (
            <div className="inline-flex items-center gap-3 mb-6">
              <div className="h-px w-12 bg-gradient-to-r from-transparent to-primary" />
              <div className="combat-badge">
                <Terminal className="w-3 h-3 inline mr-2" />
                SISTEMA DE DOWNLOAD
              </div>
              <div className="h-px w-12 bg-gradient-to-l from-transparent to-primary" />
            </div>
          ) : null}
          
          <h2 className={`mb-4 ${isCombat ? "text-4xl md:text-5xl font-mono font-bold tracking-wider" : "text-4xl md:text-5xl font-bold"}`}>
            {isCombat ? (
              <span className="combat-header">
                <Crosshair className="w-8 h-8 text-primary" />
                <span className="text-primary cyber-glow">BAIXAR CLIENTE</span>
                <Crosshair className="w-8 h-8 text-primary" />
              </span>
            ) : (
              <>Baixe <span className="text-primary">Warface Oberon</span></>
            )}
          </h2>
          <p className={`text-lg max-w-2xl mx-auto ${isCombat ? "font-mono text-muted-foreground" : "text-muted-foreground"}`}>
            {isCombat 
              ? "> Iniciando protocolo de download. Aguardando confirmação do servidor..." 
              : "Comece sua jornada agora mesmo. Download gratuito e instalação simples."}
          </p>
        </div>

        <div className="max-w-4xl mx-auto">
          <Card className={`border-primary/20 shadow-intense overflow-hidden ${
            isCombat ? "tactical-card military-corner-cut backdrop-blur-sm glow-border-animated" : ""
          }`}>
            {/* Combat theme top accent */}
            {isCombat && (
              <div className="h-1 bg-gradient-to-r from-transparent via-primary to-transparent" />
            )}
            
            <CardHeader className={isCombat ? "border-b border-primary/20" : ""}>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className={`text-2xl ${isCombat ? "font-mono flex items-center gap-3" : ""}`}>
                    {isCombat && <Shield className="w-6 h-6 text-primary" />}
                    {downloadData?.title || (isCombat ? "WARFACE_OBERON.exe" : "Warface Oberon Client")}
                  </CardTitle>
                  <CardDescription className={isCombat ? "font-mono mt-1" : ""}>
                    {isCombat ? `// BUILD ${downloadData?.version || "2.1.5"} | STABLE` : `Versão ${downloadData?.version || "2.1.5"}`}
                  </CardDescription>
                </div>
                {isCombat && (
                  <div className="flex items-center gap-2 text-xs font-mono text-green-500">
                    <Server className="w-4 h-4" />
                    <span>ONLINE</span>
                  </div>
                )}
              </div>
            </CardHeader>
            
            <CardContent className="space-y-6 pt-6">
              <div className="grid md:grid-cols-2 gap-8">
                <div className={isCombat ? "tactical-list-item" : ""}>
                  <h4 className={`font-semibold mb-4 ${isCombat ? "font-mono text-primary flex items-center gap-2 text-lg" : ""}`}>
                    {isCombat && <Zap className="w-5 h-5" />}
                    {isCombat ? "◆ CONTEÚDO INCLUSO" : "Recursos Inclusos"}
                  </h4>
                  <ul className="space-y-3">
                    {features.map((item, i) => (
                      <li 
                        key={i} 
                        className={`flex items-center gap-3 text-sm ${
                          isCombat ? "font-mono tactical-list-item" : ""
                        }`}
                        style={isCombat ? { animationDelay: `${0.1 + i * 0.1}s` } : undefined}
                      >
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center ${
                          isCombat ? "bg-primary/20 border border-primary/50" : ""
                        }`}>
                          <Check className={`w-3 h-3 ${isCombat ? "text-primary" : "text-primary"}`} />
                        </div>
                        <span className={isCombat ? "text-foreground/90" : ""}>
                          {isCombat ? item.toUpperCase() : item}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className={isCombat ? "tactical-list-item" : ""} style={isCombat ? { animationDelay: "0.3s" } : undefined}>
                  <h4 className={`font-semibold mb-4 ${isCombat ? "font-mono text-primary flex items-center gap-2 text-lg" : ""}`}>
                    {isCombat && <Cpu className="w-5 h-5" />}
                    {isCombat ? "◆ REQUISITOS MÍNIMOS" : "Requisitos Mínimos"}
                  </h4>
                  <ul className={`space-y-3 text-sm ${isCombat ? "font-mono" : "text-muted-foreground"}`}>
                    {requirements.map((item, i) => (
                      <li 
                        key={i} 
                        className={`flex items-center gap-3 ${
                          isCombat ? "tactical-list-item" : ""
                        }`}
                        style={isCombat ? { animationDelay: `${0.4 + i * 0.1}s` } : undefined}
                      >
                        {isCombat ? (
                          <>
                            <HardDrive className="w-4 h-4 text-primary/70" />
                            <span className="text-foreground/80">{item.toUpperCase().replace(/ /g, "_")}</span>
                          </>
                        ) : (
                          <span>• {item}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Tactical divider */}
              {isCombat && <div className="tactical-divider my-6" />}

              {user ? (
                <Button
                  size="lg"
                  className={`w-full shadow-glow hover:scale-[1.02] transition-all duration-300 ${
                    isCombat 
                      ? "military-corner-cut font-mono uppercase tracking-wider h-14 text-lg relative overflow-hidden group" 
                      : ""
                  }`}
                  onClick={handleDownload}
                  disabled={!downloadData}
                >
                  {isCombat && (
                    <span 
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background: "linear-gradient(90deg, transparent 0%, transparent 30%, rgba(255,255,255,0.3) 50%, transparent 70%, transparent 100%)",
                        animation: "buttonLightStripe 3s ease-in-out infinite"
                      }}
                    />
                  )}
                  <Download className="w-5 h-5 mr-2 relative z-10" />
                  <span className="relative z-10">
                    {isCombat 
                      ? `>> EXECUTAR DOWNLOAD [${downloadData?.file_size || "4.2 GB"}]` 
                      : `Baixar Warface Oberon (${downloadData?.file_size || "4.2 GB"})`}
                  </span>
                </Button>
              ) : (
                <div className="space-y-4">
                  <Button
                    size="lg"
                    className={`w-full h-14 ${isCombat ? "military-corner-cut font-mono uppercase tracking-wider" : ""}`}
                    variant="secondary"
                    disabled
                  >
                    <Download className="w-5 h-5 mr-2" />
                    {isCombat 
                      ? `>> ACESSO RESTRITO` 
                      : `Download Disponível para Membros`}
                  </Button>
                  <p className={`text-center text-sm text-muted-foreground ${isCombat ? "font-mono" : ""}`}>
                    {isCombat 
                      ? "> ERRO: Autenticação necessária. Faça login para acessar o sistema..." 
                      : "Faça login ou crie uma conta para baixar o jogo."}
                  </p>
                  <Button
                    size="lg"
                    variant="outline"
                    className={`w-full h-12 ${isCombat ? "military-corner-cut font-mono uppercase tracking-wider border-primary/50 hover:bg-primary/10" : ""}`}
                    onClick={() => window.location.href = "/auth"}
                  >
                    {isCombat ? ">> ACESSAR TERMINAL DE LOGIN" : "Fazer Login / Criar Conta"}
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