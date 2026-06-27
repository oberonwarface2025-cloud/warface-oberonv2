import { useState, useEffect } from "react";
import { Download, Play, Target, Crosshair, Map, Server, Shield, Zap, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import weLogo from "@/assets/warface-evolution-logo.png";
import heroImage from "@/assets/warface-evolution-hero.jpg";
import WarfaceEvolutionHeader from "./WarfaceEvolutionHeader";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

const WarfaceEvolutionLayout = () => {
  const [wallpaper, setWallpaper] = useState<string>(heroImage);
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
    { value: stats.players, label: "OPERATORS", icon: Target },
    { value: stats.weapons, label: "ARSENAL", icon: Crosshair },
    { value: stats.maps, label: "BATTLEZONES", icon: Map },
    { value: stats.uptime, label: "SERVERS", icon: Server },
  ];

  const tickerItems = [
    "EVOLUTION 2026 LIVE",
    "ANTI-CHEAT v4.2 DEPLOYED",
    "NEW MAP: NIGHT CITY",
    "RANKED SEASON 7 OPEN",
    "WEEKLY UPDATES",
    "ULTRA-LOW LATENCY",
  ];

  return (
    <>
      <WarfaceEvolutionHeader />

      {/* HERO - SPLIT SCREEN */}
      <section id="home" className="relative min-h-screen pt-24 pb-12 overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 z-0">
          {wallpaperType === "video" && wallpaperVideo ? (
            <video src={wallpaperVideo} autoPlay loop muted playsInline className="w-full h-full object-cover opacity-70" />
          ) : (
            <img src={wallpaper} alt="Warface Evolution" className="w-full h-full object-cover opacity-80" />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/70 to-background/20" />
          <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-transparent to-background" />
          <div className="absolute inset-0 we-hex-grid opacity-40" />
        </div>

        <div className="container mx-auto px-4 relative z-10">
          {/* Split-screen grid */}
          <div className="grid lg:grid-cols-2 gap-10 items-center min-h-[calc(100vh-12rem)]">
            {/* LEFT: Operator panel */}
            <div className="space-y-7 relative">
              {/* Status badge */}
              <div className="inline-flex items-center gap-3 px-4 py-2 bg-secondary/80 backdrop-blur border-l-2 border-primary">
                <div className="w-2 h-2 bg-primary rounded-full we-pulse-dot" />
                <span className="we-body text-[10px] tracking-[0.4em] uppercase text-primary font-bold">
                  TACTICAL OPERATIONS · LIVE
                </span>
              </div>

              {/* Mega title */}
              <div className="space-y-1">
                <h1 className="we-display text-[5.5rem] md:text-[8rem] lg:text-[9rem] leading-[0.82] tracking-tight">
                  <span className="block text-foreground we-glow">WARFACE</span>
                  <span className="block text-primary">EVOLUTION</span>
                </h1>
                <div className="flex items-center gap-3 pt-3">
                  <div className="h-px w-16 bg-primary" />
                  <span className="we-body text-xs md:text-sm font-bold uppercase tracking-[0.5em] text-muted-foreground">
                    Next-Generation Combat
                  </span>
                </div>
              </div>

              {/* Description */}
              <p className="we-body text-base md:text-lg text-muted-foreground max-w-xl leading-relaxed">
                A nova era do combate tático chegou. Tecnologia de ponta, IA militar avançada e arsenal de elite.
                <span className="text-primary font-bold"> Evolua. Domine. Conquiste.</span>
              </p>

              {/* CTAs */}
              <div className="flex flex-wrap gap-3 pt-2">
                <Button
                  size="lg"
                  onClick={scrollToDownload}
                  className="we-display text-lg bg-primary hover:bg-primary/90 text-primary-foreground rounded-none we-clip-both px-8 py-7 shadow-[0_0_36px_hsl(var(--primary)/0.55)] hover:shadow-[0_0_60px_hsl(var(--primary)/0.85)] transition-all hover:scale-[1.02] gap-3"
                >
                  <Download className="w-5 h-5" />
                  ENTRAR NA EVOLUÇÃO
                  <ChevronRight className="w-5 h-5" />
                </Button>

                {trailerUrl && (
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() => setShowTrailer(true)}
                    className="we-display text-lg border border-primary/40 bg-secondary/70 backdrop-blur text-foreground hover:bg-primary/10 hover:border-primary rounded-none px-8 py-7 gap-3"
                  >
                    <Play className="w-5 h-5" />
                    VER TRAILER
                  </Button>
                )}
              </div>
            </div>

            {/* RIGHT: HUD Panel */}
            <div className="relative hidden lg:block">
              {/* Vertical divider */}
              <div className="absolute -left-5 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-primary to-transparent" />

              <div className="relative space-y-4">
                {/* Emblem card */}
                <div className="relative bg-card/60 backdrop-blur-xl border border-primary/30 we-clip-both p-8 we-neon-border">
                  <div className="we-scan-line" />
                  {/* Corner brackets */}
                  {[
                    "top-2 left-2 border-t border-l",
                    "top-2 right-2 border-t border-r",
                    "bottom-2 left-2 border-b border-l",
                    "bottom-2 right-2 border-b border-r",
                  ].map((p, i) => (
                    <div key={i} className={`absolute w-6 h-6 border-primary ${p}`} />
                  ))}

                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <div className="we-body text-[10px] tracking-[0.4em] uppercase text-primary font-bold">UNIT</div>
                      <div className="we-display text-3xl text-foreground">WE-001</div>
                    </div>
                    <div className="text-right">
                      <div className="we-body text-[10px] tracking-[0.4em] uppercase text-muted-foreground">CLEARANCE</div>
                      <div className="we-display text-3xl text-primary">ELITE</div>
                    </div>
                  </div>

                  <div className="relative aspect-square max-w-[260px] mx-auto we-float">
                    <div className="absolute inset-0 bg-primary/20 blur-3xl rounded-full" />
                    <img
                      src={weLogo}
                      alt="WARFACE EVOLUTION"
                      width={260}
                      height={260}
                      className="relative w-full h-full object-contain drop-shadow-[0_0_40px_hsl(var(--primary)/0.7)]"
                    />
                  </div>

                  <div className="mt-6 pt-6 border-t border-primary/20 grid grid-cols-3 gap-3 text-center">
                    {[
                      { l: "POWER", v: "98%" },
                      { l: "READY", v: "100%" },
                      { l: "SHIELD", v: "MAX" },
                    ].map((m) => (
                      <div key={m.l}>
                        <div className="we-display text-2xl text-primary we-glow">{m.v}</div>
                        <div className="we-body text-[9px] tracking-[0.3em] uppercase text-muted-foreground mt-1">{m.l}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Mini intel cards */}
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { icon: Shield, l: "ANTI-CHEAT", v: "ACTIVE" },
                    { icon: Zap, l: "PING", v: "<20ms" },
                  ].map((c, i) => (
                    <div key={i} className="bg-card/60 backdrop-blur border border-primary/20 we-clip-both p-4 hover:border-primary/60 transition-colors">
                      <div className="flex items-center justify-between mb-2">
                        <c.icon className="w-4 h-4 text-primary" />
                        <span className="w-1.5 h-1.5 bg-primary rounded-full we-pulse-dot" />
                      </div>
                      <div className="we-display text-xl text-foreground">{c.v}</div>
                      <div className="we-body text-[9px] tracking-[0.3em] uppercase text-muted-foreground mt-0.5">{c.l}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Stats bar */}
          <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-3">
            {statItems.map((item, i) => (
              <div
                key={i}
                className="relative bg-secondary/70 backdrop-blur border border-primary/20 we-clip-both p-4 hover:border-primary/60 hover:bg-secondary transition-all group"
              >
                <div className="flex items-center justify-between mb-2">
                  <item.icon className="w-5 h-5 text-primary" />
                  <div className="w-1 h-1 bg-primary rounded-full" />
                </div>
                <div className="we-display text-3xl text-foreground group-hover:text-primary transition-colors">
                  {item.value}
                </div>
                <div className="we-body text-[10px] tracking-[0.35em] uppercase text-muted-foreground mt-1 font-bold">
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Ticker strip */}
      <section className="relative py-4 bg-primary/95 border-y border-primary overflow-hidden">
        <div className="whitespace-nowrap">
          <div className="we-ticker">
            {[...tickerItems, ...tickerItems].map((item, i) => (
              <span key={i} className="we-display text-lg text-primary-foreground mx-8 inline-flex items-center gap-3">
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
          <DialogTitle className="sr-only">Warface Evolution Trailer</DialogTitle>
          <div className="aspect-video">
            <iframe
              src={getEmbedUrl(trailerUrl)}
              title="Warface Evolution Trailer"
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

export default WarfaceEvolutionLayout;
