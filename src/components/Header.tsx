import { useState, useEffect } from "react";
import { Menu, X, Download, Shield, LogOut, User, Ban, Crown, Sword, AlignJustify, Users, Trophy, Bell, Gift, Wifi } from "lucide-react";
import warfaceLogo from "@/assets/warface-logo.png";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/contexts/ThemeContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import { useOnlinePresence } from "@/hooks/useOnlinePresence";
import OnlineUsersModal from "@/components/OnlineUsersModal";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [serverStatus, setServerStatus] = useState<"online" | "offline">("online");
  const [showOnlineModal, setShowOnlineModal] = useState(false);
  const [isSponsor, setIsSponsor] = useState(false);
  const { user, isAdmin, signOut } = useAuth();
  const { theme } = useTheme();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const onlineCount = useOnlinePresence();

  const isHomePage = location.pathname === "/";
  const isFuturista = theme === "futurista";
  const isCombat = theme === "combat";

  useEffect(() => {
    const fetchServerStatus = async () => {
      const { data } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "server_status")
        .maybeSingle();
      
      if (data?.value) {
        setServerStatus(data.value as "online" | "offline");
      }
    };
    fetchServerStatus();

    const channel = supabase
      .channel('server-status')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'site_settings', filter: 'key=eq.server_status' },
        (payload: any) => {
          if (payload.new?.value) {
            setServerStatus(payload.new.value as "online" | "offline");
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Check if user is an active sponsor
  useEffect(() => {
    const checkSponsorStatus = async () => {
      if (!user) {
        setIsSponsor(false);
        return;
      }
      
      const { data } = await supabase
        .from("sponsor_subscriptions")
        .select("id")
        .eq("user_id", user.id)
        .eq("status", "active")
        .gt("expires_at", new Date().toISOString())
        .maybeSingle();
      
      setIsSponsor(!!data);
    };
    
    checkSponsorStatus();
  }, [user]);

  const handleNavClick = (id: string) => {
    if (isHomePage) {
      const element = document.getElementById(id);
      element?.scrollIntoView({ behavior: "smooth" });
    } else {
      navigate(`/#${id}`);
    }
    setIsMenuOpen(false);
  };

  // Links principais visíveis
  const mainNavLinks = [
    { id: "home", label: t("nav.home") },
    { id: "download", label: t("nav.download") },
    { id: "news", label: t("nav.news"), isSection: true },
  ];

  const mainPageLinks = [
    { to: "/shop", label: t("nav.shop"), icon: Crown },
    { to: "/bans", label: t("nav.bans"), icon: Ban },
  ];

  // Link para sorteios (página dedicada)
  const raffleLink = { to: "/sorteios", label: t("nav.raffles"), icon: Gift };

  // Links do submenu (3 pontinhos)
  const moreLinks = [
    { id: "weapons", label: t("nav.weapons"), icon: Sword, isSection: false, to: "/weapons" },
    { id: "updates", label: t("nav.updates"), icon: Bell, isSection: true },
    { id: "community", label: t("nav.community"), icon: Users, isSection: true },
    { id: "clans", label: t("nav.clans"), icon: Trophy, isSection: true },
  ];

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 border-b backdrop-blur-md transition-all duration-300 ${
      isFuturista 
        ? "border-primary/40 bg-background/90" 
        : "border-border/30 bg-background/90"
    }`}>
      <nav className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2 sm:gap-4">
            <Link to="/" className="flex items-center gap-2 group">
              <img 
                src={warfaceLogo} 
                alt="Oberon Project Logo" 
                className={`w-6 h-6 sm:w-7 sm:h-7 transition-all duration-300 group-hover:rotate-12 group-hover:scale-110 ${
                  isFuturista ? "drop-shadow-[0_0_8px_hsl(var(--primary)/0.6)]" : ""
                } ${isCombat ? "group-hover:drop-shadow-[0_0_10px_hsl(var(--primary)/0.8)]" : ""}`}
              />
              <span className={`text-xl sm:text-2xl font-black tracking-tight transition-all duration-500 font-orbitron ${
                isFuturista 
                  ? "text-white group-hover:text-primary animate-text-glow" 
                  : "text-white group-hover:text-primary"
              }`}>OBERON</span>
              <span className={`text-[10px] sm:text-xs font-bold px-1.5 sm:px-2 py-0.5 sm:py-1 transition-all duration-300 font-rajdhani ${
                isFuturista 
                  ? "bg-primary text-primary-foreground rounded-sm animate-glow-pulse shadow-[0_0_15px_hsl(var(--primary)/0.5)]" 
                  : isCombat 
                    ? "bg-primary text-primary-foreground rounded hover:shadow-[0_0_15px_hsl(var(--primary)/0.6)]"
                    : "bg-primary text-primary-foreground rounded"
              }`}>PROJECT</span>
            </Link>
            
            {/* Server Status - Desktop */}
            <div className={`hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all duration-300 ${
              isFuturista 
                ? "bg-background/60 border-primary/30 hover:border-primary/60" 
                : isCombat
                  ? "bg-muted/50 border-primary/30 hover:border-primary/50"
                  : "bg-muted/50 border-border/50"
            }`}>
              <div className={`w-2 h-2 rounded-full ${serverStatus === "online" ? "bg-green-500 animate-pulse" : "bg-red-500"}`} />
              <span className="text-xs text-muted-foreground font-rajdhani">{t("nav.server")}</span>
              <span className={`text-xs font-medium font-rajdhani ${serverStatus === "online" ? "text-green-500" : "text-red-500"}`}>
                {serverStatus === "online" ? t("nav.online") : t("nav.offline")}
              </span>
            </div>
            
            {/* Online Users - Desktop (Clickable) */}
            <button
              onClick={() => setShowOnlineModal(true)}
              className={`hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all duration-300 cursor-pointer hover:scale-105 ${
                isFuturista 
                  ? "bg-background/60 border-cyan-500/30 hover:border-cyan-500/60 hover:bg-cyan-500/10" 
                  : isCombat
                    ? "bg-muted/50 border-cyan-500/30 hover:border-cyan-500/50 hover:bg-cyan-500/10"
                    : "bg-muted/50 border-border/50 hover:bg-muted"
              }`}
            >
              <Wifi className={`w-3 h-3 text-cyan-500 ${onlineCount > 0 ? "animate-pulse" : ""}`} />
              <span className="text-xs font-medium text-cyan-500 font-rajdhani">
                {onlineCount}
              </span>
              <span className="text-xs text-muted-foreground font-rajdhani">{t("nav.online_suffix")}</span>
            </button>
            
            {/* Server Status - Mobile */}
            <div className={`flex md:hidden items-center gap-1.5 px-2 py-1 rounded-full border ${
              isFuturista 
                ? "bg-background/60 border-primary/30" 
                : "bg-muted/50 border-border/50"
            }`}>
              <div className={`w-2 h-2 rounded-full ${serverStatus === "online" ? "bg-green-500 animate-pulse" : "bg-red-500"}`} />
              <span className={`text-[10px] font-medium font-rajdhani ${serverStatus === "online" ? "text-green-500" : "text-red-500"}`}>
                {serverStatus === "online" ? t("nav.online") : t("nav.offline")}
              </span>
            </div>
            
            {/* Online Users - Mobile (Clickable) */}
            <button
              onClick={() => setShowOnlineModal(true)}
              className={`flex md:hidden items-center gap-1 px-2 py-1 rounded-full border transition-all duration-200 hover:scale-105 ${
                isFuturista 
                  ? "bg-background/60 border-cyan-500/30 hover:bg-cyan-500/10" 
                  : "bg-muted/50 border-border/50 hover:bg-muted"
              }`}
            >
              <Wifi className={`w-2.5 h-2.5 text-cyan-500 ${onlineCount > 0 ? "animate-pulse" : ""}`} />
              <span className="text-[10px] font-medium text-cyan-500 font-rajdhani">
                {onlineCount}
              </span>
            </button>
          </div>

          {/* Desktop Navigation - Centered */}
          <div className="hidden lg:flex items-center justify-center flex-1 gap-1 mx-4">
            {mainNavLinks.map((link) => (
              <button
                key={link.id}
                onClick={() => handleNavClick(link.id)}
                className={`px-4 py-2 text-sm font-medium font-rajdhani transition-all duration-300 hover:scale-105 relative overflow-hidden group ${
                  isFuturista 
                    ? "text-muted-foreground hover:text-primary" 
                    : isCombat
                      ? "text-muted-foreground hover:text-primary"
                      : "text-muted-foreground hover:text-white"
                }`}
              >
                <span className="relative z-10">{link.label}</span>
                <span className={`absolute bottom-0 left-0 w-full h-0.5 bg-primary scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left`} />
              </button>
            ))}
            
            {mainPageLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`px-4 py-2 text-sm font-medium font-rajdhani transition-all duration-300 hover:scale-105 relative overflow-hidden group ${
                  isFuturista 
                    ? "text-muted-foreground hover:text-primary" 
                    : isCombat
                      ? "text-muted-foreground hover:text-primary"
                      : "text-muted-foreground hover:text-white"
                }`}
              >
                <span className="relative z-10">{link.label}</span>
                <span className={`absolute bottom-0 left-0 w-full h-0.5 bg-primary scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left`} />
              </Link>
            ))}

            {/* Sorteios link */}
            <Link
              to={raffleLink.to}
              className={`px-4 py-2 text-sm font-medium font-rajdhani transition-all duration-300 hover:scale-105 relative overflow-hidden group ${
                isFuturista 
                  ? "text-muted-foreground hover:text-primary" 
                  : isCombat
                    ? "text-muted-foreground hover:text-primary"
                    : "text-muted-foreground hover:text-white"
              }`}
            >
              <span className="relative z-10 flex items-center gap-1">
                <Gift className="w-4 h-4" />
                {raffleLink.label}
              </span>
              <span className={`absolute bottom-0 left-0 w-full h-0.5 bg-primary scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left`} />
            </Link>
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className={`px-3 py-2 relative z-[60] transition-all duration-300 hover:scale-110 ${
                    isFuturista 
                      ? "text-muted-foreground hover:text-primary hover:bg-primary/10 hover:shadow-[0_0_15px_hsl(var(--primary)/0.3)]" 
                      : isCombat
                        ? "text-muted-foreground hover:text-primary hover:bg-primary/10"
                        : "text-muted-foreground hover:text-white"
                  }`}
                >
                  <AlignJustify className="w-5 h-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent 
                align="end" 
                sideOffset={8}
                className={`min-w-[180px] z-[100] ${
                  isFuturista 
                    ? "bg-card/95 backdrop-blur-md border-primary/30" 
                    : "bg-card border-border"
                }`}
              >
                {moreLinks.map((link) => (
                  <DropdownMenuItem
                    key={link.id}
                    onClick={() => {
                      if ('to' in link && link.to) {
                        navigate(link.to as string);
                      } else {
                        handleNavClick(link.id);
                      }
                    }}
                    className={`cursor-pointer gap-2 transition-all duration-200 font-rajdhani ${
                      isFuturista 
                        ? "hover:bg-primary/20 focus:bg-primary/20" 
                        : isCombat
                          ? "hover:bg-primary/20 focus:bg-primary/20"
                          : ""
                    }`}
                  >
                    <link.icon className="w-4 h-4" />
                    {link.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Right Actions */}
          <div className="hidden lg:flex items-center gap-2">
            <LanguageSwitcher />
            <Button 
              size="sm" 
              onClick={() => handleNavClick("download")}
              className={`font-bold font-rajdhani transition-all duration-300 hover:scale-110 ${
                isFuturista 
                  ? "bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_0_20px_hsl(var(--primary)/0.4)] hover:shadow-[0_0_40px_hsl(var(--primary)/0.7)] animate-pulse-glow" 
                  : isCombat
                    ? "bg-primary hover:bg-primary/90 text-primary-foreground hover:shadow-[0_0_25px_hsl(var(--primary)/0.5)]"
                    : "bg-primary hover:bg-primary/90 text-primary-foreground"
              }`}
            >
              <Download className={`w-4 h-4 mr-1 ${isFuturista ? "animate-bounce-subtle" : ""}`} />
              {t("nav.download_btn")}
            </Button>
            
            {user ? (
              <>
                {isSponsor && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate("/vip")}
                    className="gap-1 transition-all duration-200 hover:scale-105 font-rajdhani border-amber-500/50 hover:bg-amber-500/20 hover:border-amber-500 text-amber-400"
                  >
                    <Crown className="w-4 h-4" />
                    VIP
                  </Button>
                )}
                {isAdmin && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate("/admin")}
                    className={`gap-1 transition-all duration-200 hover:scale-105 font-rajdhani ${
                      isFuturista 
                        ? "border-primary/50 hover:bg-primary/20 hover:border-primary" 
                        : isCombat
                          ? "border-primary/50 hover:bg-primary/20 hover:border-primary"
                          : "border-border/50"
                    }`}
                  >
                    <Shield className="w-4 h-4" />
                    Admin
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={signOut}
                  className="gap-1 text-muted-foreground transition-all duration-200 hover:scale-105 font-rajdhani"
                >
                  <LogOut className="w-4 h-4" />
                  {t("nav.logout")}
                </Button>
              </>
            ) : (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => navigate("/auth")}
                className="gap-1 text-muted-foreground transition-all duration-200 hover:scale-105 font-rajdhani"
              >
                <User className="w-4 h-4" />
                {t("nav.login")}
              </Button>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className={`lg:hidden text-white transition-transform duration-200 ${isMenuOpen ? "rotate-90" : ""}`}
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className={`lg:hidden mt-4 pb-4 space-y-2 border-t pt-4 animate-fade-in ${
            isFuturista ? "border-primary/30" : "border-border/30"
          }`}>
            {mainNavLinks.map((link, index) => (
              <button
                key={link.id}
                onClick={() => handleNavClick(link.id)}
                className="block w-full text-left px-3 py-2 text-sm text-muted-foreground hover:text-white transition-all duration-200"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                {link.label}
              </button>
            ))}
            
            {mainPageLinks.map((link, index) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setIsMenuOpen(false)}
                className="block px-3 py-2 text-sm text-muted-foreground hover:text-white transition-all duration-200"
                style={{ animationDelay: `${(mainNavLinks.length + index) * 50}ms` }}
              >
                {link.label}
              </Link>
            ))}

            {/* Sorteios link mobile */}
            <Link
              to={raffleLink.to}
              onClick={() => setIsMenuOpen(false)}
              className="flex items-center gap-2 w-full text-left px-3 py-2 text-sm text-muted-foreground hover:text-white transition-all duration-200"
            >
              <Gift className="w-4 h-4" />
              {raffleLink.label}
            </Link>

            {/* More links in mobile */}
            <div className={`border-t pt-2 mt-2 ${isFuturista ? "border-primary/20" : "border-border/20"}`}>
              <span className="block px-3 py-1 text-xs text-muted-foreground/60 uppercase tracking-wider">{t("nav.more")}</span>
              {moreLinks.map((link, index) => (
                <button
                  key={link.id}
                  onClick={() => {
                    if ('to' in link && link.to) {
                      navigate(link.to as string);
                    } else {
                      handleNavClick(link.id);
                    }
                    setIsMenuOpen(false);
                  }}
                  className="flex items-center gap-2 w-full text-left px-3 py-2 text-sm text-muted-foreground hover:text-white transition-all duration-200"
                >
                  <link.icon className="w-4 h-4" />
                  {link.label}
                </button>
              ))}
            </div>
            
            <div className="pt-2 space-y-2">
              <div className="px-3 pb-2">
                <LanguageSwitcher />
              </div>
              <Button 
                size="sm" 
                onClick={() => {
                  handleNavClick("download");
                  setIsMenuOpen(false);
                }}
                className={`w-full ${
                  isFuturista 
                    ? "bg-primary hover:bg-primary/90 shadow-[0_0_15px_hsl(var(--primary)/0.3)]" 
                    : "bg-primary hover:bg-primary/90"
                }`}
              >
                <Download className="w-4 h-4 mr-2" />
                {t("nav.download_btn")}
              </Button>
              
              {user ? (
                <>
                  {isSponsor && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        navigate("/vip");
                        setIsMenuOpen(false);
                      }}
                      className="w-full gap-2 border-amber-500/50 hover:bg-amber-500/20 hover:border-amber-500 text-amber-400"
                    >
                      <Crown className="w-4 h-4" />
                      {t("nav.vip_area")}
                    </Button>
                  )}
                  {isAdmin && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        navigate("/admin");
                        setIsMenuOpen(false);
                      }}
                      className="w-full gap-2"
                    >
                      <Shield className="w-4 h-4" />
                      {t("nav.admin")}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      signOut();
                      setIsMenuOpen(false);
                    }}
                    className="w-full gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    {t("nav.logout")}
                  </Button>
                </>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    navigate("/auth");
                    setIsMenuOpen(false);
                  }}
                  className="w-full gap-2"
                >
                  <User className="w-4 h-4" />
                  {t("nav.login")}
                </Button>
              )}
            </div>
          </div>
        )}
      </nav>
      
      {/* Online Users Modal */}
      <OnlineUsersModal open={showOnlineModal} onOpenChange={setShowOnlineModal} />
    </header>
  );
};

export default Header;