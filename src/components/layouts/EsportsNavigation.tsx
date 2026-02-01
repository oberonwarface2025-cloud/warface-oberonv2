import { useState, useEffect } from "react";
import { Menu, X, Download, Shield, LogOut, User, Ban, Crown, Sword, Gift, Home, Newspaper, Bell, UsersRound } from "lucide-react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import warfaceLogo from "@/assets/warface-logo.png";

type NavLayout = "hamburger" | "dock-left" | "dock-right" | "bottom-bar";

const EsportsNavigation = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [navLayout, setNavLayout] = useState<NavLayout>("hamburger");
  
  const { user, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isHomePage = location.pathname === "/";

  useEffect(() => {
    const fetchSettings = async () => {
      const { data } = await supabase
        .from("site_settings")
        .select("key, value")
        .eq("key", "esports_layout")
        .maybeSingle();
      
      if (data?.value) {
        setNavLayout(data.value as NavLayout);
      }
    };
    fetchSettings();

    const channel = supabase
      .channel('esports-nav-settings')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'site_settings', filter: 'key=eq.esports_layout' },
        (payload: any) => {
          if (payload.new?.value) {
            setNavLayout(payload.new.value as NavLayout);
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
                onClick={() => link.action ? link.action() : handleNavClick(link.id)}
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
                className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 ${
                  location.pathname === link.to 
                    ? "text-primary bg-primary/10" 
                    : "text-muted-foreground hover:text-primary hover:bg-primary/10"
                }`}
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
      </>
    );
  }

  if (navLayout === "dock-right") {
    return (
      <>
        <DockSidebar position="right" />
        <MenuOverlay />
      </>
    );
  }

  if (navLayout === "bottom-bar") {
    return (
      <>
        <BottomBar />
        <MenuOverlay />
      </>
    );
  }

  // Default: No navigation shown (hamburger is in EsportsLayout header)
  return <MenuOverlay />;
};

export default EsportsNavigation;
