import { useState, useEffect } from "react";
import { Menu, X, Download, Shield, LogOut, User, Ban, Crown, Sword, Users, Trophy, Gift, Wifi, Target, Crosshair, Map, Server, Play, Home, Newspaper, Bell, UsersRound, Star, ChevronRight, Radio } from "lucide-react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useOnlinePresence } from "@/hooks/useOnlinePresence";
import OnlineUsersModal from "@/components/OnlineUsersModal";
import warfaceLogo from "@/assets/warface-logo.png";
import heroImage from "@/assets/warface-hero.jpg";
import { useLanguage } from "@/contexts/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import ProfileMenu from "@/components/ProfileMenu";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const CombatV2Layout = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [serverStatus, setServerStatus] = useState<"online" | "offline">("online");
  const [showOnlineModal, setShowOnlineModal] = useState(false);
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

  const { user, isAdmin, signOut } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const onlineCount = useOnlinePresence();
  const isHomePage = location.pathname === "/";

  useEffect(() => {
    const fetchSettings = async () => {
      const { data } = await supabase
        .from("site_settings")
        .select("key, value");

      if (data) {
        data.forEach(item => {
          if (item.key === "server_status") setServerStatus(item.value as "online" | "offline");
          if (item.key === "hero_wallpaper" && item.value) setWallpaper(item.value);
          if (item.key === "hero_wallpaper_type" && item.value) setWallpaperType(item.value);
          if (item.key === "hero_wallpaper_video" && item.value) setWallpaperVideo(item.value);
          if (item.key === "trailer_url" && item.value) setTrailerUrl(item.value);
          if (item.key === "stat_players") setStats(s => ({ ...s, players: item.value }));
          if (item.key === "stat_battles") setStats(s => ({ ...s, weapons: item.value }));
          if (item.key === "stat_years") setStats(s => ({ ...s, maps: item.value }));
        });
      }
      setLoading(false);
    };
    fetchSettings();

    const channel = supabase
      .channel('combat-v2-settings')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_settings' }, (payload: any) => {
        if (payload.new?.key === "server_status") setServerStatus(payload.new.value as "online" | "offline");
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const handleNavClick = (id: string) => {
    if (isHomePage) {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    } else {
      navigate(`/#${id}`);
    }
    setIsMenuOpen(false);
  };

  const scrollToDownload = () => {
    document.getElementById("download")?.scrollIntoView({ behavior: "smooth" });
  };

  const getEmbedUrl = (url: string) => {
    if (!url) return "";
    const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/);
    return match ? `https://www.youtube.com/embed/${match[1]}?autoplay=1` : url;
  };

  const navLinks = [
    { id: "home", label: t("nav.home"), icon: Home },
    { id: "download", label: t("nav.download"), icon: Download },
    { id: "news", label: t("nav.news"), icon: Newspaper },
    { id: "updates", label: t("nav.updates"), icon: Bell },
    { id: "community", label: t("nav.community"), icon: UsersRound },
  ];

  const pageLinks = [
    { to: "/shop", label: t("nav.shop"), icon: Crown },
    { to: "/bans", label: t("nav.bans"), icon: Ban },
    { to: "/weapons", label: t("nav.weapons"), icon: Sword },
    { to: "/sorteios", label: t("nav.raffles"), icon: Gift },
  ];

  const statItems = [
    { value: stats.players, label: t("hero.active_players"), icon: Target },
    { value: stats.weapons, label: t("hero.unique_weapons"), icon: Crosshair },
    { value: stats.maps, label: t("hero.epic_maps"), icon: Map },
    { value: stats.uptime, label: t("hero.servers_online"), icon: Server },
  ];

  return (
    <>
      {/* ===== HEADER V2 - Glassmorphism Tactical ===== */}
      <header className="fixed top-0 left-0 right-0 z-50">
        {/* Top accent line */}
        <div className="h-[2px] bg-gradient-to-r from-transparent via-primary to-transparent" />
        
        <nav className="bg-background/70 backdrop-blur-2xl border-b border-primary/10">
          <div className="container mx-auto px-4 py-2.5">
            <div className="flex items-center justify-between">
              
              {/* Logo - Enhanced */}
              <Link to="/" className="flex items-center gap-3 group relative">
                <div className="relative">
                  <div className="absolute -inset-2 bg-primary/20 rounded-full blur-xl opacity-0 group-hover:opacity-100 transition-all duration-500" />
                  <div className="relative w-10 h-10 flex items-center justify-center">
                    <img 
                      src={warfaceLogo} 
                      alt="Oberon Project Logo" 
                      className="w-9 h-9 transition-all duration-500 group-hover:scale-110 group-hover:drop-shadow-[0_0_12px_hsl(var(--primary)/0.8)]"
                    />
                  </div>
                </div>
                <div className="flex flex-col">
                  <span className="text-2xl font-black tracking-tight text-white font-teko uppercase group-hover:text-primary transition-colors duration-300 leading-none" style={{ letterSpacing: "0.05em" }}>
                    OBERON
                  </span>
                  <span className="text-[10px] font-bold tracking-[0.3em] text-primary font-space uppercase -mt-0.5">
                    PROJECT
                  </span>
                </div>
              </Link>

              {/* Center Navigation - Desktop */}
              <div className="hidden lg:flex items-center gap-0.5">
                {navLinks.map((link) => (
                  <button
                    key={link.id}
                    onClick={() => handleNavClick(link.id)}
                    className="relative px-4 py-2 text-sm font-medium font-space text-muted-foreground hover:text-white transition-all duration-300 group"
                  >
                    <span className="relative z-10">{link.label}</span>
                    <span className="absolute inset-x-2 bottom-0 h-[2px] bg-primary scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-center" />
                  </button>
                ))}
                {pageLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="relative px-4 py-2 text-sm font-medium font-space text-muted-foreground hover:text-white transition-all duration-300 group"
                  >
                    <span className="relative z-10">{link.label}</span>
                    <span className="absolute inset-x-2 bottom-0 h-[2px] bg-primary scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-center" />
                  </Link>
                ))}
              </div>

              {/* Right Actions */}
              <div className="flex items-center gap-3">
                {/* Server Status Pill - Desktop */}
                <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-card/60 border border-primary/15">
                  <div className={`w-2 h-2 rounded-full ${serverStatus === "online" ? "bg-green-500 shadow-[0_0_8px_#22c55e]" : "bg-red-500"}`} />
                  <span className="text-xs font-medium font-space text-muted-foreground">
                    {serverStatus === "online" ? t("nav.online") : t("nav.offline")}
                  </span>
                </div>

                {/* Online Count */}
                <button
                  onClick={() => setShowOnlineModal(true)}
                  className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card/60 border border-primary/15 hover:border-primary/40 hover:bg-primary/5 transition-all duration-300"
                >
                  <Radio className="w-3.5 h-3.5 text-primary animate-pulse" />
                  <span className="text-xs font-bold font-space text-primary">{onlineCount}</span>
                </button>

                <LanguageSwitcher />

                {/* Download CTA */}
                <Button
                  size="sm"
                  onClick={scrollToDownload}
                  className="hidden lg:flex gap-1.5 font-bold font-space bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_0_20px_hsl(var(--primary)/0.3)] hover:shadow-[0_0_30px_hsl(var(--primary)/0.5)] transition-all duration-300 hover:scale-105"
                >
                  <Download className="w-4 h-4" />
                  {t("nav.download_btn")}
                </Button>

                {/* User */}
                <div className="hidden lg:block">
                  {user ? <ProfileMenu /> : (
                    <Button size="sm" variant="ghost" onClick={() => navigate("/auth")} className="gap-1.5 font-space text-muted-foreground hover:text-white">
                      <User className="w-4 h-4" />
                      {t("nav.login")}
                    </Button>
                  )}
                </div>

                {/* Mobile Menu */}
                <button
                  className="lg:hidden w-10 h-10 flex items-center justify-center rounded-lg bg-card/60 border border-primary/20 hover:border-primary/40 transition-all"
                  onClick={() => setIsMenuOpen(!isMenuOpen)}
                >
                  <div className="relative w-5 h-4 flex flex-col justify-between">
                    <span className={`block h-0.5 bg-primary rounded-full transition-all duration-300 ${isMenuOpen ? "rotate-45 translate-y-[7px]" : ""}`} />
                    <span className={`block h-0.5 bg-primary rounded-full transition-all duration-300 ${isMenuOpen ? "opacity-0 scale-0" : ""}`} />
                    <span className={`block h-0.5 bg-primary rounded-full transition-all duration-300 ${isMenuOpen ? "-rotate-45 -translate-y-[7px]" : ""}`} />
                  </div>
                </button>
              </div>
            </div>
          </div>
        </nav>

        {/* Mobile Menu Dropdown */}
        <div className={`absolute top-full left-0 right-0 bg-background/95 backdrop-blur-2xl border-b border-primary/10 transition-all duration-500 overflow-hidden ${
          isMenuOpen ? "max-h-[80vh] opacity-100" : "max-h-0 opacity-0"
        }`}>
          <div className="container mx-auto px-4 py-6 space-y-4">
            {/* Server + Online - Mobile */}
            <div className="flex gap-3 md:hidden">
              <div className="flex-1 flex items-center gap-2 px-4 py-3 rounded-xl bg-card/50 border border-primary/10">
                <div className={`w-2.5 h-2.5 rounded-full ${serverStatus === "online" ? "bg-green-500 animate-pulse" : "bg-red-500"}`} />
                <span className="text-sm font-space">{serverStatus === "online" ? "Online" : "Offline"}</span>
              </div>
              <button
                onClick={() => { setShowOnlineModal(true); setIsMenuOpen(false); }}
                className="flex items-center gap-2 px-4 py-3 rounded-xl bg-card/50 border border-primary/10 hover:bg-primary/5"
              >
                <Radio className="w-4 h-4 text-primary" />
                <span className="text-sm font-bold text-primary font-space">{onlineCount}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {navLinks.map((link) => (
                <button
                  key={link.id}
                  onClick={() => handleNavClick(link.id)}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-space text-muted-foreground hover:text-white hover:bg-primary/10 transition-all"
                >
                  <link.icon className="w-4 h-4 text-primary" />
                  {link.label}
                </button>
              ))}
              {pageLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-space text-muted-foreground hover:text-white hover:bg-primary/10 transition-all"
                >
                  <link.icon className="w-4 h-4 text-primary" />
                  {link.label}
                </Link>
              ))}
            </div>

            {/* Mobile Auth */}
            <div className="pt-3 border-t border-primary/10 flex gap-3">
              <Button size="sm" onClick={() => { scrollToDownload(); setIsMenuOpen(false); }} className="flex-1 gap-2 font-space bg-primary hover:bg-primary/90 shadow-glow">
                <Download className="w-4 h-4" />
                Download
              </Button>
              {user ? (
                <>
                  {isAdmin && (
                    <Button size="sm" variant="outline" onClick={() => { navigate("/admin"); setIsMenuOpen(false); }} className="gap-1.5">
                      <Shield className="w-4 h-4" />
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => { signOut(); setIsMenuOpen(false); }} className="gap-1.5">
                    <LogOut className="w-4 h-4" />
                  </Button>
                </>
              ) : (
                <Button size="sm" variant="ghost" onClick={() => { navigate("/auth"); setIsMenuOpen(false); }} className="gap-1.5 font-space">
                  <User className="w-4 h-4" />
                  {t("nav.login")}
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ===== HERO SECTION V2 ===== */}
      <section className="relative min-h-screen flex items-center pt-16 overflow-hidden">
        {/* Background */}
        {wallpaperType === "video" && wallpaperVideo ? (
          <div className={`absolute inset-0 transition-opacity duration-500 ${loading ? 'opacity-0' : 'opacity-100'}`}>
            {wallpaperVideo.endsWith(".gif") ? (
              <img src={wallpaperVideo} alt="" className="absolute inset-0 w-full h-full object-cover" />
            ) : (
              <video src={wallpaperVideo} className="absolute inset-0 w-full h-full object-cover" autoPlay loop muted playsInline preload="auto" style={{ imageRendering: "auto", WebkitBackfaceVisibility: "hidden" }} />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-background via-background/85 to-background/30" />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/60" />
            {/* Tactical overlay pattern */}
            <div className="absolute inset-0 opacity-[0.03]" style={{
              backgroundImage: `repeating-linear-gradient(0deg, transparent, transparent 2px, hsl(0 90% 50% / 0.15) 2px, hsl(0 90% 50% / 0.15) 4px)`
            }} />
          </div>
        ) : (
          <div className={`absolute inset-0 bg-cover bg-center transition-opacity duration-500 ${loading ? 'opacity-0' : 'opacity-100'}`}
            style={{ backgroundImage: `url(${wallpaper})` }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-background via-background/85 to-background/30" />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/60" />
            <div className="absolute inset-0 opacity-[0.03]" style={{
              backgroundImage: `repeating-linear-gradient(0deg, transparent, transparent 2px, hsl(0 90% 50% / 0.15) 2px, hsl(0 90% 50% / 0.15) 4px)`
            }} />
          </div>
        )}

        {/* Decorative glows */}
        <div className="absolute top-1/3 -left-32 w-96 h-96 bg-primary/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/4 right-0 w-72 h-72 bg-primary/8 rounded-full blur-[100px]" />

        <div className="relative z-10 container mx-auto px-4">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            {/* Left Content - 7 cols */}
            <div className="lg:col-span-7 space-y-8">
              {/* Tag */}
              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-lg bg-primary/8 border border-primary/20 animate-fade-in">
                <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                <span className="text-xs font-bold font-space tracking-[0.2em] text-primary uppercase">
                  FPS Tático V2
                </span>
              </div>

              {/* Title */}
              <div className="animate-fade-in" style={{ animationDelay: "0.1s" }}>
                <h1 className="font-teko uppercase leading-[0.85]">
                  <span 
                    className="block text-7xl md:text-8xl lg:text-[7rem] font-bold text-white"
                    style={{ 
                      animation: "warfaceSlide 0.7s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards",
                      textShadow: "0 0 60px hsl(0 90% 50% / 0.15)"
                    }}
                  >
                    OBERON
                  </span>
                  <span 
                    className="block text-5xl md:text-6xl lg:text-7xl font-bold combat-v2-title-accent"
                    style={{ 
                      animation: "oberonReveal 1s cubic-bezier(0.4, 0, 0.2, 1) 0.4s forwards",
                      opacity: 0 
                    }}
                  >
                    PROJECT
                  </span>
                </h1>
              </div>

              {/* Description */}
              <p className="text-base md:text-lg text-muted-foreground max-w-lg font-space animate-fade-in leading-relaxed" style={{ animationDelay: "0.3s" }}>
                {t("hero.desc_default")}
              </p>

              {/* CTAs */}
              <div className="flex flex-col sm:flex-row gap-4 animate-fade-in" style={{ animationDelay: "0.5s" }}>
                <Button
                  size="lg"
                  className="group relative overflow-hidden bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-lg px-8 py-6 gap-3 font-space transition-all duration-300 hover:scale-105 combat-v2-btn-glow"
                  onClick={scrollToDownload}
                >
                  <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                  <Download className="w-5 h-5 relative z-10 group-hover:scale-110 transition-transform" />
                  <span className="relative z-10">{t("hero.enlist")}</span>
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="group border-primary/30 bg-primary/5 hover:bg-primary/10 hover:border-primary/50 font-bold text-lg px-8 py-6 gap-3 font-space transition-all duration-300 hover:scale-105"
                  onClick={() => setShowTrailer(true)}
                  disabled={!trailerUrl}
                >
                  <Play className="w-5 h-5 group-hover:scale-125 group-hover:text-primary transition-all" />
                  <span>{t("hero.trailer")}</span>
                </Button>
              </div>
            </div>

            {/* Right - Stats Panel - 5 cols */}
            <div className="lg:col-span-5 animate-fade-in" style={{ animationDelay: "0.3s" }}>
              <div className="relative p-6 rounded-xl bg-card/40 backdrop-blur-xl border border-primary/15 combat-v2-panel">
                {/* Corner accents */}
                <div className="absolute -top-px -left-px w-6 h-6 border-t-2 border-l-2 border-primary rounded-tl-lg" />
                <div className="absolute -top-px -right-px w-6 h-6 border-t-2 border-r-2 border-primary rounded-tr-lg" />
                <div className="absolute -bottom-px -left-px w-6 h-6 border-b-2 border-l-2 border-primary rounded-bl-lg" />
                <div className="absolute -bottom-px -right-px w-6 h-6 border-b-2 border-r-2 border-primary rounded-br-lg" />

                <div className="text-xs font-bold font-space tracking-[0.3em] text-primary/70 uppercase mb-6">
                  {t("hero.stats_title_default")}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {statItems.map((stat, index) => (
                    <div
                      key={stat.label}
                      className="group relative p-4 rounded-lg bg-background/40 border border-primary/10 hover:border-primary/30 hover:bg-primary/5 transition-all duration-300 cursor-default"
                      style={{ animation: `fadeInUp 0.5s ease-out ${0.5 + index * 0.1}s both` }}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="w-9 h-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center group-hover:bg-primary/20 group-hover:border-primary/40 transition-all duration-300">
                          <stat.icon className="w-4 h-4 text-primary" />
                        </div>
                      </div>
                      <div className="text-2xl md:text-3xl font-black font-teko text-primary group-hover:text-white transition-colors duration-300">
                        {stat.value}
                      </div>
                      <div className="text-[10px] font-space tracking-wider text-muted-foreground uppercase">
                        {stat.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Online Users Modal */}
      <OnlineUsersModal open={showOnlineModal} onOpenChange={setShowOnlineModal} />

      {/* Trailer Modal */}
      <Dialog open={showTrailer} onOpenChange={setShowTrailer}>
        <DialogContent className="sm:max-w-4xl p-0 overflow-hidden bg-background border-primary/20">
          <DialogTitle className="sr-only">Trailer</DialogTitle>
          <div className="relative aspect-video">
            {showTrailer && trailerUrl && (
              <iframe src={getEmbedUrl(trailerUrl)} className="w-full h-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default CombatV2Layout;
