import { Download, Play, Target, Crosshair, Map, Server, Zap, Skull, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import heroImage from "@/assets/warface-hero.jpg";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/contexts/ThemeContext";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";

const HeroSection = () => {
  const [wallpaper, setWallpaper] = useState<string>(heroImage);
  const [loading, setLoading] = useState(true);
  const [trailerUrl, setTrailerUrl] = useState<string>("");
  const [showTrailer, setShowTrailer] = useState(false);
  const [stats, setStats] = useState({
    players: "1.450+",
    weapons: "4.500+",
    maps: "50+",
    uptime: "24/7"
  });
  const { theme } = useTheme();
  const isFuturista = theme === "futurista";
  const isCombat = theme === "combat";

  useEffect(() => {
    const fetchSettings = async () => {
      const { data } = await supabase
        .from("site_settings")
        .select("key, value");
      
      if (data) {
        data.forEach(item => {
          if (item.key === "hero_wallpaper" && item.value) {
            setWallpaper(item.value);
          }
          if (item.key === "trailer_url" && item.value) {
            setTrailerUrl(item.value);
          }
          if (item.key === "stat_players") setStats(s => ({ ...s, players: item.value }));
          if (item.key === "stat_battles") setStats(s => ({ ...s, weapons: item.value }));
          if (item.key === "stat_years") setStats(s => ({ ...s, maps: item.value }));
        });
      }
      setLoading(false);
    };
    fetchSettings();
  }, []);

  const scrollToDownload = () => {
    const element = document.getElementById("download");
    element?.scrollIntoView({ behavior: "smooth" });
  };

  const getEmbedUrl = (url: string) => {
    if (!url) return "";
    const youtubeMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/);
    if (youtubeMatch) {
      return `https://www.youtube.com/embed/${youtubeMatch[1]}?autoplay=1`;
    }
    return url;
  };

  const statItems = [
    { value: stats.players, label: "JOGADORES ATIVOS", icon: Target },
    { value: stats.weapons, label: "ARMAS ÚNICAS", icon: Crosshair },
    { value: stats.maps, label: "MAPAS ÉPICOS", icon: Map },
    { value: stats.uptime, label: "SERVIDORES ONLINE", icon: Server },
  ];

  return (
    <section
      id="home"
      className={`relative min-h-screen flex items-center overflow-hidden pt-20 ${
        isFuturista ? "hex-pattern" : ""
      } ${isCombat ? "scan-line-overlay" : ""}`}
    >
      {/* Background */}
      <div
        className={`absolute inset-0 bg-cover bg-center bg-no-repeat transition-opacity duration-300 ${loading ? 'opacity-0' : 'opacity-100'}`}
        style={{ backgroundImage: `url(${wallpaper})` }}
      >
        <div className={`absolute inset-0 ${
          isFuturista 
            ? "bg-gradient-to-r from-background via-background/90 to-transparent" 
            : isCombat
              ? "bg-gradient-to-r from-background via-background/85 to-background/30"
              : "bg-gradient-to-r from-background via-background/80 to-background/40"
        }`} />
        <div className={`absolute inset-0 ${
          isFuturista
            ? "bg-gradient-to-t from-background via-transparent to-background/80"
            : isCombat
              ? "bg-gradient-to-t from-background via-transparent to-background/60"
              : "bg-gradient-to-t from-background via-transparent to-background/50"
        }`} />
      </div>

      {/* Combat theme tactical grid */}
      {isCombat && (
        <>
          <div className="absolute inset-0 tactical-grid-enhanced pointer-events-none" />
          <div className="absolute inset-0 data-flow-bg pointer-events-none opacity-30" />
          {/* Floating particles */}
          <div className="absolute top-1/4 left-1/4 floating-particle" style={{ animationDelay: "0s" }} />
          <div className="absolute top-1/3 right-1/3 floating-particle" style={{ animationDelay: "0.5s" }} />
          <div className="absolute bottom-1/4 left-1/3 floating-particle" style={{ animationDelay: "1s" }} />
          <div className="absolute top-2/3 right-1/4 floating-particle" style={{ animationDelay: "1.5s" }} />
          {/* Corner targeting reticles */}
          <div className="absolute top-20 left-10 targeting-reticle opacity-30" />
          <div className="absolute bottom-20 right-10 targeting-reticle opacity-20" style={{ animationDirection: "reverse" }} />
        </>
      )}

      {/* Futurista decorative elements */}
      {isFuturista && (
        <>
          <div className="absolute top-1/4 left-10 w-64 h-64 bg-primary/20 rounded-full blur-3xl animate-pulse-slow" />
          <div className="absolute bottom-1/4 right-10 w-96 h-96 bg-secondary/15 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: "1s" }} />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] border border-primary/10 rounded-full animate-rotate-slow opacity-50" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] border border-primary/20 rounded-full animate-rotate-reverse opacity-30" />
        </>
      )}

      {/* Content */}
      <div className="relative z-10 container mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left Content */}
          <div className="animate-fade-in">
            {/* Tactical status indicator */}
            {isCombat && (
              <div className="flex items-center gap-3 mb-6">
                <div className="tactical-status">
                  <span className="text-primary font-bold">OPERAÇÃO ATIVA</span>
                </div>
                <div className="h-4 w-px bg-primary/30" />
                <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
                  <Flame className="w-3 h-3 text-orange-500 animate-pulse" />
                  <span>ZONA DE COMBATE</span>
                </div>
              </div>
            )}
            
            {isFuturista && (
              <div className="flex items-center gap-2 mb-4">
                <Target className="w-5 h-5 text-primary animate-pulse" />
                <span className="text-sm text-primary font-medium tracking-widest uppercase">Combate Intenso</span>
              </div>
            )}
            
            <h1 className={`text-5xl md:text-7xl lg:text-8xl font-black leading-none mb-6 ${
              isFuturista ? "tracking-tighter" : ""
            }`}>
              <span 
                className={`inline-block ${
                  isFuturista 
                    ? "text-white animate-text-flicker" 
                    : isCombat 
                      ? "text-white enhanced-glitch"
                      : "text-white italic"
                }`}
                style={{ 
                  animation: !isFuturista && !isCombat
                    ? "warfaceSlide 0.7s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards, warfaceGlow 4s ease-in-out 0.7s infinite" 
                    : isCombat
                      ? "warfaceSlide 0.7s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards"
                      : undefined
                }}
              >
                WARFACE
              </span>
              <br />
              <span 
                className={`text-primary inline-block ${
                  isFuturista 
                    ? "tactical-text" 
                    : isCombat
                      ? "tactical-text-underline"
                      : "oberon-shine"
                }`}
                style={{ 
                  animation: !isFuturista && !isCombat
                    ? "oberonReveal 1s cubic-bezier(0.4, 0, 0.2, 1) 0.4s forwards" 
                    : isCombat
                      ? "oberonReveal 1s cubic-bezier(0.4, 0, 0.2, 1) 0.3s forwards, textGlowPulse 3s ease-in-out 1.3s infinite"
                      : undefined,
                  opacity: !isFuturista ? 0 : 1
                }}
              >
                OBERON
              </span>
            </h1>
            
            <p className={`text-lg md:text-xl mb-8 max-w-lg animate-[fadeInUp_0.8s_ease-out_0.4s_both] ${
              isFuturista 
                ? "text-foreground/80" 
                : isCombat
                  ? "text-foreground/90 font-mono"
                  : "text-muted-foreground"
            }`}>
              {isFuturista 
                ? "Mergulhe em combates futurísticos com armamento de última geração. A evolução do FPS começa aqui."
                : isCombat
                  ? "> Protocolo de combate iniciado. Armas táticas, mapas estratégicos e operações em tempo real. Você está pronto, soldado?"
                  : "Entre na batalha mais intensa do mundo FPS. Combate tático, armas personalizáveis e mapas épicos te esperam."
              }
            </p>

            <div className="flex flex-col sm:flex-row gap-4 animate-[fadeInUp_0.8s_ease-out_0.6s_both]">
              <Button
                size="lg"
                className={`font-bold text-lg px-8 py-6 gap-2 group relative overflow-hidden transition-all duration-300 hover:scale-105 active:scale-95 ${
                  isFuturista 
                    ? "bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_0_20px_hsl(var(--primary)/0.5)] hover:shadow-[0_0_35px_hsl(var(--primary)/0.7)] animate-btn-glow" 
                    : isCombat
                      ? "bg-primary hover:bg-primary/90 text-primary-foreground military-corner-cut shadow-[0_0_25px_hsl(var(--primary)/0.5)] hover:shadow-[0_0_40px_hsl(var(--primary)/0.7)] font-mono uppercase tracking-wider"
                      : "bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_0_20px_hsl(var(--primary)/0.6)] hover:shadow-[0_0_35px_hsl(var(--primary)/0.8)]"
                }`}
                style={{
                  animation: !isFuturista ? "buttonPulse 2.5s ease-in-out infinite" : undefined
                }}
                onClick={scrollToDownload}
              >
                {/* Light stripe animation */}
                <span 
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: "linear-gradient(90deg, transparent 0%, transparent 30%, rgba(255,255,255,0.4) 50%, transparent 70%, transparent 100%)",
                    animation: "buttonLightStripe 3s ease-in-out infinite",
                    animationDelay: "1s"
                  }}
                />
                <Download className="w-5 h-5 relative z-10 transition-all duration-300 group-hover:scale-110 group-hover:-translate-y-0.5" />
                <span className="relative z-10">{isCombat ? ">> INICIAR MISSÃO" : "ALISTAR-SE AGORA"}</span>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className={`font-bold text-lg px-8 py-6 gap-2 group relative overflow-hidden transition-all duration-300 hover:scale-105 active:scale-95 ${
                  isFuturista 
                    ? "border-primary/50 bg-primary/10 hover:bg-primary/20 text-white hover:border-primary hover:shadow-[0_0_30px_hsl(var(--primary)/0.4)]" 
                    : isCombat
                      ? "border-primary/40 bg-primary/5 hover:bg-primary/15 text-white hover:border-primary/80 hover:shadow-[0_0_25px_hsl(var(--primary)/0.4)] military-corner-cut font-mono"
                      : "border-white/40 bg-white/5 hover:bg-white/15 text-white hover:border-primary/70 hover:shadow-[0_0_25px_hsl(var(--primary)/0.4)]"
                }`}
                onClick={() => setShowTrailer(true)}
                disabled={!trailerUrl}
              >
                <span className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                <Play className="w-5 h-5 transition-all duration-300 group-hover:scale-125 group-hover:text-primary" />
                <span className="relative">{isCombat ? "ASSISTIR BRIEFING" : "VER TRAILER"}</span>
              </Button>
            </div>

            {/* Combat theme quick stats */}
            {isCombat && (
              <div className="mt-8 flex items-center gap-6 animate-[fadeInUp_0.8s_ease-out_0.8s_both]">
                <div className="flex items-center gap-2">
                  <Skull className="w-4 h-4 text-primary" />
                  <span className="text-xs font-mono text-muted-foreground">PVP ATIVO</span>
                </div>
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-yellow-500" />
                  <span className="text-xs font-mono text-muted-foreground">RANKING GLOBAL</span>
                </div>
              </div>
            )}
          </div>

          {/* Right Stats Panel */}
          <div className="animate-fade-in" style={{ animationDelay: "0.2s" }}>
            <div className={`relative p-6 ${
              isFuturista 
                ? "border border-primary/30 bg-background/60 backdrop-blur-xl rounded-2xl neon-box" 
                : isCombat
                  ? "tactical-card military-corner-cut backdrop-blur-sm glow-border-animated hud-brackets"
                  : "border border-primary/50 bg-background/60 backdrop-blur-sm"
            }`}>
              {/* Corner decorations for non-combat themes */}
              {!isFuturista && !isCombat && (
                <>
                  <div className="absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2 border-primary" />
                  <div className="absolute -top-1 -right-1 w-4 h-4 border-t-2 border-r-2 border-primary" />
                  <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-2 border-l-2 border-primary" />
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 border-primary" />
                </>
              )}
              
              <div className={`text-xs font-mono mb-6 tracking-wider flex items-center gap-2 ${
                isFuturista ? "text-secondary" : isCombat ? "text-primary" : "text-primary"
              }`}>
                {isCombat && <Target className="w-4 h-4 animate-pulse" />}
                {isFuturista ? "◈ ESTATÍSTICAS EM TEMPO REAL" : isCombat ? "◆ INTEL DE COMBATE" : "// ESTATÍSTICAS DE COMBATE"}
              </div>
              
              <div className="grid grid-cols-2 gap-6">
                {statItems.map((stat, index) => (
                  <div
                    key={stat.label}
                    className={`relative group cursor-default ${
                      isFuturista 
                        ? "p-3 rounded-lg bg-background/50 border border-primary/20 hover:border-primary/50 transition-all duration-300 hover:bg-primary/10 hover:scale-105" 
                        : isCombat
                          ? "p-4 tactical-card military-corner-cut tactical-hover crosshair-deco"
                          : "p-3 rounded-lg border border-transparent hover:border-primary/30 hover:bg-primary/5 transition-all duration-300 hover:scale-105"
                    }`}
                    style={{ 
                      animation: `fadeInUp 0.6s ease-out ${0.4 + index * 0.15}s both`,
                    }}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div 
                          className={`text-3xl md:text-4xl font-black mb-1 transition-all duration-300 group-hover:scale-110 origin-left ${
                            isFuturista ? "text-shimmer" : isCombat ? "text-primary font-mono" : "text-primary"
                          }`}
                          style={{
                            animation: `countUp 1s ease-out ${0.6 + index * 0.15}s both`,
                            textShadow: isCombat ? "0 0 20px hsl(var(--primary) / 0.5)" : undefined
                          }}
                        >
                          {stat.value}
                        </div>
                        <div className={`text-xs tracking-wider transition-colors duration-300 ${
                          isFuturista 
                            ? "text-foreground/60 group-hover:text-secondary" 
                            : isCombat
                              ? "text-muted-foreground group-hover:text-primary font-mono"
                              : "text-muted-foreground group-hover:text-primary"
                        }`}>
                          {stat.label}
                        </div>
                      </div>
                      <div className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all duration-300 group-hover:scale-110 ${
                        isFuturista 
                          ? "border-secondary/50 bg-secondary/10 group-hover:bg-secondary/20 group-hover:border-secondary group-hover:shadow-[0_0_15px_hsl(var(--secondary)/0.5)]" 
                          : isCombat
                            ? "border-primary/50 bg-primary/10 group-hover:bg-primary/20 group-hover:border-primary group-hover:shadow-[0_0_20px_hsl(var(--primary)/0.5)]"
                            : "border-primary/30 group-hover:border-primary group-hover:bg-primary/10 group-hover:shadow-[0_0_15px_hsl(var(--primary)/0.4)]"
                      }`}>
                        <stat.icon className={`w-5 h-5 transition-all duration-300 group-hover:scale-110 ${
                          isFuturista ? "text-secondary" : isCombat ? "text-primary" : "text-primary/60 group-hover:text-primary"
                        }`} />
                      </div>
                    </div>
                    
                    {/* Hover glow effect */}
                    <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none ${
                      isFuturista 
                        ? "bg-gradient-to-br from-primary/10 via-transparent to-secondary/10 rounded-lg" 
                        : isCombat
                          ? "bg-gradient-to-br from-primary/15 via-transparent to-primary/5"
                          : "bg-gradient-to-br from-primary/5 via-transparent to-primary/10 rounded-lg"
                    }`} />
                  </div>
                ))}
              </div>

              {/* Combat theme footer */}
              {isCombat && (
                <div className="mt-6 pt-4 border-t border-primary/20">
                  <div className="flex items-center justify-between text-xs font-mono text-muted-foreground">
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                      SERVIDOR ESTÁVEL
                    </span>
                    <span>PING: &lt;50ms</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Trailer Modal */}
      <Dialog open={showTrailer} onOpenChange={setShowTrailer}>
        <DialogContent className={`sm:max-w-4xl p-0 overflow-hidden ${
          isFuturista ? "bg-background border-primary/30" : isCombat ? "bg-background border-primary/50 military-corner-cut" : "bg-black border-primary/50"
        }`}>
          <DialogTitle className="sr-only">Trailer</DialogTitle>
          <div className="relative aspect-video">
            {showTrailer && trailerUrl && (
              <iframe
                src={getEmbedUrl(trailerUrl)}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default HeroSection;