import { useState, useEffect } from "react";
import { Play, Download, Crown, Sword, Gift, Newspaper, UsersRound, Instagram, MessageCircle, Send, Youtube, ChevronRight } from "lucide-react";
import * as LucideIcons from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import originIcon from "@/assets/origin-icon.png.asset.json";
import originWordmark from "@/assets/origin-wordmark.png.asset.json";
import OriginHeader from "./OriginHeader";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import NewsSection from "@/components/NewsSection";
import UpdatesSection from "@/components/UpdatesSection";
import DownloadSection from "@/components/DownloadSection";
import CommunitySection from "@/components/CommunitySection";
import FaqSection from "@/components/FaqSection";
import YouTubeSection from "@/components/YouTubeSection";

interface CommunityLink {
  id: string;
  name: string;
  url: string;
  icon: string;
}

const OriginLayout = () => {
  const [wallpaper, setWallpaper] = useState<string>("");
  const [wallpaperType, setWallpaperType] = useState<string>("image");
  const [wallpaperVideo, setWallpaperVideo] = useState<string>("");
  const [trailerUrl, setTrailerUrl] = useState<string>("");
  const [showTrailer, setShowTrailer] = useState(false);
  const [socialLinks, setSocialLinks] = useState<CommunityLink[]>([]);

  useEffect(() => {
    const fetchSettings = async () => {
      const { data } = await supabase.from("site_settings").select("key, value");
      data?.forEach((item) => {
        if (item.key === "hero_wallpaper" && item.value) setWallpaper(item.value);
        if (item.key === "hero_wallpaper_type" && item.value) setWallpaperType(item.value);
        if (item.key === "hero_wallpaper_video" && item.value) setWallpaperVideo(item.value);
        if (item.key === "trailer_url" && item.value) setTrailerUrl(item.value);
      });
      const { data: links } = await supabase
        .from("community_links")
        .select("id, name, url, icon")
        .order("order_index", { ascending: true });
      if (links) setSocialLinks(links as CommunityLink[]);
    };
    fetchSettings();
  }, []);

  const getEmbedUrl = (url: string) => {
    if (!url) return "";
    const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/);
    return match ? `https://www.youtube.com/embed/${match[1]}?autoplay=1` : url;
  };

  const getIcon = (name: string) => (LucideIcons as any)[name] || LucideIcons.Link;

  // Site categories rendered as Warzone-style orange platform buttons
  const categoryButtons = [
    { label: "LOJA", to: "/shop", icon: Crown },
    { label: "ARMAS", to: "/weapons", icon: Sword },
    { label: "SORTEIOS", to: "/sorteios", icon: Gift },
    { label: "NOTÍCIAS", scroll: "news", icon: Newspaper },
    { label: "COMUNIDADE", scroll: "community", icon: UsersRound },
  ];

  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <>
      <OriginHeader />

      {/* HERO — Warzone style */}
      <section id="home" className="relative min-h-screen flex flex-col justify-end bg-background overflow-hidden">
        {/* Background media */}
        <div className="absolute inset-0 z-0">
          {wallpaperType === "video" && wallpaperVideo ? (
            <video
              src={wallpaperVideo}
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover"
            />
          ) : wallpaper ? (
            <img src={wallpaper} alt="Origin" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[hsl(20_25%_10%)] via-background to-[hsl(20_15%_4%)]" />
          )}
          {/* Dark overlays — Warzone style */}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-background/30" />
          <div className="absolute inset-0 bg-gradient-to-r from-background/80 via-transparent to-background/80" />
          <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-background to-transparent" />
        </div>

        {/* Ambient glow */}
        <div className="absolute inset-x-0 bottom-0 h-[60%] pointer-events-none z-0">
          <div className="absolute left-1/2 -translate-x-1/2 bottom-0 w-[80%] h-full bg-primary/10 blur-[120px] rounded-full" />
        </div>

        {/* Content */}
        <div className="relative z-10 container mx-auto px-4 pb-10 md:pb-14 pt-32">
          {/* Emblem + wordmark */}
          <div className="flex flex-col items-center text-center">
            <img
              src={originIcon.url}
              alt="ORIGIN emblem"
              className="w-24 md:w-32 lg:w-40 h-auto object-contain drop-shadow-[0_0_40px_hsl(var(--primary)/0.75)] mb-4 md:mb-6 animate-fade-in"
            />
            <img
              src={originWordmark.url}
              alt="ORIGIN"
              className="max-w-[90vw] md:max-w-[640px] lg:max-w-[760px] w-full h-auto object-contain drop-shadow-[0_0_30px_hsl(var(--primary)/0.55)]"
            />

            {/* Subtitle bar */}
            <div className="flex items-center gap-4 mt-6 mb-8">
              <span className="h-px w-10 md:w-16 bg-primary" />
              <p className="origin-display text-lg md:text-2xl tracking-[0.35em] text-foreground">
                JOGUE GRÁTIS AGORA
              </p>
              <span className="h-px w-10 md:w-16 bg-primary" />
            </div>

            {/* Warzone-style orange buttons row */}
            <div className="w-full max-w-5xl grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {categoryButtons.map((b) => {
                const Icon = b.icon;
                const inner = (
                  <div className="group flex items-center justify-center gap-2 md:gap-3 h-12 md:h-14 bg-primary hover:bg-[hsl(24_100%_60%)] text-primary-foreground origin-display text-sm md:text-base tracking-[0.2em] shadow-[0_6px_0_hsl(20_60%_25%)] hover:shadow-[0_4px_0_hsl(20_60%_25%)] hover:translate-y-[2px] transition-all">
                    <Icon className="w-4 h-4 md:w-5 md:h-5" />
                    <span>{b.label}</span>
                  </div>
                );
                return b.to ? (
                  <Link key={b.label} to={b.to}>{inner}</Link>
                ) : (
                  <button key={b.label} onClick={() => scrollTo(b.scroll!)} className="w-full">
                    {inner}
                  </button>
                );
              })}
            </div>

            {/* Secondary actions: Download + Trailer */}
            <div className="flex flex-wrap items-center justify-center gap-4 mt-6">
              <button
                onClick={() => scrollTo("download")}
                className="flex items-center gap-2 origin-body text-[12px] md:text-sm uppercase tracking-[0.3em] font-bold text-foreground hover:text-primary transition-colors"
              >
                <Download className="w-4 h-4" />
                BAIXAR CLIENTE
                <ChevronRight className="w-4 h-4" />
              </button>
              {trailerUrl && (
                <>
                  <span className="h-4 w-px bg-foreground/30" />
                  <button
                    onClick={() => setShowTrailer(true)}
                    className="flex items-center gap-2 origin-body text-[12px] md:text-sm uppercase tracking-[0.3em] font-bold text-foreground hover:text-primary transition-colors"
                  >
                    <Play className="w-4 h-4" />
                    ASSISTIR TRAILER
                  </button>
                </>
              )}
            </div>

            {/* Social icons */}
            {socialLinks.length > 0 && (
              <div className="flex items-center gap-3 mt-8">
                <span className="origin-body text-[10px] uppercase tracking-[0.4em] text-muted-foreground mr-2">SIGA</span>
                {socialLinks.slice(0, 6).map((s) => {
                  const Icon = getIcon(s.icon);
                  return (
                    <a
                      key={s.id}
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={s.name}
                      className="w-10 h-10 flex items-center justify-center border border-primary/40 bg-background/60 hover:bg-primary hover:border-primary text-foreground hover:text-primary-foreground transition-all"
                    >
                      <Icon className="w-4 h-4" />
                    </a>
                  );
                })}
                {/* Fallback social if none configured */}
                {socialLinks.length === 0 && (
                  <>
                    <a href="#" className="w-10 h-10 flex items-center justify-center border border-primary/40 bg-background/60 hover:bg-primary hover:text-primary-foreground transition-all"><Instagram className="w-4 h-4" /></a>
                    <a href="#" className="w-10 h-10 flex items-center justify-center border border-primary/40 bg-background/60 hover:bg-primary hover:text-primary-foreground transition-all"><MessageCircle className="w-4 h-4" /></a>
                    <a href="#" className="w-10 h-10 flex items-center justify-center border border-primary/40 bg-background/60 hover:bg-primary hover:text-primary-foreground transition-all"><Send className="w-4 h-4" /></a>
                    <a href="#" className="w-10 h-10 flex items-center justify-center border border-primary/40 bg-background/60 hover:bg-primary hover:text-primary-foreground transition-all"><Youtube className="w-4 h-4" /></a>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Bottom orange stripe accent */}
        <div className="relative z-10 h-1 bg-gradient-to-r from-transparent via-primary to-transparent" />
      </section>

      {/* Content sections */}
      <NewsSection />
      <YouTubeSection />
      <UpdatesSection />
      <DownloadSection />
      <CommunitySection />
      <FaqSection />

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
