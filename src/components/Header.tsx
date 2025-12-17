import { useState, useEffect } from "react";
import { Menu, X, Download, Shield, LogOut, User, Target, Ban, ShoppingCart, FileText, Crown, Smartphone } from "lucide-react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [serverStatus, setServerStatus] = useState<"online" | "offline">("online");
  const { user, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isHomePage = location.pathname === "/";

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

    // Subscribe to realtime updates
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
    { id: "home", label: "Início" },
    { id: "download", label: "Download" },
  ];

  const pageLinks = [
    { to: "/shop", label: "Loja VIP", icon: Crown },
    { id: "news", label: "Notícias", isSection: true },
    { id: "updates", label: "Atualizações", isSection: true },
    { id: "community", label: "Comunidade", isSection: true },
    { id: "clans", label: "Ranking Clãs", isSection: true },
    { to: "/bans", label: "Banidos", icon: Ban },
    { to: "/install", label: "App Mobile", icon: Smartphone },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-border/30 backdrop-blur-md bg-background/90">
      <nav className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2 sm:gap-4">
            <Link to="/" className="flex items-center gap-2">
              <Target className="w-6 h-6 sm:w-7 sm:h-7 text-primary" />
              <span className="text-xl sm:text-2xl font-black tracking-tight text-white">WARFACE</span>
              <span className="bg-primary text-primary-foreground text-[10px] sm:text-xs font-bold px-1.5 sm:px-2 py-0.5 sm:py-1 rounded">OBERON</span>
            </Link>
            
            {/* Server Status - Desktop */}
            <div className="hidden md:flex items-center gap-2 bg-muted/50 px-3 py-1.5 rounded-full border border-border/50">
              <div className={`w-2 h-2 rounded-full ${serverStatus === "online" ? "bg-green-500 animate-pulse" : "bg-red-500"}`} />
              <span className="text-xs text-muted-foreground">Servidor</span>
              <span className={`text-xs font-medium ${serverStatus === "online" ? "text-green-500" : "text-red-500"}`}>
                {serverStatus === "online" ? "Online" : "Offline"}
              </span>
            </div>
            
            {/* Server Status - Mobile */}
            <div className="flex md:hidden items-center gap-1.5 bg-muted/50 px-2 py-1 rounded-full border border-border/50">
              <div className={`w-2 h-2 rounded-full ${serverStatus === "online" ? "bg-green-500 animate-pulse" : "bg-red-500"}`} />
              <span className={`text-[10px] font-medium ${serverStatus === "online" ? "text-green-500" : "text-red-500"}`}>
                {serverStatus === "online" ? "Online" : "Offline"}
              </span>
            </div>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => (
              <button
                key={link.id}
                onClick={() => handleNavClick(link.id)}
                className="px-3 py-2 text-sm text-muted-foreground hover:text-white transition-colors"
              >
                {link.label}
              </button>
            ))}
            
            {pageLinks.map((link) => (
              link.isSection ? (
                <button
                  key={link.id}
                  onClick={() => handleNavClick(link.id!)}
                  className="px-3 py-2 text-sm text-muted-foreground hover:text-white transition-colors"
                >
                  {link.label}
                </button>
              ) : (
                <Link
                  key={link.to}
                  to={link.to!}
                  className="px-3 py-2 text-sm text-muted-foreground hover:text-white transition-colors"
                >
                  {link.label}
                </Link>
              )
            ))}
            
            <Button size="sm" className="ml-2 bg-primary hover:bg-primary/90 text-primary-foreground font-bold">
              <Download className="w-4 h-4 mr-1" />
              BAIXAR
            </Button>
            
            {user ? (
              <>
                {isAdmin && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate("/admin")}
                    className="ml-2 gap-1 border-border/50"
                  >
                    <Shield className="w-4 h-4" />
                    Admin
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={signOut}
                  className="ml-1 gap-1 text-muted-foreground"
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
                className="ml-2 gap-1 text-muted-foreground"
              >
                <User className="w-4 h-4" />
                Entrar
              </Button>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="lg:hidden text-white"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="lg:hidden mt-4 pb-4 space-y-2 animate-fade-in border-t border-border/30 pt-4">
            {navLinks.map((link) => (
              <button
                key={link.id}
                onClick={() => handleNavClick(link.id)}
                className="block w-full text-left px-3 py-2 text-sm text-muted-foreground hover:text-white transition-colors"
              >
                {link.label}
              </button>
            ))}
            
            {pageLinks.map((link) => (
              link.isSection ? (
                <button
                  key={link.id}
                  onClick={() => {
                    handleNavClick(link.id!);
                    setIsMenuOpen(false);
                  }}
                  className="block w-full text-left px-3 py-2 text-sm text-muted-foreground hover:text-white transition-colors"
                >
                  {link.label}
                </button>
              ) : (
                <Link
                  key={link.to}
                  to={link.to!}
                  onClick={() => setIsMenuOpen(false)}
                  className="block px-3 py-2 text-sm text-muted-foreground hover:text-white transition-colors"
                >
                  {link.label}
                </Link>
              )
            ))}
            
            <div className="pt-2 space-y-2">
              <Button size="sm" className="w-full bg-primary hover:bg-primary/90">
                <Download className="w-4 h-4 mr-2" />
                BAIXAR
              </Button>
              
              {user ? (
                <>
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
                      Admin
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
                    Sair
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
                  Entrar
                </Button>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
};

export default Header;