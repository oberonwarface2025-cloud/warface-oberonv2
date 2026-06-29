import { useState, useEffect } from "react";
import { Download, User, Ban, Crown, Sword, Gift, Home, Newspaper, Bell, UsersRound, Menu, X } from "lucide-react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import originIcon from "@/assets/origin-icon.png.asset.json";
import originWordmark from "@/assets/origin-wordmark.png.asset.json";
import { useLanguage } from "@/contexts/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import ProfileMenu from "@/components/ProfileMenu";

const OriginHeader = () => {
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
      .channel("origin-header-settings")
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
      <div className="bg-[hsl(20_15%_8%)] border-b border-primary/30">
        <div className="container mx-auto px-4 py-1.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-[10px] tracking-[0.4em] uppercase origin-body font-semibold text-primary">
            <span className="hidden sm:inline">ORIGIN · ELITE OPERATIONS NETWORK</span>
            <span className="sm:hidden">ORIGIN · NET</span>
          </div>
          <div className="flex items-center gap-3 text-[10px] tracking-widest uppercase text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${serverStatus === "online" ? "bg-primary origin-pulse-dot" : "bg-destructive"}`} />
              <span className="hidden sm:inline">{serverStatus === "online" ? "SERVIDORES ONLINE" : "SERVIDORES OFFLINE"}</span>
              <span className="sm:hidden">{serverStatus === "online" ? "ON" : "OFF"}</span>
            </div>
          </div>
        </div>
      </div>

      <nav className="bg-background/90 backdrop-blur-xl border-b-2 border-primary/40 origin-header-glow">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            {/* Logo: icon + wordmark image (font from original logo) */}
            <Link to="/" className="flex items-center gap-3 group shrink-0">
              <div className="relative">
                <div className="absolute -inset-2 bg-primary/30 blur-xl opacity-60 group-hover:opacity-100 transition-opacity" />
                <img
                  src={originIcon.url}
                  alt="Origin"
                  width={42}
                  height={42}
                  className="relative w-10 h-10 object-contain drop-shadow-[0_0_10px_hsl(var(--primary)/0.7)]"
                />
              </div>
              <img
                src={originWordmark.url}
                alt="ORIGIN"
                className="h-6 md:h-7 w-auto object-contain drop-shadow-[0_0_8px_hsl(var(--primary)/0.35)]"
              />
            </Link>

            {/* Desktop Nav */}
            <div className="hidden lg:flex items-center gap-1">
              {navLinks.map((link) => (
                <button
                  key={link.id}
                  onClick={() => handleNavClick(link.id)}
                  className="relative px-3 py-2 origin-body text-xs font-bold uppercase tracking-[0.22em] text-muted-foreground hover:text-primary transition-colors group"
                >
                  {link.label}
                  <span className="absolute left-3 right-3 bottom-1 h-px bg-primary scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
                </button>
              ))}
              {pageLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="relative px-3 py-2 origin-body text-xs font-bold uppercase tracking-[0.22em] text-muted-foreground hover:text-primary transition-colors group"
                >
                  {link.label}
                  <span className="absolute left-3 right-3 bottom-1 h-px bg-primary scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
                </Link>
              ))}
            </div>

            {/* Right actions */}
            <div className="flex items-center gap-2 shrink-0">
              <LanguageSwitcher />

              <div className="hidden md:block">
                {user ? (
                  <ProfileMenu />
                ) : (
                  <Button
                    size="sm"
                    onClick={() => navigate("/auth")}
                    className="gap-2 origin-display text-sm bg-primary hover:bg-primary/90 text-primary-foreground rounded-none origin-clip px-5 shadow-[0_0_20px_hsl(var(--primary)/0.5)] hover:shadow-[0_0_32px_hsl(var(--primary)/0.8)]"
                  >
                    <User className="w-4 h-4" />
                    ENTRAR
                  </Button>
                )}
              </div>

              <button
                className="lg:hidden w-10 h-10 flex items-center justify-center bg-secondary border border-primary/40 origin-clip"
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
                  className="flex items-center gap-2 px-3 py-3 bg-secondary border border-primary/20 origin-display text-base text-foreground hover:bg-primary/10 hover:border-primary transition-all"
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
                  className="flex items-center gap-2 px-3 py-3 bg-secondary border border-primary/20 origin-display text-base text-foreground hover:bg-primary/10 hover:border-primary transition-all"
                >
                  <link.icon className="w-4 h-4 text-primary" />
                  {link.label}
                </Link>
              ))}
            </div>
            {!user && (
              <Button onClick={() => navigate("/auth")} className="w-full origin-display text-base bg-primary text-primary-foreground rounded-none gap-2 mt-2">
                <User className="w-4 h-4" /> ENTRAR
              </Button>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
};

export default OriginHeader;
