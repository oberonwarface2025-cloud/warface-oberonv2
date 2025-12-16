import { Download, Play, Crosshair, Target, Shield, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import heroImage from "@/assets/warface-hero.jpg";
import { useTheme } from "@/contexts/ThemeContext";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

const HeroSection = () => {
  const { theme } = useTheme();
  const isCombat = theme === "combat";
  const [wallpaper, setWallpaper] = useState<string | null>(null);

  useEffect(() => {
    const fetchWallpaper = async () => {
      const { data } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "hero_wallpaper")
        .single();
      
      if (data?.value) {
        setWallpaper(data.value);
      }
    };
    fetchWallpaper();
  }, []);

  const scrollToDownload = () => {
    const element = document.getElementById("download");
    element?.scrollIntoView({ behavior: "smooth" });
  };

  const content = {
    oberon: {
      title: "WARFACE OBERON",
      subtitle: "Entre na batalha mais intensa do mundo FPS. Combate tático, armas personalizáveis e mapas épicos te esperam.",
      stats: [
        { value: "10M+", label: "Jogadores Ativos", icon: null },
        { value: "50+", label: "Armas Únicas", icon: null },
        { value: "30+", label: "Mapas Épicos", icon: null },
        { value: "24/7", label: "Servidores Online", icon: null },
      ],
    },
    combat: {
      title: "WARFACE OBERON",
      subtitle: "SISTEMA DE COMBATE TÁTICO INICIADO. AGUARDANDO OPERADOR. CONECTE-SE AO SERVIDOR E ENTRE NA ZONA DE GUERRA.",
      stats: [
        { value: "10M+", label: "OPERADORES", icon: Target },
        { value: "50+", label: "ARSENAL", icon: Crosshair },
        { value: "30+", label: "MAPAS", icon: Shield },
        { value: "99.9%", label: "UPTIME", icon: Zap },
      ],
    },
  };

  const { title, subtitle, stats } = content[theme];

  return (
    <section
      id="home"
      className={`relative min-h-screen flex items-center justify-center overflow-hidden ${isCombat ? "scanlines" : ""}`}
    >
      {/* Background */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${wallpaper || heroImage})` }}
      >
        <div className={`absolute inset-0 ${isCombat 
          ? "bg-gradient-to-b from-background/98 via-background/85 to-background" 
          : "bg-gradient-to-b from-background/95 via-background/70 to-background"}`} 
        />
        {isCombat && (
          <>
            <div className="absolute inset-0 data-stream opacity-30" />
            <div className="absolute inset-0" style={{
              backgroundImage: `
                linear-gradient(90deg, hsl(0 85% 55% / 0.03) 1px, transparent 1px),
                linear-gradient(hsl(0 85% 55% / 0.03) 1px, transparent 1px)
              `,
              backgroundSize: "50px 50px"
            }} />
          </>
        )}
      </div>

      {/* Combat HUD Elements */}
      {isCombat && (
        <>
          <div className="absolute top-20 left-4 md:left-10 text-xs font-mono text-primary/60 animate-slide-left" style={{ animationDelay: "0.5s" }}>
            <div className="space-y-1">
              <div>// STATUS DO SISTEMA: <span className="text-accent">ONLINE</span></div>
              <div>// CONEXÃO: <span className="text-primary">SEGURA</span></div>
              <div>// LATÊNCIA: <span className="text-primary">12ms</span></div>
            </div>
          </div>
          <div className="absolute top-20 right-4 md:right-10 text-xs font-mono text-primary/60 text-right animate-slide-right" style={{ animationDelay: "0.5s" }}>
            <div className="space-y-1">
              <div>REGIÃO: <span className="text-accent">BR-LESTE</span></div>
              <div>JOGADORES: <span className="text-primary">12.847</span></div>
              <div>PARTIDAS: <span className="text-primary">3.291</span></div>
            </div>
          </div>
          {/* Corner brackets */}
          <div className="absolute top-32 left-4 w-20 h-20 border-l-2 border-t-2 border-primary/30" />
          <div className="absolute top-32 right-4 w-20 h-20 border-r-2 border-t-2 border-primary/30" />
          <div className="absolute bottom-32 left-4 w-20 h-20 border-l-2 border-b-2 border-primary/30" />
          <div className="absolute bottom-32 right-4 w-20 h-20 border-r-2 border-b-2 border-primary/30" />
        </>
      )}

      {/* Content */}
      <div className="relative z-10 container mx-auto px-4 text-center">
        <div className="animate-fade-in">
          {isCombat && (
            <div className="flex items-center justify-center gap-2 mb-4 text-primary font-mono text-sm animate-pulse">
              <Crosshair className="w-4 h-4" />
              <span>// INTERFACE TÁTICA v3.2.1</span>
              <Crosshair className="w-4 h-4" />
            </div>
          )}
          
          <h1 className={`mb-6 ${isCombat 
            ? "text-5xl md:text-7xl lg:text-8xl font-mono font-bold tracking-wider cyber-glow" 
            : "text-5xl md:text-7xl lg:text-8xl font-bold bg-gradient-to-r from-foreground via-primary to-foreground bg-clip-text text-transparent"}`}
          >
            {isCombat ? (
              <span className="text-primary glitch-text">{title}</span>
            ) : title}
          </h1>
          
          <p className={`mb-8 max-w-3xl mx-auto ${isCombat 
            ? "text-lg md:text-xl font-mono text-muted-foreground tracking-wide" 
            : "text-xl md:text-2xl text-muted-foreground"}`}
          >
            {isCombat && <span className="text-primary">&gt; </span>}
            {subtitle}
            {isCombat && <span className="animate-pulse text-primary">_</span>}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button
              size="lg"
              className={`shadow-intense hover:scale-105 transition-transform text-lg px-8 py-6 ${isCombat ? "corner-cut font-mono uppercase tracking-wider" : ""}`}
              onClick={scrollToDownload}
            >
              <Download className="w-5 h-5 mr-2" />
              {isCombat ? ">> BAIXAR AGORA" : "Download Gratuito"}
            </Button>
            <Button
              size="lg"
              variant="secondary"
              className={`text-lg px-8 py-6 hover:scale-105 transition-transform ${isCombat ? "corner-cut font-mono uppercase tracking-wider border border-primary/30" : ""}`}
            >
              <Play className="w-5 h-5 mr-2" />
              {isCombat ? ">> VER TRAILER" : "Assistir Trailer"}
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className={`grid grid-cols-2 md:grid-cols-4 gap-8 mt-20 max-w-4xl mx-auto ${isCombat ? "relative" : ""}`}>
          {isCombat && (
            <div className="absolute -inset-4 border border-primary/20 corner-cut" />
          )}
          {stats.map((stat, index) => (
            <div
              key={stat.label}
              className={`animate-fade-in ${isCombat ? "relative p-4 hud-bracket" : ""}`}
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              {isCombat && stat.icon && (
                <stat.icon className="w-6 h-6 text-primary mx-auto mb-2 animate-pulse" />
              )}
              <div className={`mb-2 ${isCombat 
                ? "text-3xl md:text-4xl font-mono font-bold text-primary cyber-glow" 
                : "text-4xl md:text-5xl font-bold text-primary"}`}
              >
                {stat.value}
              </div>
              <div className={`text-sm ${isCombat ? "font-mono tracking-wider text-muted-foreground" : "text-muted-foreground"}`}>
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
