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
  const [scrolled, setScrolled] = useState(false);
  const [clock, setClock] = useState("");

  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const isHomePage = location.pathname === "/";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const tick = () => {
      const d = new Date();
      const hh = String(d.getUTCHours()).padStart(2, "0");
      const mm = String(d.getUTCMinutes()).padStart(2, "0");
      const ss = String(d.getUTCSeconds()).padStart(2, "0");
      setClock(`${hh}:${mm}:${ss} UTC`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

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
    return () => { supabase.removeChannel(channel); };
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
      {/* Top intel bar */}
      <div className="bg-[hsl(20_18%_5%)] border-b border-primary/25">
        <div className="container mx-auto px-4 py-1 flex items-center justify-between gap-4 text-[10px] tracking-[0.35em] uppercase origin-body font-semibold">
          <div className="flex items-center gap-4 text-primary/90">
            <span className="hidden md:inline">LAT −23.5505°</span>
            <span className="hidden md:inline text-muted-foreground/60">|</span>
            <span className="hidden md:inline">LON −46.6333°</span>
            <span className="md:hidden">ORG · NET</span>
          </div>
          <div className="flex items-center gap-4 text-muted-foreground">
            <span className="hidden sm:inline text-primary/80">{clock || "--:--:-- UTC"}</span>
            <div className="flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${serverStatus === "online" ? "bg-primary origin-pulse-dot" : "bg-destructive"}`} />
              <span>{serverStatus === "online" ? "OPS · LIVE" : "OPS · DOWN"}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main nav */}
      <nav className={`relative border-b border-primary/20 origin-header-glow transition-all duration-300 ${scrolled ? "bg-background/95 backdrop-blur-xl py-1.5" : "bg-background/70 backdrop-blur-md py-3"}`}>
        {/* underline stripe */}
        <div className="absolute inset-x-0 -bottom-px h-[2px] bg-gradient-to-r from-transparent via-primary/60 to-transparent" />

        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between gap-6">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-3 group shrink-0">
              <div className="relative">
                <div className="absolute -inset-2 bg-primary/30 blur-xl opacity-60 group-hover:opacity-100 transition-opacity" />
                <img
                  src={originIcon.url}
                  alt="Origin"
                  width={40}
                  height={40}
                  className={`relative object-contain drop-shadow-[0_0_10px_hsl(var(--primary)/0.7)] transition-all ${scrolled ? "w-8 h-8" : "w-10 h-10"}`}
                />
              </div>
              <div className="flex flex-col leading-none">
                <img
                  src={originWordmark.url}
                  alt="ORIGIN"
                  className={`w-auto object-contain drop-shadow-[0_0_8px_hsl(var(--primary)/0.35)] transition-all ${scrolled ? "h-5" : "h-6 md:h-7"}`}
                />
                <span className="hidden md:block origin-numtag mt-1 pl-[2px] text-[9px]">EST · 2026 / OPS DIVISION</span>
              </div>
            </Link>

            {/* Desktop Nav */}
            <div className="hidden lg:flex items-center">
              {navLinks.concat(pageLinks.map(p => ({ id: p.to, label: p.label, icon: p.icon }))).map((link, i, arr) => {
                const isPage = typeof link.id === "string" && link.id.startsWith("/");
                const content = (
                  <>
                    <span className="origin-numtag text-primary/60 mr-2 text-[9px]">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="origin-body text-[11px] font-bold uppercase tracking-[0.28em] text-muted-foreground group-hover:text-primary transition-colors">
                      {link.label}
                    </span>
                    <span className="absolute left-4 right-4 -bottom-[1px] h-[2px] bg-primary scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
                  </>
                );
                return isPage ? (
                  <Link key={link.id} to={link.id as string} className="relative flex items-center px-3 py-2 group">
                    {content}
                    {i < arr.length - 1 && <span className="absolute right-0 top-1/2 -translate-y-1/2 w-px h-3 bg-primary/20" />}
                  </Link>
                ) : (
                  <button key={link.id} onClick={() => handleNavClick(link.id as string)} className="relative flex items-center px-3 py-2 group">
                    {content}
                    {i < arr.length - 1 && <span className="absolute right-0 top-1/2 -translate-y-1/2 w-px h-3 bg-primary/20" />}
                  </button>
                );
              })}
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
                    className="gap-2 origin-display text-sm bg-primary hover:bg-primary/90 text-primary-foreground rounded-none origin-clip px-5 shadow-[0_0_20px_hsl(var(--primary)/0.5)] hover:shadow-[0_0_32px_hsl(var(--primary)/0.85)]"
                  >
                    <User className="w-4 h-4" />
                    ACESSAR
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
                <User className="w-4 h-4" /> ACESSAR
              </Button>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
};

export default OriginHeader;
