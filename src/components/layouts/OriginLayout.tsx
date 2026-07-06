import { useState, useEffect, useMemo } from "react";
import { Download, Play, Target, Crosshair, Map, Server, ChevronRight, Flame, ArrowUpRight, Radio, Fingerprint, Shield, Zap } from "lucide-react";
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
    { value: stats.players, label: "OPERADORES", icon: Target, num: "01" },
    { value: stats.weapons, label: "ARSENAL", icon: Crosshair, num: "02" },
    { value: stats.maps, label: "BATTLEZONES", icon: Map, num: "03" },
    { value: stats.uptime, label: "SERVIDORES", icon: Server, num: "04" },
  ];

  const tickerItems = [
    "ORIGIN · 2026",
    "ANTI-CHEAT v5.1",
    "NOVO MAPA · BLACKOUT",
    "TEMPORADA RANQUEADA",
    "PATCH SEMANAL",
    "LATÊNCIA ULTRA-BAIXA",
    "SIGNAL LOCKED",
  ];

  // Ember particles
  const embers = useMemo(() => {
    return Array.from({ length: 22 }).map((_, i) => ({
      left: `${(i * 4.7) % 100}%`,
      duration: 6 + ((i * 1.3) % 8),
      delay: (i * 0.4) % 8,
      size: 2 + (i % 3),
    }));
  }, []);

  return (
    <>
      <OriginHeader />

      {/* HERO — EDITORIAL DOSSIER */}
      <section id="home" className="relative min-h-screen pt-24 pb-16 overflow-hidden bg-background origin-grain">
        {/* Background layers */}
        <div className="absolute inset-0 z-0">
          {wallpaperType === "video" && wallpaperVideo ? (
            <video src={wallpaperVideo} autoPlay loop muted playsInline className="w-full h-full object-cover opacity-30" />
          ) : wallpaper ? (
            <img src={wallpaper} alt="Origin" className="w-full h-full object-cover opacity-30" />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-br from-background via-background/85 to-[hsl(20_15%_4%)]" />
          <div className="absolute inset-0 origin-grid opacity-25" />
          <div className="absolute inset-0 origin-diagonal opacity-40" />
          {/* Corner glows */}
          <div className="absolute top-[20%] left-[8%] w-[26rem] h-[26rem] bg-primary/25 blur-[130px] rounded-full" />
          <div className="absolute bottom-[10%] right-[6%] w-[30rem] h-[30rem] bg-primary/15 blur-[150px] rounded-full" />
          {/* Ember particles */}
          {embers.map((e, i) => (
            <span
              key={i}
              className="origin-ember"
              style={{
                left: e.left,
                width: `${e.size}px`,
                height: `${e.size}px`,
                animationDuration: `${e.duration}s`,
                animationDelay: `${e.delay}s`,
              }}
            />
          ))}
        </div>

        {/* Vertical side rails */}
        <div className="hidden xl:block absolute left-6 top-32 bottom-32 w-px bg-gradient-to-b from-transparent via-primary/40 to-transparent" />
        <div className="hidden xl:block absolute right-6 top-32 bottom-32 w-px bg-gradient-to-b from-transparent via-primary/40 to-transparent" />
        <div className="hidden xl:flex absolute left-2 top-1/2 -translate-y-1/2 origin-vertical text-primary/70">
          FILE · 001 / DOSSIER — ORIGIN
        </div>
        <div className="hidden xl:flex absolute right-2 top-1/2 -translate-y-1/2 origin-vertical text-primary/70">
          CLASSIFIED · OPS · LIVE FEED
        </div>

        <div className="container mx-auto px-4 relative z-10">
          {/* Section header row */}
          <div className="flex items-center gap-4 mb-8 md:mb-12">
            <span className="origin-numtag text-primary text-[10px]">SEC · 01 / 04</span>
            <div className="flex-1 origin-hairline" />
            <span className="origin-numtag text-muted-foreground text-[10px] hidden sm:inline">TAG · DOSSIER</span>
          </div>

          {/* ASYMMETRIC SPLIT */}
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* LEFT — 7 cols — Editorial copy */}
            <div className="lg:col-span-7 space-y-6">
              {/* Signal chip */}
              <div className="inline-flex items-center gap-3 px-4 py-2 bg-secondary/70 backdrop-blur border border-primary/40 origin-clip">
                <Radio className="w-3.5 h-3.5 text-primary animate-pulse" />
                <span className="origin-body text-[10px] tracking-[0.4em] uppercase text-primary font-bold">
                  Signal Locked · Broadcasting
                </span>
                <div className="w-1.5 h-1.5 bg-primary rounded-full origin-pulse-dot" />
              </div>

              {/* Massive stacked wordmark */}
              <div className="relative">
                <div className="absolute -top-6 -left-2 origin-display text-[9rem] md:text-[13rem] leading-[0.8] origin-outline-text select-none pointer-events-none opacity-40">
                  001
                </div>
                <div className="relative pt-8">
                  <h1 className="origin-display text-[3.5rem] md:text-[5.5rem] lg:text-[6.5rem] leading-[0.9] text-foreground">
                    ONDE
                  </h1>
                  <h1 className="origin-display text-[3.5rem] md:text-[5.5rem] lg:text-[6.5rem] leading-[0.9] flex items-baseline gap-3">
                    <span className="bg-gradient-to-r from-primary via-primary to-[hsl(24_100%_65%)] bg-clip-text text-transparent drop-shadow-[0_0_20px_hsl(var(--primary)/0.4)]">
                      TUDO
                    </span>
                    <span className="text-foreground">.</span>
                  </h1>
                  <h1 className="origin-display text-[3.5rem] md:text-[5.5rem] lg:text-[6.5rem] leading-[0.9] text-foreground">
                    COMEÇA
                  </h1>
                </div>
              </div>

              {/* Lead paragraph with drop-cap */}
              <div className="max-w-xl pl-4 border-l-2 border-primary/50">
                <p className="origin-body text-base md:text-lg text-muted-foreground leading-relaxed">
                  <span className="origin-display float-left text-5xl leading-none text-primary mr-2 mt-1">O</span>
                  perações táticas de próxima geração. Arsenal exclusivo, servidores dedicados e a comunidade mais leal da era.
                  <span className="text-foreground font-semibold"> Sua origem. Sua lenda.</span>
                </p>
              </div>

              {/* Field intel — small specs strip */}
              <div className="grid grid-cols-3 gap-0 border-y border-primary/25 py-3">
                {[
                  { k: "PROTOCOLO", v: "v5.1" },
                  { k: "REGIÃO", v: "BR-SUL" },
                  { k: "TICK RATE", v: "128Hz" },
                ].map((it, i) => (
                  <div key={i} className={`px-3 ${i > 0 ? "border-l border-primary/20" : ""}`}>
                    <div className="origin-numtag text-[9px]">{it.k}</div>
                    <div className="origin-display text-lg text-foreground mt-1">{it.v}</div>
                  </div>
                ))}
              </div>

              {/* CTAs */}
              <div className="flex flex-wrap gap-3 pt-2">
                <Button
                  size="lg"
                  onClick={scrollToDownload}
                  className="origin-display text-base bg-primary hover:bg-primary/90 text-primary-foreground rounded-none origin-clip px-7 py-6 shadow-[0_0_36px_hsl(var(--primary)/0.55)] hover:shadow-[0_0_60px_hsl(var(--primary)/0.9)] transition-all hover:scale-[1.02] gap-3 group"
                >
                  <Download className="w-4 h-4" />
                  INICIAR DEPLOY
                  <ArrowUpRight className="w-4 h-4 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                </Button>

                {trailerUrl && (
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() => setShowTrailer(true)}
                    className="origin-display text-base border-2 border-primary/40 bg-transparent text-foreground hover:bg-primary/10 hover:border-primary rounded-none px-7 py-6 gap-3"
                  >
                    <Play className="w-4 h-4" />
                    ASSISTIR BRIEFING
                  </Button>
                )}
              </div>

              {/* Signature line */}
              <div className="flex items-center gap-3 pt-2 origin-body text-[10px] uppercase tracking-[0.35em] text-muted-foreground">
                <Fingerprint className="w-3.5 h-3.5 text-primary" />
                <span>Autenticado · ORIGIN OPS DIVISION</span>
                <span className="text-primary">/</span>
                <span className="text-primary/80">weltom.protocol</span>
              </div>
            </div>

            {/* RIGHT — 5 cols — Framed dossier card */}
            <div className="lg:col-span-5 relative">
              {/* Frame */}
              <div className="relative origin-frame bg-gradient-to-br from-[hsl(20_18%_10%)] to-[hsl(20_15%_5%)] p-6 md:p-8 origin-clip origin-corner-brackets border border-primary/30">
                <div className="origin-scanline" />

                {/* Header row */}
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-primary rounded-full origin-pulse-dot" />
                    <span className="origin-numtag">DOSSIER · A</span>
                  </div>
                  <span className="origin-numtag text-muted-foreground">#OR-001</span>
                </div>

                {/* Emblem */}
                <div className="relative flex flex-col items-center text-center py-4">
                  <div className="absolute -inset-2 bg-primary/25 blur-[60px] rounded-full" />
                  <img
                    src={originIcon.url}
                    alt="ORIGIN emblem"
                    className="relative w-28 h-28 md:w-36 md:h-36 object-contain drop-shadow-[0_0_30px_hsl(var(--primary)/0.7)] origin-float"
                  />
                  <img
                    src={originWordmark.url}
                    alt="ORIGIN"
                    className="relative mt-4 max-w-[280px] w-full object-contain drop-shadow-[0_0_16px_hsl(var(--primary)/0.4)]"
                  />
                  <div className="flex items-center gap-2 mt-3">
                    <div className="h-px w-8 bg-primary" />
                    <span className="origin-body text-[10px] font-bold uppercase tracking-[0.5em] text-primary">
                      Elite Operations
                    </span>
                    <div className="h-px w-8 bg-primary" />
                  </div>
                </div>

                {/* Metric bars */}
                <div className="mt-6 space-y-3">
                  {[
                    { k: "PRECISÃO", v: 96, icon: Target },
                    { k: "REAÇÃO", v: 88, icon: Zap },
                    { k: "DEFESA", v: 92, icon: Shield },
                  ].map((m, i) => (
                    <div key={i}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <m.icon className="w-3 h-3 text-primary" />
                          <span className="origin-numtag text-[9px] text-foreground">{m.k}</span>
                        </div>
                        <span className="origin-display text-sm text-primary">{m.v}%</span>
                      </div>
                      <div className="h-1 bg-secondary border border-primary/20 relative overflow-hidden">
                        <div
                          className="absolute inset-y-0 left-0 origin-stripe"
                          style={{ width: `${m.v}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Footer stamp */}
                <div className="mt-6 pt-4 border-t border-primary/20 flex items-center justify-between origin-numtag text-[9px]">
                  <span className="text-primary">STAMP · CERTIFIED</span>
                  <span className="text-muted-foreground">BR · SUL · 128Hz</span>
                </div>
              </div>

              {/* Floating badges */}
              <div className="hidden md:flex absolute -left-6 top-8 flex-col items-center gap-1 px-2 py-3 bg-primary text-primary-foreground origin-clip">
                <Flame className="w-4 h-4" />
                <span className="origin-vertical text-[9px]">HOT · DROP</span>
              </div>
              <div className="hidden md:block absolute -bottom-4 right-6 px-4 py-2 bg-background border border-primary origin-clip">
                <span className="origin-display text-primary text-sm">2026 · LIVE</span>
              </div>
            </div>
          </div>

          {/* Stats bar */}
          <div className="mt-14 md:mt-20">
            <div className="flex items-center gap-4 mb-6">
              <span className="origin-numtag text-primary text-[10px]">SEC · 02 / 04</span>
              <div className="flex-1 origin-hairline" />
              <span className="origin-numtag text-muted-foreground text-[10px] hidden sm:inline">TAG · METRICS</span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-0 border border-primary/25 bg-card/40 backdrop-blur">
              {statItems.map((item, i) => (
                <div
                  key={i}
                  className={`relative p-5 md:p-6 group hover:bg-primary/5 transition-all ${i > 0 ? "md:border-l border-primary/20" : ""} ${i > 1 ? "border-t md:border-t-0" : ""} ${i === 1 ? "border-l border-primary/20" : ""} ${i === 3 ? "border-l border-primary/20" : ""}`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="origin-numtag text-primary/70 text-[9px]">{item.num} / 04</span>
                    <item.icon className="w-4 h-4 text-primary" />
                  </div>
                  <div className="origin-display text-4xl md:text-5xl text-foreground group-hover:text-primary transition-colors leading-none">
                    {item.value}
                  </div>
                  <div className="origin-body text-[10px] tracking-[0.35em] uppercase text-muted-foreground mt-2 font-bold">
                    {item.label}
                  </div>
                  <span className="absolute bottom-0 left-0 h-[2px] w-0 bg-primary group-hover:w-full transition-all duration-500" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* MARQUEE STRIP — dual layer opposing */}
      <section className="relative bg-primary border-y-2 border-primary overflow-hidden">
        <div className="whitespace-nowrap py-3 border-b border-primary-foreground/10">
          <div className="origin-ticker">
            {[...tickerItems, ...tickerItems].map((item, i) => (
              <span key={i} className="origin-display text-lg text-primary-foreground mx-8 inline-flex items-center gap-3">
                <span>◆</span>
                {item}
              </span>
            ))}
          </div>
        </div>
        <div className="whitespace-nowrap py-3 bg-[hsl(20_15%_5%)]">
          <div className="origin-ticker-reverse">
            {[...tickerItems, ...tickerItems].map((item, i) => (
              <span key={i} className="origin-display text-lg text-primary mx-8 inline-flex items-center gap-3">
                <span className="text-primary/60">/</span>
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* MANIFESTO SECTION */}
      <section className="relative py-20 md:py-28 bg-background overflow-hidden origin-grain">
        <div className="absolute inset-0 origin-grid opacity-10" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[40rem] h-[40rem] bg-primary/10 blur-[160px] rounded-full" />

        <div className="container mx-auto px-4 relative z-10">
          <div className="flex items-center gap-4 mb-10">
            <span className="origin-numtag text-primary text-[10px]">SEC · 03 / 04</span>
            <div className="flex-1 origin-hairline" />
            <span className="origin-numtag text-muted-foreground text-[10px] hidden sm:inline">TAG · MANIFESTO</span>
          </div>

          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-2 flex lg:flex-col items-start gap-3">
              <div className="origin-display text-6xl md:text-7xl origin-outline-text">03</div>
              <div className="hidden lg:block h-24 w-px bg-primary/40" />
            </div>
            <div className="lg:col-span-10">
              <p className="origin-display text-2xl md:text-4xl lg:text-5xl leading-[1.1] text-foreground max-w-4xl">
                Não seguimos meta. <span className="text-primary">Nós a definimos.</span> Cada tiro, cada mapa, cada patch — moldado pela comunidade que
                <span className="italic text-primary/90"> não aceita o segundo lugar.</span>
              </p>
              <div className="mt-8 flex items-center gap-4">
                <div className="origin-stripe h-2 w-24" />
                <span className="origin-numtag text-muted-foreground">ORIGIN · DOCTRINE / 2026</span>
              </div>
            </div>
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
