import { useState, useEffect } from "react";
import { Download, User, Ban, Crown, Sword, Gift, Home, Newspaper, Bell, UsersRound, Menu, X, Shield } from "lucide-react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import weLogo from "@/assets/warface-evolution-logo.png";
import { useLanguage } from "@/contexts/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import ProfileMenu from "@/components/ProfileMenu";

const WarfaceEvolutionHeader = () => {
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
      data?.forEach((item) => {
        if (item.key === "server_status") setServerStatus(item.value as "online" | "offline");
      });
    };
    fetchSettings();

    const channel = supabase
      .channel("we-header-settings")
      .on("postgres_changes", { event: "*", schema: "public", table: "site_settings" }, (payload: any) => {
        if (payload.new?.key === "server_status") setServerStatus(payload.new.value as "online" | "offline");
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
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
      {/* Top status ticker */}
      <div className="bg-primary/10 border-b border-primary/30 overflow-hidden">
        <div className="container mx-auto px-4 py-1.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-[10px] tracking-[0.3em] uppercase we-body font-bold text-primary">
            <Shield className="w-3 h-3" />
            <span className="hidden sm:inline">WARFACE EVOLUTION · NEXT-GEN OPS</span>
            <span className="sm:hidden">WE · OPS</span>
          </div>
          <div className="flex items-center gap-3 text-[10px] tracking-widest uppercase text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${serverStatus === "online" ? "bg-primary we-pulse-dot" : "bg-destructive"}`} />
              <span className="hidden sm:inline">{serverStatus === "online" ? "SERVERS ONLINE" : "SERVERS OFFLINE"}</span>
              <span className="sm:hidden">{serverStatus === "online" ? "ON" : "OFF"}</span>
            </div>
          </div>
        </div>
      </div>

      <nav className="bg-background/85 backdrop-blur-xl border-b border-primary/20">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-3 group">
              <div className="relative">
                <div className="absolute -inset-2 bg-primary/30 blur-xl opacity-50 group-hover:opacity-100 transition-opacity" />
                <img src={weLogo} alt="WARFACE EVOLUTION" width={44} height={44} className="relative w-11 h-11 object-contain drop-shadow-[0_0_12px_hsl(var(--primary)/0.6)]" />
              </div>
              <div className="flex flex-col leading-none">
                <span className="we-display text-2xl text-foreground we-glow">WARFACE</span>
                <span className="we-body text-[10px] tracking-[0.45em] text-primary font-bold uppercase mt-0.5">EVOLUTION</span>
              </div>
            </Link>

            {/* Desktop Nav */}
            <div className="hidden lg:flex items-center gap-1">
              {navLinks.map((link) => (
                <button
                  key={link.id}
                  onClick={() => handleNavClick(link.id)}
                  className="relative px-3 py-2 we-body text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground hover:text-primary transition-colors group"
                >
                  {link.label}
                  <span className="absolute left-3 right-3 bottom-1 h-px bg-primary scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
                </button>
              ))}
              {pageLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="relative px-3 py-2 we-body text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground hover:text-primary transition-colors group"
                >
                  {link.label}
                  <span className="absolute left-3 right-3 bottom-1 h-px bg-primary scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
                </Link>
              ))}
            </div>

            {/* Right actions */}
            <div className="flex items-center gap-2">
              <LanguageSwitcher />

              <Button
                size="sm"
                onClick={scrollToDownload}
                className="hidden md:flex gap-2 we-display text-base bg-primary hover:bg-primary/90 text-primary-foreground rounded-none we-clip-both shadow-[0_0_24px_hsl(var(--primary)/0.5)] hover:shadow-[0_0_36px_hsl(var(--primary)/0.8)]"
              >
                <Download className="w-4 h-4" />
                DEPLOY
              </Button>

              <div className="hidden lg:block">
                {user ? (
                  <ProfileMenu />
                ) : (
                  <Button
                    size="sm"
                    onClick={() => navigate("/auth")}
                    variant="outline"
                    className="gap-2 we-display text-base border border-primary/40 bg-secondary/60 hover:bg-primary/10 hover:border-primary text-foreground rounded-none"
                  >
                    <User className="w-4 h-4" />
                    LOGIN
                  </Button>
                )}
              </div>

              <button
                className="lg:hidden w-10 h-10 flex items-center justify-center bg-secondary border border-primary/30 we-clip-both"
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
                  className="flex items-center gap-2 px-3 py-3 bg-secondary border border-primary/20 we-display text-base text-foreground hover:bg-primary/10 hover:border-primary transition-all"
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
                  className="flex items-center gap-2 px-3 py-3 bg-secondary border border-primary/20 we-display text-base text-foreground hover:bg-primary/10 hover:border-primary transition-all"
                >
                  <link.icon className="w-4 h-4 text-primary" />
                  {link.label}
                </Link>
              ))}
            </div>
            <div className="flex gap-2 pt-2">
              <Button onClick={scrollToDownload} className="flex-1 we-display text-base bg-primary text-primary-foreground rounded-none gap-2">
                <Download className="w-4 h-4" /> DEPLOY
              </Button>
              {!user && (
                <Button onClick={() => navigate("/auth")} variant="outline" className="flex-1 we-display text-base rounded-none gap-2 border-primary/40">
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

export default WarfaceEvolutionHeader;
