import { Download, Play, Target, Crosshair, Map, Server, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import heroImage from "@/assets/warface-hero.jpg";
import partnerLogo from "@/assets/partner-logo.png";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/contexts/ThemeContext";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";

const HeroSection = () => {
  const [wallpaper, setWallpaper] = useState<string>(heroImage);
  const [wallpaperType, setWallpaperType] = useState<string>("image");
  const [wallpaperVideo, setWallpaperVideo] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [trailerUrl, setTrailerUrl] = useState<string>("");
  const [showTrailer, setShowTrailer] = useState(false);
  const [stats, setStats] = useState({
    players: "1.450+",
    weapons: "4.500+",
    maps: "50+",
    uptime: "24/7"
  });
  const [partnerEnabled, setPartnerEnabled] = useState(false);
  const [partnerUrl, setPartnerUrl] = useState("");
  const { theme } = useTheme();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const isFuturista = theme === "futurista";

  useEffect(() => {
    const fetchSettings = async () => {
      const { data } = await supabase
        .from("site_settings")
        .select("key, value");
      
      if (data) {
        data.forEach(item => {
          if (item.key === "hero_wallpaper" && item.value) setWallpaper(item.value);
          if (item.key === "hero_wallpaper_type" && item.value) setWallpaperType(item.value);
          if (item.key === "hero_wallpaper_video" && item.value) setWallpaperVideo(item.value);
          if (item.key === "trailer_url" && item.value) setTrailerUrl(item.value);
          if (item.key === "stat_players") setStats(s => ({ ...s, players: item.value }));
          if (item.key === "stat_battles") setStats(s => ({ ...s, weapons: item.value }));
          if (item.key === "stat_years") setStats(s => ({ ...s, maps: item.value }));
          if (item.key === "partner_enabled") setPartnerEnabled(item.value === "true");
          if (item.key === "partner_url") setPartnerUrl(item.value);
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
    { value: stats.players, label: t("hero.active_players"), icon: Target },
    { value: stats.weapons, label: t("hero.unique_weapons"), icon: Crosshair },
    { value: stats.maps, label: t("hero.epic_maps"), icon: Map },
    { value: stats.uptime, label: t("hero.servers_online"), icon: Server },
  ];

  return (
    <section
      id="home"
      className={`relative min-h-screen flex items-center overflow-hidden pt-20 ${
        isFuturista ? "hex-pattern" : ""
      }`}
    >
      {/* Background */}
      {wallpaperType === "video" && wallpaperVideo ? (
        <div className={`absolute inset-0 transition-opacity duration-300 ${loading ? 'opacity-0' : 'opacity-100'}`}>
          {wallpaperVideo.endsWith(".gif") ? (
            <img src={wallpaperVideo} alt="" className="absolute inset-0 w-full h-full object-cover" />
          ) : (
            <video
              src={wallpaperVideo}
              className="absolute inset-0 w-full h-full object-cover"
              autoPlay loop muted playsInline
              style={{ imageRendering: "auto", WebkitBackfaceVisibility: "hidden" }}
              preload="auto"
            />
          )}
          <div className={`absolute inset-0 ${
            isFuturista 
              ? "bg-gradient-to-r from-background via-background/90 to-transparent" 
              : "bg-gradient-to-r from-background via-background/80 to-background/40"
          }`} />
          <div className={`absolute inset-0 ${
            isFuturista
              ? "bg-gradient-to-t from-background via-transparent to-background/80"
              : "bg-gradient-to-t from-background via-transparent to-background/50"
          }`} />
        </div>
      ) : (
        <div
          className={`absolute inset-0 bg-cover bg-center bg-no-repeat transition-opacity duration-300 ${loading ? 'opacity-0' : 'opacity-100'}`}
          style={{ backgroundImage: `url(${wallpaper})` }}
        >
          <div className={`absolute inset-0 ${
            isFuturista 
              ? "bg-gradient-to-r from-background via-background/90 to-transparent" 
              : "bg-gradient-to-r from-background via-background/80 to-background/40"
          }`} />
          <div className={`absolute inset-0 ${
            isFuturista
              ? "bg-gradient-to-t from-background via-transparent to-background/80"
              : "bg-gradient-to-t from-background via-transparent to-background/50"
          }`} />
        </div>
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
            {isFuturista && (
              <div className="flex items-center gap-2 mb-4">
                <Target className="w-5 h-5 text-primary animate-pulse" />
                <span className="text-sm text-primary font-medium tracking-widest uppercase">{t("hero.intense_combat")}</span>
              </div>
            )}
            
            <h1 className={`text-5xl md:text-7xl lg:text-8xl font-black leading-none mb-6 ${
              isFuturista ? "tracking-tighter" : ""
            }`}>
              <span 
                className={`inline-block ${
                  isFuturista ? "text-white animate-text-flicker" : "text-white italic"
                }`}
                style={{ 
                  animation: !isFuturista 
                    ? "warfaceSlide 0.7s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards, warfaceGlow 4s ease-in-out 0.7s infinite" 
                    : undefined
                }}
              >
                OBERON
              </span>
              <br />
              <span 
                className={`text-primary inline-block ${
                  isFuturista ? "tactical-text" : "oberon-shine"
                }`}
                style={{ 
                  animation: !isFuturista 
                    ? "oberonReveal 1s cubic-bezier(0.4, 0, 0.2, 1) 0.4s forwards" 
                    : undefined,
                  opacity: !isFuturista ? 0 : 1
                }}
              >
                PROJECT
              </span>
            </h1>

            {/* Partnership Badge */}
            {partnerEnabled && (
              <div className="flex items-center gap-3 mb-4 animate-[fadeInUp_0.8s_ease-out_0.35s_both]">
                <span className="text-sm text-muted-foreground font-medium uppercase tracking-wider">Em parceria com</span>
                <a 
                  href={partnerUrl || "#"} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-primary/30 bg-background/40 backdrop-blur-sm hover:bg-primary/10 hover:border-primary/60 transition-all duration-300 group"
                >
                  <img src={partnerLogo} alt="Fãs de Warface" className="h-10 md:h-12 w-auto" />
                  <ExternalLink className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
                </a>
              </div>
            )}
            
            <p className={`text-lg md:text-xl mb-8 max-w-lg animate-[fadeInUp_0.8s_ease-out_0.4s_both] ${
              isFuturista ? "text-foreground/80" : "text-muted-foreground"
            }`}>
              {isFuturista ? t("hero.desc_futurista") : t("hero.desc_default")}
            </p>

            <div className="flex flex-col sm:flex-row gap-4 animate-[fadeInUp_0.8s_ease-out_0.6s_both]">
              <Button
                size="lg"
                className={`font-bold text-lg px-8 py-6 gap-2 group relative overflow-hidden transition-all duration-300 hover:scale-105 active:scale-95 ${
                  isFuturista 
                    ? "bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_0_20px_hsl(var(--primary)/0.5)] hover:shadow-[0_0_35px_hsl(var(--primary)/0.7)] animate-btn-glow" 
                    : "bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_0_20px_hsl(var(--primary)/0.6)] hover:shadow-[0_0_35px_hsl(var(--primary)/0.8)]"
                }`}
                style={{
                  animation: !isFuturista ? "buttonPulse 2.5s ease-in-out infinite" : undefined
                }}
                onClick={scrollToDownload}
              >
                <span 
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: "linear-gradient(90deg, transparent 0%, transparent 30%, rgba(255,255,255,0.4) 50%, transparent 70%, transparent 100%)",
                    animation: "buttonLightStripe 3s ease-in-out infinite",
                    animationDelay: "1s"
                  }}
                />
                <Download className="w-5 h-5 relative z-10 transition-all duration-300 group-hover:scale-110 group-hover:-translate-y-0.5" />
                <span className="relative z-10">{t("hero.enlist")}</span>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className={`font-bold text-lg px-8 py-6 gap-2 group relative overflow-hidden transition-all duration-300 hover:scale-105 active:scale-95 ${
                  isFuturista 
                    ? "border-primary/50 bg-primary/10 hover:bg-primary/20 text-white hover:border-primary hover:shadow-[0_0_30px_hsl(var(--primary)/0.4)]" 
                    : "border-white/40 bg-white/5 hover:bg-white/15 text-white hover:border-primary/70 hover:shadow-[0_0_25px_hsl(var(--primary)/0.4)]"
                }`}
                onClick={() => setShowTrailer(true)}
                disabled={!trailerUrl}
              >
                <span className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                <Play className="w-5 h-5 transition-all duration-300 group-hover:scale-125 group-hover:text-primary" />
                <span className="relative">{t("hero.trailer")}</span>
              </Button>
            </div>
          </div>

          {/* Right Stats Panel */}
          <div className="animate-fade-in" style={{ animationDelay: "0.2s" }}>
            <div className={`relative p-6 ${
              isFuturista 
                ? "border border-primary/30 bg-background/60 backdrop-blur-xl rounded-2xl neon-box" 
                : "border border-primary/50 bg-background/60 backdrop-blur-sm"
            }`}>
              {!isFuturista && (
                <>
                  <div className="absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2 border-primary" />
                  <div className="absolute -top-1 -right-1 w-4 h-4 border-t-2 border-r-2 border-primary" />
                  <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-2 border-l-2 border-primary" />
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 border-primary" />
                </>
              )}
              
              <div className={`text-xs font-mono mb-6 tracking-wider ${
                isFuturista ? "text-secondary" : "text-primary"
              }`}>
                {isFuturista ? t("hero.stats_title_futurista") : t("hero.stats_title_default")}
              </div>
              
              <div className="grid grid-cols-2 gap-6">
                {statItems.map((stat, index) => (
                  <div
                    key={stat.label}
                    className={`relative group cursor-default ${
                      isFuturista 
                        ? "p-3 rounded-lg bg-background/50 border border-primary/20 hover:border-primary/50 transition-all duration-300 hover:bg-primary/10 hover:scale-105" 
                        : "p-3 rounded-lg border border-transparent hover:border-primary/30 hover:bg-primary/5 transition-all duration-300 hover:scale-105"
                    }`}
                    style={{ animation: `fadeInUp 0.6s ease-out ${0.4 + index * 0.15}s both` }}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div 
                          className={`text-3xl md:text-4xl font-black mb-1 transition-all duration-300 group-hover:scale-110 origin-left ${
                            isFuturista ? "text-shimmer" : "text-primary"
                          }`}
                          style={{ animation: `countUp 1s ease-out ${0.6 + index * 0.15}s both` }}
                        >
                          {stat.value}
                        </div>
                        <div className={`text-xs tracking-wider transition-colors duration-300 ${
                          isFuturista 
                            ? "text-foreground/60 group-hover:text-secondary" 
                            : "text-muted-foreground group-hover:text-primary"
                        }`}>
                          {stat.label}
                        </div>
                      </div>
                      <div className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all duration-300 group-hover:scale-110 ${
                        isFuturista 
                          ? "border-secondary/50 bg-secondary/10 group-hover:bg-secondary/20 group-hover:border-secondary group-hover:shadow-[0_0_15px_hsl(var(--secondary)/0.5)]" 
                          : "border-primary/30 group-hover:border-primary group-hover:bg-primary/10 group-hover:shadow-[0_0_15px_hsl(var(--primary)/0.4)]"
                      }`}>
                        <stat.icon className={`w-5 h-5 transition-all duration-300 group-hover:scale-110 ${
                          isFuturista ? "text-secondary" : "text-primary/60 group-hover:text-primary"
                        }`} />
                      </div>
                    </div>
                    <div className={`absolute inset-0 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none ${
                      isFuturista 
                        ? "bg-gradient-to-br from-primary/10 via-transparent to-secondary/10" 
                        : "bg-gradient-to-br from-primary/5 via-transparent to-primary/10"
                    }`} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <Dialog open={showTrailer} onOpenChange={setShowTrailer}>
        <DialogContent className={`sm:max-w-4xl p-0 overflow-hidden ${
          isFuturista ? "bg-background border-primary/30" : "bg-black border-primary/50"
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
