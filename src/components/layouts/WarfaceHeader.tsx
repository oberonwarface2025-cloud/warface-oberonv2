import { useState, useEffect } from "react";
import { Download, User, Ban, Crown, Sword, Gift, Home, Newspaper, Bell, UsersRound, Menu, X } from "lucide-react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import warfaceLogo from "@/assets/warface-logo.png";
import { useLanguage } from "@/contexts/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import ProfileMenu from "@/components/ProfileMenu";

const WarfaceHeader = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [serverStatus, setServerStatus] = useState<"online" | "offline">("online");

  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const isHomePage = location.pathname === "/";

  useEffect(() => {
    const fetchSettings = async () => {
      const { data } = await supabase
        .from("site_settings")
        .select("key, value")
        .eq("key", "server_status");
      data?.forEach(item => {
        if (item.key === "server_status") setServerStatus(item.value as "online" | "offline");
      });
    };
    fetchSettings();

    const channel = supabase
      .channel('warface-header-settings')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_settings' }, (payload: any) => {
        if (payload.new?.key === "server_status") setServerStatus(payload.new.value as "online" | "offline");
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const handleNavClick = (id: string) => {
    if (isHomePage) document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    else navigate(`/#${id}`);
    setIsMenuOpen(false);
  };

  const scrollToDownload = () => {
    if (isHomePage) document.getElementById("download")?.scrollIntoView({ behavior: "smooth" });
    else navigate("/#download");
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

  return (
    <header className="fixed top-0 left-0 right-0 z-50">
      {/* Top accent bar */}
      <div className="h-1 bg-gradient-to-r from-primary via-primary/50 to-primary relative overflow-hidden">
        <div className="absolute inset-0 warface-line-sweep opacity-60" />
      </div>

      <nav className="bg-background/95 backdrop-blur-md border-b-2 border-primary/30 shadow-[0_4px_30px_hsl(var(--primary)/0.15)]">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between gap-4">

            {/* Logo */}
            <Link to="/" className="flex items-center gap-3 group">
              <div className="relative">
                <div className="absolute -inset-1 bg-primary/20 blur-md group-hover:bg-primary/40 transition-all" />
                <div className="relative w-11 h-11 flex items-center justify-center bg-secondary border-2 border-primary/40 warface-corner-cut">
                  <img src={warfaceLogo} alt="WARFACE" width={32} height={32} className="w-8 h-8 object-contain" />
                </div>
              </div>
              <div className="flex flex-col leading-none">
                <span className="warface-stencil text-2xl font-black text-foreground warface-glow-text">
                  WARFACE
                </span>
                <span className="text-[9px] tracking-[0.4em] text-primary font-saira font-bold uppercase mt-0.5">
                  ELITE COMBAT
                </span>
              </div>
            </Link>

            {/* Desktop Nav */}
            <div className="hidden lg:flex items-center gap-1">
              {navLinks.map((link) => (
                <button
                  key={link.id}
                  onClick={() => handleNavClick(link.id)}
                  className="relative px-3 py-2 text-xs font-bold uppercase tracking-wider font-saira text-muted-foreground hover:text-primary transition-colors group"
                >
                  {link.label}
                  <span className="absolute left-3 right-3 bottom-1 h-0.5 bg-primary scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
                </button>
              ))}
              {pageLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="relative px-3 py-2 text-xs font-bold uppercase tracking-wider font-saira text-muted-foreground hover:text-primary transition-colors group"
                >
                  {link.label}
                  <span className="absolute left-3 right-3 bottom-1 h-0.5 bg-primary scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
                </Link>
              ))}
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-2">
              <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-secondary border border-primary/20 warface-clip">
                <div className={`w-2 h-2 rounded-full ${serverStatus === "online" ? "bg-green-500 warface-pulse-ring" : "bg-red-500"}`} />
                <span className="text-[10px] font-saira font-bold uppercase tracking-widest text-muted-foreground">
                  {serverStatus === "online" ? "ONLINE" : "OFFLINE"}
                </span>
              </div>

              <LanguageSwitcher />

              <Button
                size="sm"
                onClick={scrollToDownload}
                className="hidden md:flex gap-2 warface-stencil bg-primary hover:bg-primary/90 text-primary-foreground border border-primary shadow-[0_0_20px_hsl(var(--primary)/0.4)] hover:shadow-[0_0_30px_hsl(var(--primary)/0.6)] rounded-none warface-clip-tab"
              >
                <Download className="w-4 h-4" />
                DEPLOY
              </Button>

              <div className="hidden lg:block">
                {user ? <ProfileMenu /> : (
                  <Button
                    size="sm"
                    onClick={() => navigate("/auth")}
                    className="gap-2 warface-stencil bg-secondary hover:bg-primary text-foreground hover:text-primary-foreground border border-primary/40 rounded-none"
                  >
                    <User className="w-4 h-4" />
                    LOGIN
                  </Button>
                )}
              </div>

              <button
                className="lg:hidden w-10 h-10 flex items-center justify-center bg-secondary border border-primary/30 warface-corner-cut"
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                aria-label="Menu"
              >
                {isMenuOpen ? <X className="w-5 h-5 text-primary" /> : <Menu className="w-5 h-5 text-primary" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        <div className={`lg:hidden overflow-hidden transition-all duration-300 ${isMenuOpen ? "max-h-[80vh]" : "max-h-0"}`}>
          <div className="container mx-auto px-4 py-4 space-y-2 border-t border-primary/20">
            <div className="grid grid-cols-2 gap-2">
              {navLinks.map((link) => (
                <button
                  key={link.id}
                  onClick={() => handleNavClick(link.id)}
                  className="flex items-center gap-2 px-3 py-3 bg-secondary border border-primary/20 warface-stencil text-xs text-foreground hover:bg-primary/10 hover:border-primary transition-all"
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
                  className="flex items-center gap-2 px-3 py-3 bg-secondary border border-primary/20 warface-stencil text-xs text-foreground hover:bg-primary/10 hover:border-primary transition-all"
                >
                  <link.icon className="w-4 h-4 text-primary" />
                  {link.label}
                </Link>
              ))}
            </div>
            <div className="flex gap-2 pt-2">
              <Button onClick={scrollToDownload} className="flex-1 warface-stencil bg-primary text-primary-foreground rounded-none gap-2">
                <Download className="w-4 h-4" /> DEPLOY
              </Button>
              {!user && (
                <Button onClick={() => navigate("/auth")} variant="outline" className="flex-1 warface-stencil rounded-none gap-2 border-primary/40">
                  <User className="w-4 h-4" /> LOGIN
                </Button>
              )}
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
};

export default WarfaceHeader;
