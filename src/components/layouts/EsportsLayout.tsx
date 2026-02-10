import { useState, useEffect } from "react";
import { Menu, X, Download, Shield, LogOut, User, Ban, Crown, Sword, Users, Trophy, Gift, Wifi, Target, Crosshair, Map, Server, Play, Home, Newspaper, Bell, UsersRound, Star } from "lucide-react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useOnlinePresence } from "@/hooks/useOnlinePresence";
import OnlineUsersModal from "@/components/OnlineUsersModal";
import warfaceLogo from "@/assets/warface-logo.png";
import heroImage from "@/assets/warface-hero.jpg";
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

// Floating Stat Card Component
const FloatingStatCard = ({ 
  value, 
  label, 
  icon: Icon, 
  delay = 0 
}: { 
  value: string; 
  label: string; 
  icon: React.ElementType; 
  delay?: number;
}) => (
  <div 
    className="group relative p-4 rounded-xl bg-gradient-to-br from-card/90 to-card/60 backdrop-blur-xl border border-primary/20 hover:border-primary/50 transition-all duration-500 hover:scale-105 hover:-translate-y-2 cursor-default animate-float"
    style={{ 
      animationDelay: `${delay}s`,
      boxShadow: "0 8px 32px hsl(var(--primary) / 0.15)"
    }}
  >
    <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-primary/5 to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
    <div className="relative flex items-center gap-4">
      <div className="w-12 h-12 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center group-hover:bg-primary/30 group-hover:scale-110 transition-all duration-300">
        <Icon className="w-6 h-6 text-primary" />
      </div>
      <div>
        <div className="text-2xl md:text-3xl font-black text-primary group-hover:text-accent transition-colors duration-300">
          {value}
        </div>
        <div className="text-xs text-muted-foreground uppercase tracking-wider">
          {label}
        </div>
      </div>
    </div>
  </div>
);

import { useTheme } from "@/contexts/ThemeContext";

type NavLayout = "hamburger" | "dock-left" | "dock-right" | "bottom-bar" | "top-bar";

const EsportsLayout = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [serverStatus, setServerStatus] = useState<"online" | "offline">("online");
  const [showOnlineModal, setShowOnlineModal] = useState(false);
  const [wallpaper, setWallpaper] = useState<string>(heroImage);
  const [wallpaperType, setWallpaperType] = useState<string>("image");
  const [wallpaperVideo, setWallpaperVideo] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [trailerUrl, setTrailerUrl] = useState<string>("");
  const [showTrailer, setShowTrailer] = useState(false);
  const [navLayout, setNavLayout] = useState<NavLayout>(() => {
    const cached = localStorage.getItem("esports_nav_layout");
    return (cached as NavLayout) || "hamburger";
  });
  const [stats, setStats] = useState({
    players: "1.450+",
    weapons: "4.500+",
    maps: "50+",
    uptime: "24/7"
  });
  
  const { user, isAdmin, signOut } = useAuth();
  const { esportsColor } = useTheme(); // Use color from context (already applied to CSS)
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
          if (item.key === "server_status") {
            setServerStatus(item.value as "online" | "offline");
          }
          if (item.key === "hero_wallpaper" && item.value) setWallpaper(item.value);
          if (item.key === "hero_wallpaper_type" && item.value) setWallpaperType(item.value);
          if (item.key === "hero_wallpaper_video" && item.value) setWallpaperVideo(item.value);
          if (item.key === "trailer_url" && item.value) {
            setTrailerUrl(item.value);
          }
          if (item.key === "stat_players") setStats(s => ({ ...s, players: item.value }));
          if (item.key === "stat_battles") setStats(s => ({ ...s, weapons: item.value }));
          if (item.key === "stat_years") setStats(s => ({ ...s, maps: item.value }));
          // Load esports customization settings
          if (item.key === "esports_layout") {
            const layout = item.value as NavLayout;
            setNavLayout(layout);
            localStorage.setItem("esports_nav_layout", item.value);
          }
        });
      }
      setLoading(false);
    };
    fetchSettings();

    const channel = supabase
      .channel('esports-settings')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'site_settings' },
        (payload: any) => {
          if (payload.new?.key === "server_status") {
            setServerStatus(payload.new.value as "online" | "offline");
          }
          if (payload.new?.key === "esports_layout") {
            setNavLayout(payload.new.value as NavLayout);
            localStorage.setItem("esports_nav_layout", payload.new.value);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleNavClick = (id: string) => {
    if (isHomePage) {
      const element = document.getElementById(id);
      element?.scrollIntoView({ behavior: "smooth" });
    } else {
      navigate(`/#${id}`);
    }
    setIsMenuOpen(false);
  };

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

  const navLinks = [
    { id: "home", label: "Início", icon: Home },
    { id: "download", label: "Download", icon: Download },
    { id: "news", label: "Notícias", icon: Newspaper },
    { id: "updates", label: "Atualizações", icon: Bell },
    { id: "community", label: "Comunidade", icon: UsersRound },
  ];

  const pageLinks = [
    { to: "/shop", label: "Loja VIP", icon: Crown },
    { to: "/vip", label: "Área VIP", icon: Star },
    { to: "/bans", label: "Banidos", icon: Ban },
    { to: "/weapons", label: "Armas", icon: Sword },
    { to: "/sorteios", label: "Sorteios", icon: Gift },
  ];

  const statItems = [
    { value: stats.players, label: "Jogadores Ativos", icon: Target },
    { value: stats.weapons, label: "Armas Únicas", icon: Crosshair },
    { value: stats.maps, label: "Mapas Épicos", icon: Map },
    { value: stats.uptime, label: "Servidores Online", icon: Server },
  ];

  // Dock component for left/right layouts
  const DockSidebar = ({ position }: { position: "left" | "right" }) => (
    <div className={`fixed top-0 ${position === "left" ? "left-0" : "right-0"} h-full w-20 bg-card/90 backdrop-blur-xl border-${position === "left" ? "r" : "l"} border-primary/20 z-50 flex flex-col items-center py-6 gap-2`}>
      {/* Logo */}
      <Link to="/" className="mb-6">
        <img src={warfaceLogo} alt="Logo" className="w-10 h-10 hover:scale-110 transition-transform" />
      </Link>

      {/* Nav Links */}
      <div className="flex-1 flex flex-col gap-2">
        {navLinks.map((link) => (
          <Tooltip key={link.id}>
            <TooltipTrigger asChild>
              <button
                onClick={() => handleNavClick(link.id)}
                className="w-12 h-12 rounded-xl flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all duration-300"
              >
                <link.icon className="w-5 h-5" />
              </button>
            </TooltipTrigger>
            <TooltipContent side={position === "left" ? "right" : "left"}>
              {link.label}
            </TooltipContent>
          </Tooltip>
        ))}

        <div className="h-px bg-primary/20 my-2 w-8 mx-auto" />

        {pageLinks.map((link) => (
          <Tooltip key={link.to}>
            <TooltipTrigger asChild>
              <Link
                to={link.to}
                className="w-12 h-12 rounded-xl flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all duration-300"
              >
                <link.icon className="w-5 h-5" />
              </Link>
            </TooltipTrigger>
            <TooltipContent side={position === "left" ? "right" : "left"}>
              {link.label}
            </TooltipContent>
          </Tooltip>
        ))}
      </div>

      {/* User Actions */}
      <div className="flex flex-col gap-2">
        {user ? (
          <>
            {isAdmin && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => navigate("/admin")}
                    className="w-12 h-12 rounded-xl flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all duration-300"
                  >
                    <Shield className="w-5 h-5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side={position === "left" ? "right" : "left"}>Admin</TooltipContent>
              </Tooltip>
            )}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={signOut}
                  className="w-12 h-12 rounded-xl flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all duration-300"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </TooltipTrigger>
              <TooltipContent side={position === "left" ? "right" : "left"}>Sair</TooltipContent>
            </Tooltip>
          </>
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={() => navigate("/auth")}
                className="w-12 h-12 rounded-xl flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all duration-300"
              >
                <User className="w-5 h-5" />
              </button>
            </TooltipTrigger>
            <TooltipContent side={position === "left" ? "right" : "left"}>Entrar</TooltipContent>
          </Tooltip>
        )}
      </div>
    </div>
  );

  // Bottom Bar component
  const BottomBar = () => (
    <div className="fixed bottom-0 left-0 right-0 h-16 bg-card/90 backdrop-blur-xl border-t border-primary/20 z-50">
      <div className="h-full flex items-center justify-center gap-1 px-2">
        {navLinks.slice(0, 2).map((link) => (
          <button
            key={link.id}
            onClick={() => handleNavClick(link.id)}
            className="flex-1 max-w-[70px] h-12 rounded-xl flex flex-col items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all duration-300 gap-0.5"
          >
            <link.icon className="w-5 h-5" />
            <span className="text-[9px]">{link.label}</span>
          </button>
        ))}
        
        {pageLinks.slice(0, 2).map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className="flex-1 max-w-[70px] h-12 rounded-xl flex flex-col items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all duration-300 gap-0.5"
          >
            <link.icon className="w-5 h-5" />
            <span className="text-[9px]">{link.label}</span>
          </Link>
        ))}

        {/* More menu */}
        <button
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          className="flex-1 max-w-[70px] h-12 rounded-xl flex flex-col items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all duration-300 gap-0.5"
        >
          <Menu className="w-5 h-5" />
          <span className="text-[9px]">Mais</span>
        </button>

        {user ? (
          <>
            {isAdmin && (
              <button
                onClick={() => navigate("/admin")}
                className="flex-1 max-w-[70px] h-12 rounded-xl flex flex-col items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all duration-300 gap-0.5"
              >
                <Shield className="w-5 h-5" />
                <span className="text-[9px]">Admin</span>
              </button>
            )}
            <button
              onClick={signOut}
              className="flex-1 max-w-[70px] h-12 rounded-xl flex flex-col items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all duration-300 gap-0.5"
            >
              <LogOut className="w-5 h-5" />
              <span className="text-[9px]">Sair</span>
            </button>
          </>
        ) : (
          <button
            onClick={() => navigate("/auth")}
            className="flex-1 max-w-[70px] h-12 rounded-xl flex flex-col items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all duration-300 gap-0.5"
          >
            <User className="w-5 h-5" />
            <span className="text-[9px]">Entrar</span>
          </button>
        )}
      </div>
    </div>
  );

  // Top Bar component (same layout as Bottom Bar but at top)
  const TopBar = () => (
    <div className="fixed top-0 left-0 right-0 h-16 bg-card/90 backdrop-blur-xl border-b border-primary/20 z-50">
      <div className="h-full flex items-center justify-center gap-1 px-2">
        {/* Logo */}
        <Link
          to="/"
          className="flex-1 max-w-[70px] h-12 rounded-xl flex flex-col items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all duration-300 gap-0.5"
        >
          <img src={warfaceLogo} alt="Logo" className="w-6 h-6" />
          <span className="text-[9px]">Início</span>
        </Link>

        {pageLinks.slice(0, 3).map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className={`flex-1 max-w-[70px] h-12 rounded-xl flex flex-col items-center justify-center transition-all duration-300 gap-0.5 ${
              location.pathname === link.to 
                ? "text-primary bg-primary/10" 
                : "text-muted-foreground hover:text-primary hover:bg-primary/10"
            }`}
          >
            <link.icon className="w-5 h-5" />
            <span className="text-[9px]">{link.label}</span>
          </Link>
        ))}

        {/* More menu */}
        <button
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          className="flex-1 max-w-[70px] h-12 rounded-xl flex flex-col items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all duration-300 gap-0.5"
        >
          <Menu className="w-5 h-5" />
          <span className="text-[9px]">Mais</span>
        </button>

        {/* Server Status */}
        <div className="flex-1 max-w-[70px] h-12 rounded-xl flex flex-col items-center justify-center gap-0.5">
          <div className={`w-2.5 h-2.5 rounded-full ${serverStatus === "online" ? "bg-green-500 animate-pulse" : "bg-red-500"}`} />
          <span className="text-[9px] text-muted-foreground">{serverStatus === "online" ? "Online" : "Offline"}</span>
        </div>

        {/* Online Count */}
        <button
          onClick={() => setShowOnlineModal(true)}
          className="flex-1 max-w-[70px] h-12 rounded-xl flex flex-col items-center justify-center text-accent hover:bg-accent/10 transition-all duration-300 gap-0.5"
        >
          <Wifi className="w-5 h-5" />
          <span className="text-[9px]">{onlineCount}</span>
        </button>

        {user ? (
          <>
            {isAdmin && (
              <button
                onClick={() => navigate("/admin")}
                className="flex-1 max-w-[70px] h-12 rounded-xl flex flex-col items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all duration-300 gap-0.5"
              >
                <Shield className="w-5 h-5" />
                <span className="text-[9px]">Admin</span>
              </button>
            )}
            <button
              onClick={signOut}
              className="flex-1 max-w-[70px] h-12 rounded-xl flex flex-col items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all duration-300 gap-0.5"
            >
              <LogOut className="w-5 h-5" />
              <span className="text-[9px]">Sair</span>
            </button>
          </>
        ) : (
          <button
            onClick={() => navigate("/auth")}
            className="flex-1 max-w-[70px] h-12 rounded-xl flex flex-col items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all duration-300 gap-0.5"
          >
            <User className="w-5 h-5" />
            <span className="text-[9px]">Entrar</span>
          </button>
        )}
      </div>
    </div>
  );

  // Hamburger Header component
  const HamburgerHeader = () => (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-primary/20 bg-background/80 backdrop-blur-xl">
      <nav className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="relative">
              <div className="absolute inset-0 bg-primary/30 blur-xl rounded-full group-hover:bg-primary/50 transition-all duration-300" />
              <img 
                src={warfaceLogo} 
                alt="Oberon Project Logo" 
                className="relative w-10 h-10 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-12"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-2xl font-black tracking-tight text-white group-hover:text-primary transition-colors duration-300">
                OBERON
              </span>
              <span className="text-xs font-bold tracking-widest text-primary -mt-1">
                PROJECT
              </span>
            </div>
          </Link>

          {/* Center Status */}
          <div className="hidden md:flex items-center gap-4">
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-card/50 border border-primary/20">
              <div className={`w-2.5 h-2.5 rounded-full ${serverStatus === "online" ? "bg-green-500 animate-pulse" : "bg-red-500"}`} />
              <span className="text-sm font-medium">
                Servidor <span className={serverStatus === "online" ? "text-green-500" : "text-red-500"}>
                  {serverStatus === "online" ? "Online" : "Offline"}
                </span>
              </span>
            </div>
            
            <button
              onClick={() => setShowOnlineModal(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-card/50 border border-accent/20 hover:border-accent/50 hover:bg-accent/10 transition-all duration-300"
            >
              <Wifi className={`w-4 h-4 text-accent ${onlineCount > 0 ? "animate-pulse" : ""}`} />
              <span className="text-sm font-medium text-accent">{onlineCount}</span>
              <span className="text-sm text-muted-foreground">online</span>
            </button>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-3">
            {/* Desktop Auth */}
            <div className="hidden md:flex items-center gap-2">
              {user ? (
                <>
                  {isAdmin && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate("/admin")}
                      className="gap-2 border-primary/30 hover:bg-primary/10 hover:border-primary"
                    >
                      <Shield className="w-4 h-4" />
                      Admin
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={signOut}
                    className="gap-2 text-muted-foreground hover:text-white"
                  >
                    <LogOut className="w-4 h-4" />
                    Sair
                  </Button>
                </>
              ) : (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => navigate("/auth")}
                  className="gap-2 text-muted-foreground hover:text-white"
                >
                  <User className="w-4 h-4" />
                  Entrar
                </Button>
              )}
            </div>

            {/* Hamburger Menu Button */}
            <button
              className="relative w-10 h-10 flex items-center justify-center rounded-lg bg-card/50 border border-primary/20 hover:border-primary/50 hover:bg-primary/10 transition-all duration-300"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              <div className="relative w-5 h-4 flex flex-col justify-between">
                <span className={`block h-0.5 bg-primary transition-all duration-300 ${isMenuOpen ? "rotate-45 translate-y-1.5" : ""}`} />
                <span className={`block h-0.5 bg-primary transition-all duration-300 ${isMenuOpen ? "opacity-0 scale-0" : ""}`} />
                <span className={`block h-0.5 bg-primary transition-all duration-300 ${isMenuOpen ? "-rotate-45 -translate-y-1.5" : ""}`} />
              </div>
            </button>
          </div>
        </div>
      </nav>

      {/* Hamburger Menu Dropdown */}
      <div className={`absolute top-full left-0 right-0 bg-background/95 backdrop-blur-xl border-b border-primary/20 transition-all duration-500 overflow-hidden ${
        isMenuOpen ? "max-h-[80vh] opacity-100" : "max-h-0 opacity-0"
      }`}>
        <div className="container mx-auto px-4 py-6">
          <div className="grid md:grid-cols-2 gap-8">
            {/* Navigation Links */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-primary mb-4">Navegação</h3>
              <div className="space-y-2">
                {navLinks.map((link, index) => (
                  <button
                    key={link.id}
                    onClick={() => handleNavClick(link.id)}
                    className="flex items-center gap-3 w-full text-left px-4 py-3 rounded-lg text-lg font-medium text-muted-foreground hover:text-white hover:bg-primary/10 transition-all duration-300"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <link.icon className="w-5 h-5 text-primary" />
                    {link.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Page Links */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-primary mb-4">Páginas</h3>
              <div className="grid grid-cols-2 gap-3">
                {pageLinks.map((link, index) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 rounded-lg bg-card/30 border border-primary/10 hover:border-primary/30 hover:bg-primary/10 transition-all duration-300"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <link.icon className="w-5 h-5 text-primary" />
                    <span className="font-medium">{link.label}</span>
                  </Link>
                ))}
              </div>

              {/* Mobile Auth */}
              <div className="md:hidden mt-6 pt-6 border-t border-primary/10">
                {user ? (
                  <div className="flex gap-3">
                    {isAdmin && (
                      <Button
                        variant="outline"
                        onClick={() => { navigate("/admin"); setIsMenuOpen(false); }}
                        className="flex-1 gap-2"
                      >
                        <Shield className="w-4 h-4" />
                        Admin
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      onClick={() => { signOut(); setIsMenuOpen(false); }}
                      className="flex-1 gap-2"
                    >
                      <LogOut className="w-4 h-4" />
                      Sair
                    </Button>
                  </div>
                ) : (
                  <Button
                    onClick={() => { navigate("/auth"); setIsMenuOpen(false); }}
                    className="w-full gap-2"
                  >
                    <User className="w-4 h-4" />
                    Entrar
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );

  // Calculate content padding based on nav layout
  const getContentPadding = () => {
    switch (navLayout) {
      case "dock-left":
        return "pl-20";
      case "dock-right":
        return "pr-20";
      case "bottom-bar":
        return "pb-20";
      default:
        return "";
    }
  };

  return (
    <>
      {/* Render appropriate navigation based on layout */}
      {navLayout === "hamburger" && <HamburgerHeader />}
      {navLayout === "dock-left" && <DockSidebar position="left" />}
      {navLayout === "dock-right" && <DockSidebar position="right" />}
      {navLayout === "top-bar" && <TopBar />}
      {navLayout === "bottom-bar" && (
        <>
          {/* Minimal top bar for bottom-bar layout */}
          <header className="fixed top-0 left-0 right-0 z-50 border-b border-primary/20 bg-background/80 backdrop-blur-xl">
            <div className="container mx-auto px-4 py-3 flex items-center justify-between">
              <Link to="/" className="flex items-center gap-2">
                <img src={warfaceLogo} alt="Logo" className="w-8 h-8" />
                <span className="text-xl font-black text-white">OBERON</span>
              </Link>
              <div className="flex items-center gap-3">
                <div className={`w-2.5 h-2.5 rounded-full ${serverStatus === "online" ? "bg-green-500 animate-pulse" : "bg-red-500"}`} />
                <button
                  onClick={() => setShowOnlineModal(true)}
                  className="flex items-center gap-1.5 text-sm text-accent"
                >
                  <Wifi className="w-4 h-4" />
                  {onlineCount}
                </button>
              </div>
            </div>
          </header>
          <BottomBar />
        </>
      )}

      {/* Hero Section with Floating Stats */}
      <section className={`relative min-h-screen flex items-center pt-20 overflow-hidden ${getContentPadding()}`}>
        {/* Background */}
        {wallpaperType === "video" && wallpaperVideo ? (
          <div className={`absolute inset-0 transition-opacity duration-500 ${loading ? 'opacity-0' : 'opacity-100'}`}>
            {wallpaperVideo.endsWith(".gif") ? (
              <img src={wallpaperVideo} alt="" className="absolute inset-0 w-full h-full object-cover" />
            ) : (
              <video src={wallpaperVideo} className="absolute inset-0 w-full h-full object-cover" autoPlay loop muted playsInline preload="auto" style={{ imageRendering: "auto", WebkitBackfaceVisibility: "hidden" }} />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-background via-background/90 to-background/60" />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/70" />
          </div>
        ) : (
          <div
            className={`absolute inset-0 bg-cover bg-center transition-opacity duration-500 ${loading ? 'opacity-0' : 'opacity-100'}`}
            style={{ backgroundImage: `url(${wallpaper})` }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-background via-background/90 to-background/60" />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/70" />
          </div>
        )}

        {/* Decorative Elements */}
        <div className="absolute top-1/4 left-10 w-72 h-72 bg-primary/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-10 w-96 h-96 bg-accent/15 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "1s" }} />

        <div className="relative z-10 container mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Content */}
            <div className="space-y-8">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20">
                <Target className="w-4 h-4 text-primary animate-pulse" />
                <span className="text-sm font-medium text-primary">FPS Tático</span>
              </div>

              <h1 className="text-6xl md:text-7xl lg:text-8xl font-black leading-none">
                <span className="block text-white">OBERON</span>
                <span className="block bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent" style={{ backgroundSize: "200% auto" }}>
                  PROJECT
                </span>
              </h1>

              <p className="text-lg md:text-xl text-muted-foreground max-w-lg">
                Entre na arena competitiva mais intensa. Armas customizáveis, mapas épicos e combates que testam suas habilidades ao limite.
              </p>

              <div className="flex flex-col sm:flex-row gap-4">
                <Button
                  size="lg"
                  className="group relative overflow-hidden bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-lg px-8 py-6 gap-3 transition-all duration-300 hover:scale-105"
                  style={{ boxShadow: "0 0 30px hsl(var(--primary) / 0.4)" }}
                  onClick={scrollToDownload}
                >
                  <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                  <Download className="w-5 h-5 group-hover:scale-110 transition-transform" />
                  JOGAR AGORA
                </Button>
                
                <Button
                  size="lg"
                  variant="outline"
                  className="group border-primary/30 bg-primary/5 hover:bg-primary/15 hover:border-primary/50 font-bold text-lg px-8 py-6 gap-3 transition-all duration-300"
                  onClick={() => setShowTrailer(true)}
                  disabled={!trailerUrl}
                >
                  <Play className="w-5 h-5 group-hover:scale-125 group-hover:text-primary transition-all" />
                  VER TRAILER
                </Button>
              </div>
            </div>

            {/* Right - Floating Stats Cards */}
            <div className="grid grid-cols-2 gap-4 lg:gap-6">
              {statItems.map((stat, index) => (
                <FloatingStatCard
                  key={stat.label}
                  value={stat.value}
                  label={stat.label}
                  icon={stat.icon}
                  delay={index * 0.2}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Online Users Modal */}
      <OnlineUsersModal
        open={showOnlineModal}
        onOpenChange={setShowOnlineModal}
      />

      {/* Trailer Modal */}
      <Dialog open={showTrailer} onOpenChange={setShowTrailer}>
        <DialogContent className="sm:max-w-4xl p-0 overflow-hidden bg-background border-primary/30">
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

      {/* More menu overlay for bottom bar and top bar */}
      {(navLayout === "bottom-bar" || navLayout === "top-bar") && isMenuOpen && (
        <>
          <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm" onClick={() => setIsMenuOpen(false)} />
          <div className={`fixed ${navLayout === "top-bar" ? "top-16" : "bottom-16"} left-0 right-0 z-[70] bg-card/95 backdrop-blur-xl border-${navLayout === "top-bar" ? "b" : "t"} border-primary/20 overflow-y-auto max-h-[70vh]`}>
            <div className="container mx-auto px-4 py-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">Menu</h2>
                <button onClick={() => setIsMenuOpen(false)}>
                  <X className="w-6 h-6" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {[...navLinks.slice(3), ...pageLinks.slice(2)].map((item) => (
                  <button
                    key={'id' in item ? item.id : item.to}
                    onClick={() => {
                      if ('id' in item) handleNavClick(item.id);
                      else navigate(item.to);
                      setIsMenuOpen(false);
                    }}
                    className="flex items-center gap-3 p-4 rounded-xl bg-card border border-primary/20 hover:bg-primary/10 transition-colors"
                  >
                    <item.icon className="w-5 h-5 text-primary" />
                    <span className="font-medium">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
};

export default EsportsLayout;
