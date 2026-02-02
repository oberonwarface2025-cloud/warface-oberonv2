import { useState, useEffect } from "react";
import { Menu, X, Download, Shield, LogOut, User, Ban, Crown, Sword, Gift, Home, Newspaper, Bell, UsersRound, Wifi, Server } from "lucide-react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useOnlinePresence } from "@/hooks/useOnlinePresence";
import OnlineUsersModal from "@/components/OnlineUsersModal";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import warfaceLogo from "@/assets/warface-logo.png";

type NavLayout = "hamburger" | "dock-left" | "dock-right" | "bottom-bar" | "top-bar";

const EsportsNavigation = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [navLayout, setNavLayout] = useState<NavLayout>("hamburger");
  const [serverStatus, setServerStatus] = useState<"online" | "offline">("online");
  const [showOnlineModal, setShowOnlineModal] = useState(false);
  
  const { user, isAdmin, signOut } = useAuth();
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
          if (item.key === "esports_layout") {
            setNavLayout(item.value as NavLayout);
          }
          if (item.key === "server_status") {
            setServerStatus(item.value as "online" | "offline");
          }
        });
      }
    };
    fetchSettings();

    const channel = supabase
      .channel('esports-nav-settings')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'site_settings' },
        (payload: any) => {
          if (payload.new?.key === 'esports_layout') {
            setNavLayout(payload.new.value as NavLayout);
          }
          if (payload.new?.key === 'server_status') {
            setServerStatus(payload.new.value as "online" | "offline");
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

  const navLinks = [
    { id: "home", label: "Início", icon: Home, action: () => navigate("/") },
    { id: "download", label: "Download", icon: Download },
    { id: "news", label: "Notícias", icon: Newspaper },
    { id: "updates", label: "Atualizações", icon: Bell },
    { id: "community", label: "Comunidade", icon: UsersRound },
  ];

  const pageLinks = [
    { to: "/shop", label: "Loja VIP", icon: Crown },
    { to: "/bans", label: "Banidos", icon: Ban },
    { to: "/weapons", label: "Armas", icon: Sword },
    { to: "/sorteios", label: "Sorteios", icon: Gift },
  ];

  // Status indicators component - rendered in a fixed position
  const StatusIndicators = ({ position }: { position: "dock" | "header" | "bottom" }) => {
    if (position === "dock") {
      return (
        <div className="flex flex-col gap-2 mt-auto mb-4">
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-card/50 border border-primary/20">
                <div className="flex flex-col items-center">
                  <div className={`w-2.5 h-2.5 rounded-full mb-1 ${serverStatus === "online" ? "bg-green-500 animate-pulse" : "bg-red-500"}`} />
                  <Server className="w-4 h-4 text-muted-foreground" />
                </div>
              </div>
            </TooltipTrigger>
            <TooltipContent side="left">
              Servidor {serverStatus === "online" ? "Online" : "Offline"}
            </TooltipContent>
          </Tooltip>
          
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={() => setShowOnlineModal(true)}
                className="w-12 h-12 rounded-xl flex items-center justify-center bg-accent/10 border border-accent/20 hover:bg-accent/20 transition-colors"
              >
                <div className="flex flex-col items-center">
                  <span className="text-xs font-bold text-accent">{onlineCount}</span>
                  <Wifi className="w-4 h-4 text-accent" />
                </div>
              </button>
            </TooltipTrigger>
            <TooltipContent side="left">
              {onlineCount} online agora
            </TooltipContent>
          </Tooltip>
        </div>
      );
    }
    
    return null;
  };

  // Dock component for left/right layouts
  const DockSidebar = ({ position }: { position: "left" | "right" }) => (
    <TooltipProvider delayDuration={100}>
      <div className={`fixed top-0 ${position === "left" ? "left-0" : "right-0"} h-full w-20 bg-card/90 backdrop-blur-xl border-${position === "left" ? "r" : "l"} border-primary/20 z-50 flex flex-col items-center py-6 gap-2`}>
        {/* Logo - clicável para home */}
        <Link to="/" className="mb-6 flex flex-col items-center group">
          <img src={warfaceLogo} alt="Logo" className="w-10 h-10 hover:scale-110 transition-transform" />
          <span className="text-[10px] font-bold text-white group-hover:text-primary transition-colors mt-1">OBERON</span>
        </Link>

        {/* Nav Links */}
        <div className="flex-1 flex flex-col gap-2">
          {navLinks.map((link) => (
            <Tooltip key={link.id}>
              <TooltipTrigger asChild>
                <button
                  onClick={() => link.action ? link.action() : handleNavClick(link.id)}
                  className="w-12 h-12 rounded-xl flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all duration-300"
                >
                  <link.icon className="w-5 h-5" />
                </button>
              </TooltipTrigger>
              <TooltipContent side={position === "left" ? "right" : "left"} className="bg-card border-primary/30 text-foreground">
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
                  className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 ${
                    location.pathname === link.to 
                      ? "text-primary bg-primary/10" 
                      : "text-muted-foreground hover:text-primary hover:bg-primary/10"
                  }`}
                >
                  <link.icon className="w-5 h-5" />
                </Link>
              </TooltipTrigger>
              <TooltipContent side={position === "left" ? "right" : "left"} className="bg-card border-primary/30 text-foreground">
                {link.label}
              </TooltipContent>
            </Tooltip>
          ))}
        </div>

        {/* Status Indicators - Fixed at bottom right of dock */}
        <StatusIndicators position="dock" />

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
                  <TooltipContent side={position === "left" ? "right" : "left"} className="bg-card border-primary/30 text-foreground">
                    Admin
                  </TooltipContent>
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
                <TooltipContent side={position === "left" ? "right" : "left"} className="bg-card border-primary/30 text-foreground">
                  Sair
                </TooltipContent>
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
              <TooltipContent side={position === "left" ? "right" : "left"} className="bg-card border-primary/30 text-foreground">
                Entrar
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>
    </TooltipProvider>
  );

  // Bottom Bar component
  const BottomBar = () => (
    <>
      {/* Top header bar with status - Fixed position */}
      <header className="fixed top-0 left-0 right-0 z-50 border-b border-primary/20 bg-background/80 backdrop-blur-xl">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 group">
            <img src={warfaceLogo} alt="Logo" className="w-8 h-8" />
            <span className="text-xl font-black text-white group-hover:text-primary transition-colors">OBERON</span>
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
      
      {/* Bottom navigation bar */}
      <div className="fixed bottom-0 left-0 right-0 h-16 bg-card/90 backdrop-blur-xl border-t border-primary/20 z-50">
        <div className="h-full flex items-center justify-center gap-1 px-2">
          {/* Home */}
          <button
            onClick={() => navigate("/")}
            className={`flex-1 max-w-[70px] h-12 rounded-xl flex flex-col items-center justify-center transition-all duration-300 gap-0.5 ${
              location.pathname === "/" 
                ? "text-primary bg-primary/10" 
                : "text-muted-foreground hover:text-primary hover:bg-primary/10"
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[9px]">Início</span>
          </button>
          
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
    </>
  );

  // Top Bar component
  const TopBar = () => (
    <TooltipProvider delayDuration={100}>
      <header className="fixed top-0 left-0 right-0 z-50 bg-card/90 backdrop-blur-xl border-b border-primary/20">
        <div className="container mx-auto px-4">
          <div className="h-16 flex items-center justify-between gap-4">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2 group shrink-0">
              <img src={warfaceLogo} alt="Logo" className="w-8 h-8" />
              <span className="text-xl font-black text-white group-hover:text-primary transition-colors hidden sm:block">OBERON</span>
            </Link>

            {/* Nav Links */}
            <nav className="flex-1 flex items-center justify-center gap-1">
              {navLinks.slice(0, 4).map((link) => (
                <Tooltip key={link.id}>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => link.action ? link.action() : handleNavClick(link.id)}
                      className="h-10 px-3 rounded-lg flex items-center gap-2 text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all duration-300"
                    >
                      <link.icon className="w-4 h-4" />
                      <span className="text-sm hidden md:block">{link.label}</span>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="bg-card border-primary/30 text-foreground md:hidden">
                    {link.label}
                  </TooltipContent>
                </Tooltip>
              ))}

              <div className="h-6 w-px bg-primary/20 mx-1 hidden sm:block" />

              {pageLinks.map((link) => (
                <Tooltip key={link.to}>
                  <TooltipTrigger asChild>
                    <Link
                      to={link.to}
                      className={`h-10 px-3 rounded-lg flex items-center gap-2 transition-all duration-300 ${
                        location.pathname === link.to 
                          ? "text-primary bg-primary/10" 
                          : "text-muted-foreground hover:text-primary hover:bg-primary/10"
                      }`}
                    >
                      <link.icon className="w-4 h-4" />
                      <span className="text-sm hidden md:block">{link.label}</span>
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="bg-card border-primary/30 text-foreground md:hidden">
                    {link.label}
                  </TooltipContent>
                </Tooltip>
              ))}
            </nav>

            {/* Right section: Status + User */}
            <div className="flex items-center gap-3 shrink-0">
              {/* Server Status */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex items-center gap-1.5">
                    <div className={`w-2.5 h-2.5 rounded-full ${serverStatus === "online" ? "bg-green-500 animate-pulse" : "bg-red-500"}`} />
                    <Server className="w-4 h-4 text-muted-foreground hidden sm:block" />
                  </div>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="bg-card border-primary/30 text-foreground">
                  Servidor {serverStatus === "online" ? "Online" : "Offline"}
                </TooltipContent>
              </Tooltip>

              {/* Online Count */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => setShowOnlineModal(true)}
                    className="flex items-center gap-1.5 text-sm text-accent hover:text-accent/80 transition-colors"
                  >
                    <Wifi className="w-4 h-4" />
                    <span>{onlineCount}</span>
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="bg-card border-primary/30 text-foreground">
                  {onlineCount} online agora
                </TooltipContent>
              </Tooltip>

              <div className="h-6 w-px bg-primary/20 hidden sm:block" />

              {/* User Actions */}
              {user ? (
                <>
                  {isAdmin && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          onClick={() => navigate("/admin")}
                          className="h-10 w-10 rounded-lg flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all duration-300"
                        >
                          <Shield className="w-5 h-5" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="bg-card border-primary/30 text-foreground">
                        Admin
                      </TooltipContent>
                    </Tooltip>
                  )}
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        onClick={signOut}
                        className="h-10 w-10 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all duration-300"
                      >
                        <LogOut className="w-5 h-5" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="bg-card border-primary/30 text-foreground">
                      Sair
                    </TooltipContent>
                  </Tooltip>
                </>
              ) : (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => navigate("/auth")}
                      className="h-10 px-4 rounded-lg flex items-center gap-2 bg-primary text-primary-foreground hover:bg-primary/90 transition-all duration-300"
                    >
                      <User className="w-4 h-4" />
                      <span className="text-sm hidden sm:block">Entrar</span>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="bg-card border-primary/30 text-foreground sm:hidden">
                    Entrar
                  </TooltipContent>
                </Tooltip>
              )}
            </div>
          </div>
        </div>
      </header>
    </TooltipProvider>
  );

  // Hamburger Menu Overlay
  const MenuOverlay = () => (
    <>
      {isMenuOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60]" onClick={() => setIsMenuOpen(false)} />
      )}
      <div className={`fixed top-0 right-0 h-full w-80 bg-card/95 backdrop-blur-xl border-l border-primary/20 z-[70] transform transition-transform duration-300 ${isMenuOpen ? "translate-x-0" : "translate-x-full"}`}>
        <div className="p-6">
          <div className="flex items-center justify-between mb-8">
            <span className="text-lg font-bold text-primary">Menu</span>
            <button onClick={() => setIsMenuOpen(false)} className="w-10 h-10 rounded-xl bg-muted/50 flex items-center justify-center hover:bg-primary/10 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-2">
            {navLinks.map((link) => (
              <button
                key={link.id}
                onClick={() => { link.action ? link.action() : handleNavClick(link.id); setIsMenuOpen(false); }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all"
              >
                <link.icon className="w-5 h-5" />
                <span>{link.label}</span>
              </button>
            ))}

            <div className="h-px bg-border my-4" />

            {pageLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setIsMenuOpen(false)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  location.pathname === link.to 
                    ? "text-primary bg-primary/10" 
                    : "text-muted-foreground hover:text-primary hover:bg-primary/10"
                }`}
              >
                <link.icon className="w-5 h-5" />
                <span>{link.label}</span>
              </Link>
            ))}

            <div className="h-px bg-border my-4" />

            {user ? (
              <>
                {isAdmin && (
                  <button
                    onClick={() => { navigate("/admin"); setIsMenuOpen(false); }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all"
                  >
                    <Shield className="w-5 h-5" />
                    <span>Painel Admin</span>
                  </button>
                )}
                <button
                  onClick={() => { signOut(); setIsMenuOpen(false); }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
                >
                  <LogOut className="w-5 h-5" />
                  <span>Sair</span>
                </button>
              </>
            ) : (
              <Button onClick={() => { navigate("/auth"); setIsMenuOpen(false); }} className="w-full gap-2">
                <User className="w-4 h-4" />
                Entrar / Criar Conta
              </Button>
            )}
          </div>
        </div>
      </div>
    </>
  );

  // Render based on layout
  if (navLayout === "dock-left") {
    return (
      <>
        <DockSidebar position="left" />
        <MenuOverlay />
        <OnlineUsersModal open={showOnlineModal} onOpenChange={setShowOnlineModal} />
      </>
    );
  }

  if (navLayout === "dock-right") {
    return (
      <>
        <DockSidebar position="right" />
        <MenuOverlay />
        <OnlineUsersModal open={showOnlineModal} onOpenChange={setShowOnlineModal} />
      </>
    );
  }

  if (navLayout === "bottom-bar") {
    return (
      <>
        <BottomBar />
        <MenuOverlay />
        <OnlineUsersModal open={showOnlineModal} onOpenChange={setShowOnlineModal} />
      </>
    );
  }

  if (navLayout === "top-bar") {
    return (
      <>
        <TopBar />
        <MenuOverlay />
        <OnlineUsersModal open={showOnlineModal} onOpenChange={setShowOnlineModal} />
      </>
    );
  }

  // Default: No navigation shown (hamburger is in EsportsLayout header)
  return <MenuOverlay />;
};

export default EsportsNavigation;
