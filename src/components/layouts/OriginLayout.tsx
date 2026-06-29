import { useState, useEffect } from "react";
import { Download, Play, Target, Crosshair, Map, Server, Shield, Zap, ChevronRight, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import originIcon from "@/assets/origin-icon.png.asset.json";
import originWordmark from "@/assets/origin-wordmark.png.asset.json";
import OriginHeader from "./OriginHeader";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

const OriginLayout = () => {
  const [wallpaper, setWallpaper] = useState<string>("");
  const [wallpaperType, setWallpaperType] = useState<string>("image");
  const [wallpaperVideo, setWallpaperVideo] = useState<string>("");
  const [trailerUrl, setTrailerUrl] = useState<string>("");
  const [showTrailer, setShowTrailer] = useState(false);
  const [stats, setStats] = useState({
    players: "1.450+",
    weapons: "4.500+",
    maps: "50+",
    uptime: "24/7",
  });

  useEffect(() => {
    const fetchSettings = async () => {
      const { data } = await supabase.from("site_settings").select("key, value");
      if (!data) return;
      data.forEach((item) => {
        if (item.key === "hero_wallpaper" && item.value) setWallpaper(item.value);
        if (item.key === "hero_wallpaper_type" && item.value) setWallpaperType(item.value);
        if (item.key === "hero_wallpaper_video" && item.value) setWallpaperVideo(item.value);
        if (item.key === "trailer_url" && item.value) setTrailerUrl(item.value);
        if (item.key === "stat_players") setStats((s) => ({ ...s, players: item.value }));
        if (item.key === "stat_battles") setStats((s) => ({ ...s, weapons: item.value }));
        if (item.key === "stat_years") setStats((s) => ({ ...s, maps: item.value }));
      });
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
    { value: stats.maps, label: "BATTLEZONES", icon: Map },
    { value: stats.uptime, label: "SERVIDORES", icon: Server },
  ];

  const tickerItems = [
    "ORIGIN 2026 LIVE",
    "ANTI-CHEAT v5.1",
    "NOVO MAPA: BLACKOUT",
    "TEMPORADA RANQUEADA",
    "ATUALIZAÇÕES SEMANAIS",
    "LATÊNCIA ULTRA-BAIXA",
  ];

  return (
    <>
      <OriginHeader />

      {/* HERO - ASYMMETRIC ORIGIN */}
      <section id="home" className="relative min-h-screen pt-28 pb-12 overflow-hidden bg-background">
        {/* Background layers */}
        <div className="absolute inset-0 z-0">
          {wallpaperType === "video" && wallpaperVideo ? (
            <video src={wallpaperVideo} autoPlay loop muted playsInline className="w-full h-full object-cover opacity-40" />
          ) : wallpaper ? (
            <img src={wallpaper} alt="Origin" className="w-full h-full object-cover opacity-40" />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-br from-background via-background/80 to-[hsl(20_15%_5%)]" />
          <div className="absolute inset-0 origin-grid opacity-30" />
          <div className="absolute inset-0 origin-diagonal opacity-60" />
          {/* Ambient orange glow */}
          <div className="absolute top-1/4 left-[10%] w-[28rem] h-[28rem] bg-primary/20 blur-[120px] rounded-full" />
          <div className="absolute bottom-0 right-[5%] w-[32rem] h-[32rem] bg-primary/10 blur-[140px] rounded-full" />
        </div>

        <div className="container mx-auto px-4 relative z-10">
          {/* Top badge */}
          <div className="flex justify-center mb-8">
            <div className="inline-flex items-center gap-3 px-5 py-2 bg-secondary/80 backdrop-blur border border-primary/40 origin-clip">
              <Flame className="w-3.5 h-3.5 text-primary" />
              <span className="origin-body text-[10px] tracking-[0.4em] uppercase text-primary font-bold">
                Nova Era · Origin Network
              </span>
              <div className="w-1.5 h-1.5 bg-primary rounded-full origin-pulse-dot" />
            </div>
          </div>

          {/* Centered massive logo wordmark + icon */}
          <div className="flex flex-col items-center text-center space-y-6 mb-10">
            <div className="relative origin-float">
              <div className="absolute -inset-10 bg-primary/25 blur-[80px] rounded-full" />
              <img
                src={originIcon.url}
                alt="ORIGIN"
                className="relative w-32 h-32 md:w-44 md:h-44 object-contain drop-shadow-[0_0_40px_hsl(var(--primary)/0.7)]"
              />
            </div>
            <img
              src={originWordmark.url}
              alt="ORIGIN"
              className="relative max-w-[520px] md:max-w-[680px] w-full h-auto object-contain drop-shadow-[0_0_24px_hsl(var(--primary)/0.45)]"
            />
            <div className="flex items-center gap-3 pt-1">
              <div className="h-px w-12 md:w-20 bg-primary" />
              <span className="origin-body text-xs md:text-sm font-bold uppercase tracking-[0.55em] text-muted-foreground">
                Onde Tudo Começa
              </span>
              <div className="h-px w-12 md:w-20 bg-primary" />
            </div>
            <p className="origin-body text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed">
              A próxima geração de combate tático. Tecnologia de ponta, arsenal exclusivo e a comunidade mais fiel.
              <span className="text-primary font-bold"> Sua origem. Sua lenda.</span>
            </p>
          </div>

          {/* CTAs */}
          <div className="flex flex-wrap justify-center gap-3 mb-12">
            <Button
              size="lg"
              onClick={scrollToDownload}
              className="origin-display text-lg bg-primary hover:bg-primary/90 text-primary-foreground rounded-none origin-clip px-8 py-7 shadow-[0_0_36px_hsl(var(--primary)/0.55)] hover:shadow-[0_0_60px_hsl(var(--primary)/0.85)] transition-all hover:scale-[1.02] gap-3"
            >
              <Download className="w-5 h-5" />
              BAIXAR AGORA
              <ChevronRight className="w-5 h-5" />
            </Button>

            {trailerUrl && (
              <Button
                size="lg"
                variant="outline"
                onClick={() => setShowTrailer(true)}
                className="origin-display text-lg border-2 border-primary/40 bg-secondary/70 backdrop-blur text-foreground hover:bg-primary/10 hover:border-primary rounded-none px-8 py-7 gap-3"
              >
                <Play className="w-5 h-5" />
                ASSISTIR TRAILER
              </Button>
            )}
          </div>

          {/* Stats bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-5xl mx-auto">
            {statItems.map((item, i) => (
              <div
                key={i}
                className="relative bg-card/70 backdrop-blur border border-primary/25 origin-clip p-5 hover:border-primary/70 hover:bg-card transition-all group origin-corner-brackets"
              >
                <div className="flex items-center justify-between mb-2">
                  <item.icon className="w-5 h-5 text-primary" />
                  <div className="w-1 h-1 bg-primary rounded-full" />
                </div>
                <div className="origin-display text-3xl text-foreground group-hover:text-primary transition-colors">
                  {item.value}
                </div>
                <div className="origin-body text-[10px] tracking-[0.35em] uppercase text-muted-foreground mt-1 font-bold">
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Ticker strip */}
      <section className="relative py-4 bg-primary border-y-2 border-primary overflow-hidden">
        <div className="whitespace-nowrap">
          <div className="origin-ticker">
            {[...tickerItems, ...tickerItems].map((item, i) => (
              <span key={i} className="origin-display text-lg text-primary-foreground mx-8 inline-flex items-center gap-3">
                <Shield className="w-4 h-4" />
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Trailer modal */}
      <Dialog open={showTrailer} onOpenChange={setShowTrailer}>
        <DialogContent className="max-w-4xl p-0 bg-background border-primary/40">
          <DialogTitle className="sr-only">Origin Trailer</DialogTitle>
          <div className="aspect-video">
            <iframe
              src={getEmbedUrl(trailerUrl)}
              title="Origin Trailer"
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

export default OriginLayout;
