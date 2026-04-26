import { useState, useEffect } from "react";
import { Download, Play, Target, Crosshair, Map, Server, Shield, Zap, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useOnlinePresence } from "@/hooks/useOnlinePresence";
import warfaceLogo from "@/assets/warface-logo.png";
import heroImage from "@/assets/warface-hero.jpg";
import { useLanguage } from "@/contexts/LanguageContext";
import WarfaceHeader from "./WarfaceHeader";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";

const WarfaceLayout = () => {
  const [wallpaper, setWallpaper] = useState<string>(heroImage);
  const [wallpaperType, setWallpaperType] = useState<string>("image");
  const [wallpaperVideo, setWallpaperVideo] = useState<string>("");
  const [trailerUrl, setTrailerUrl] = useState<string>("");
  const [showTrailer, setShowTrailer] = useState(false);
  const [stats, setStats] = useState({
    players: "1.450+",
    weapons: "4.500+",
    maps: "50+",
    uptime: "24/7"
  });

  const { user } = useAuth();
  const { t } = useLanguage();

  useEffect(() => {
    const fetchSettings = async () => {
      const { data } = await supabase.from("site_settings").select("key, value");
      if (data) {
        data.forEach(item => {
          if (item.key === "hero_wallpaper" && item.value) setWallpaper(item.value);
          if (item.key === "hero_wallpaper_type" && item.value) setWallpaperType(item.value);
          if (item.key === "hero_wallpaper_video" && item.value) setWallpaperVideo(item.value);
          if (item.key === "trailer_url" && item.value) setTrailerUrl(item.value);
          if (item.key === "stat_players") setStats(s => ({ ...s, players: item.value }));
          if (item.key === "stat_battles") setStats(s => ({ ...s, weapons: item.value }));
          if (item.key === "stat_years") setStats(s => ({ ...s, maps: item.value }));
        });
      }
    };
    fetchSettings();
  }, []);

  const scrollToDownload = () => {
    document.getElementById("download")?.scrollIntoView({ behavior: "smooth" });
  };

  const getEmbedUrl = (url: string) => {
    if (!url) return "";
    const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/);
    return match ? `https://www.youtube.com/embed/${match[1]}?autoplay=1` : url;
  };

  const statItems = [
    { value: stats.players, label: "OPERADORES", icon: Target },
    { value: stats.weapons, label: "ARSENAL", icon: Crosshair },
    { value: stats.maps, label: "ZONAS DE COMBATE", icon: Map },
    { value: stats.uptime, label: "SERVIDORES", icon: Server },
  ];

  return (
    <>
      <WarfaceHeader />

      {/* HERO */}
      <section id="home" className="relative min-h-[100vh] flex items-center pt-20 pb-12 overflow-hidden">
        {/* Background media */}
        <div className="absolute inset-0 z-0">
          {wallpaperType === "video" && wallpaperVideo ? (
            <video src={wallpaperVideo} autoPlay loop muted playsInline className="w-full h-full object-cover" />
          ) : (
            <img src={wallpaper} alt="WARFACE Battlefield" className="w-full h-full object-cover" />
          )}
          {/* Overlays */}
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/85 to-background/40" />
          <div className="absolute inset-0 bg-gradient-to-b from-background/30 via-transparent to-background" />
          <div className="absolute inset-0 warface-grid-bg opacity-50" />
          <div className="absolute inset-0 warface-scanline opacity-50" />
        </div>

        {/* Side accents */}
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-transparent via-primary to-transparent z-10" />
        <div className="absolute right-0 top-0 bottom-0 w-1 bg-gradient-to-b from-transparent via-primary/40 to-transparent z-10" />

        <div className="container mx-auto px-4 relative z-20">
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            {/* Left content */}
            <div className="lg:col-span-7 space-y-6">
              {/* Badge */}
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-secondary/80 backdrop-blur border border-primary/40 warface-clip">
                <div className="w-2 h-2 bg-primary rounded-full warface-pulse-ring" />
                <span className="warface-stencil text-xs text-primary tracking-widest">
                  OPERAÇÃO ATIVA · CONFLITO GLOBAL
                </span>
              </div>

              {/* Title */}
              <div className="space-y-2">
                <h1 className="warface-stencil text-6xl md:text-8xl lg:text-9xl font-black leading-[0.85] tracking-tight">
                  <span className="block text-foreground warface-glow-text">WAR</span>
                  <span className="block text-primary warface-glow-text">FACE</span>
                </h1>
                <div className="flex items-center gap-3 pt-2">
                  <div className="h-[2px] w-12 bg-primary" />
                  <span className="text-sm md:text-base font-saira font-bold uppercase tracking-[0.4em] text-muted-foreground">
                    Combate Tático Multiplayer
                  </span>
                </div>
              </div>

              {/* Description */}
              <p className="text-base md:text-lg text-muted-foreground max-w-2xl font-rajdhani leading-relaxed">
                Entre na linha de frente de um confronto global. Empunhe armamento de elite, domine 50+ zonas de
                combate e prove sua superioridade contra esquadrões de todo o mundo. <span className="text-primary font-bold">Sem trégua. Sem rendição.</span>
              </p>

              {/* CTAs */}
              <div className="flex flex-wrap gap-3 pt-2">
                <Button
                  size="lg"
                  onClick={scrollToDownload}
                  className="warface-stencil text-base bg-primary hover:bg-primary/90 text-primary-foreground border-2 border-primary rounded-none warface-clip-tab px-8 py-6 shadow-[0_0_30px_hsl(var(--primary)/0.5)] hover:shadow-[0_0_50px_hsl(var(--primary)/0.8)] transition-all hover:scale-105"
                >
                  <Download className="w-5 h-5" />
                  ENTRAR EM COMBATE
                </Button>

                {trailerUrl && (
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() => setShowTrailer(true)}
                    className="warface-stencil text-base border-2 border-primary/40 bg-secondary/80 backdrop-blur text-foreground hover:bg-primary/10 hover:border-primary rounded-none warface-clip px-8 py-6"
                  >
                    <Play className="w-5 h-5" />
                    VER TRAILER
                  </Button>
                )}
              </div>

              {/* Inline mini stats */}
              <div className="flex flex-wrap gap-6 pt-4 border-t border-primary/20">
                {statItems.slice(0, 3).map((item, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-10 h-10 flex items-center justify-center bg-primary/10 border border-primary/30 warface-corner-cut">
                      <item.icon className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <div className="warface-stencil text-xl font-black text-foreground leading-none">{item.value}</div>
                      <div className="text-[10px] font-saira font-bold uppercase tracking-widest text-muted-foreground mt-1">{item.label}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right - Logo / Emblem */}
            <div className="lg:col-span-5 hidden lg:flex justify-center">
              <div className="relative w-full max-w-md aspect-square">
                {/* Outer ring */}
                <div className="absolute inset-0 border-2 border-primary/20 rounded-full" />
                <div className="absolute inset-4 border border-primary/15 rounded-full animate-spin" style={{ animationDuration: "30s" }} />

                {/* Glow */}
                <div className="absolute inset-8 bg-primary/10 blur-3xl rounded-full" />

                {/* Logo */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <img
                    src={warfaceLogo}
                    alt="WARFACE Emblem"
                    className="w-3/4 h-3/4 object-contain drop-shadow-[0_0_40px_hsl(var(--primary)/0.6)]"
                  />
                </div>

                {/* Corner brackets */}
                {[
                  "top-0 left-0 border-t-2 border-l-2",
                  "top-0 right-0 border-t-2 border-r-2",
                  "bottom-0 left-0 border-b-2 border-l-2",
                  "bottom-0 right-0 border-b-2 border-r-2",
                ].map((pos, i) => (
                  <div key={i} className={`absolute w-12 h-12 border-primary ${pos}`} />
                ))}
              </div>
            </div>
          </div>

          {/* Bottom stats grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-12 pt-8 border-t-2 border-primary/30">
            {statItems.map((item, i) => (
              <div
                key={i}
                className="relative bg-secondary/70 backdrop-blur border border-primary/20 warface-corner-cut p-4 hover:border-primary/60 hover:bg-secondary transition-all group"
              >
                <div className="flex items-center justify-between mb-2">
                  <item.icon className="w-5 h-5 text-primary" />
                  <div className="w-1 h-1 bg-primary rounded-full" />
                </div>
                <div className="warface-stencil text-3xl font-black text-foreground group-hover:text-primary transition-colors">
                  {item.value}
                </div>
                <div className="text-[10px] font-saira font-bold uppercase tracking-widest text-muted-foreground mt-1">
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured strip */}
      <section className="relative py-6 bg-primary border-y-2 border-primary overflow-hidden">
        <div className="absolute inset-0 warface-scanline opacity-30" />
        <div className="container mx-auto px-4 relative">
          <div className="flex flex-wrap items-center justify-around gap-6 text-primary-foreground">
            {[
              { icon: Shield, label: "ANTI-CHEAT BLINDADO" },
              { icon: Flame, label: "ATUALIZAÇÕES SEMANAIS" },
              { icon: Zap, label: "PING ULTRA-BAIXO" },
              { icon: Target, label: "RANKED COMPETITIVO" },
            ].map((f, i) => (
              <div key={i} className="flex items-center gap-2">
                <f.icon className="w-5 h-5" />
                <span className="warface-stencil text-sm font-bold tracking-widest">{f.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trailer modal */}
      <Dialog open={showTrailer} onOpenChange={setShowTrailer}>
        <DialogContent className="max-w-4xl p-0 bg-background border-primary/40">
          <DialogTitle className="sr-only">WARFACE Trailer</DialogTitle>
          <div className="aspect-video">
            <iframe
              src={getEmbedUrl(trailerUrl)}
              title="WARFACE Trailer"
              className="w-full h-full"
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default WarfaceLayout;
