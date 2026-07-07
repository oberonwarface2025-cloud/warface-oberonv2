import { useState, useEffect } from "react";
import { Menu, X, User, Home, Newspaper, Bell, UsersRound, Download, Crown, Ban, Sword, Gift } from "lucide-react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import originIcon from "@/assets/origin-icon.png.asset.json";
import originWordmark from "@/assets/origin-wordmark.png.asset.json";
import { useLanguage } from "@/contexts/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import ProfileMenu from "@/components/ProfileMenu";

const OriginHeader = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const isHomePage = location.pathname === "/";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleNavClick = (id: string) => {
    if (isHomePage) document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    else navigate(`/#${id}`);
    setIsMenuOpen(false);
  };

  const scrollLinks = [
    { id: "home", label: t("nav.home"), icon: Home },
    { id: "download", label: t("nav.download"), icon: Download },
    { id: "news", label: t("nav.news"), icon: Newspaper },
    { id: "updates", label: t("nav.updates"), icon: Bell },
    { id: "community", label: t("nav.community"), icon: UsersRound },
  ];

  const pageLinks = [
    { to: "/shop", label: t("nav.shop"), icon: Crown },
    { to: "/weapons", label: t("nav.weapons"), icon: Sword },
    { to: "/sorteios", label: t("nav.raffles"), icon: Gift },
    { to: "/bans", label: t("nav.bans"), icon: Ban },
  ];

  // Top-bar main categories (compact, Warzone-style)
  const topCategories = [
    { key: "shop", label: t("nav.shop"), href: "/shop", type: "page" as const },
    { key: "weapons", label: t("nav.weapons"), href: "/weapons", type: "page" as const },
    { key: "download", label: t("nav.download"), id: "download", type: "scroll" as const },
    { key: "news", label: t("nav.news"), id: "news", type: "scroll" as const },
    { key: "sorteios", label: t("nav.raffles"), href: "/sorteios", type: "page" as const },
  ];

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? "bg-background/95 backdrop-blur-xl" : "bg-gradient-to-b from-background/90 via-background/70 to-transparent"}`}>
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex items-center gap-4 md:gap-6 h-16 md:h-[72px]">
          {/* Hamburger */}
          <button
            className="w-10 h-10 flex items-center justify-center text-foreground hover:text-primary transition-colors"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="Menu"
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>

          {/* Divider */}
          <span className="hidden md:block w-px h-8 bg-foreground/20" />

          {/* Logo (icon + wordmark) */}
          <Link to="/" className="flex items-center gap-2 group shrink-0">
            <img
              src={originIcon.url}
              alt="Origin"
              className="w-10 h-10 md:w-12 md:h-12 object-contain drop-shadow-[0_0_18px_hsl(var(--primary)/0.9)] group-hover:scale-105 transition-transform"
            />
            <span
              className="origin-display text-xl md:text-3xl tracking-[0.28em] text-foreground drop-shadow-[0_0_14px_hsl(var(--primary)/0.7)] group-hover:text-primary transition-colors"
              style={{ textShadow: "0 0 12px hsl(var(--primary) / 0.6)" }}
            >
              ORIGIN
            </span>
          </Link>

          {/* Divider */}
          <span className="hidden lg:block w-px h-8 bg-foreground/20" />

          {/* Inline categories (desktop) */}
          <nav className="hidden lg:flex items-center gap-1 flex-1">
            {topCategories.map((c) =>
              c.type === "page" ? (
                <Link
                  key={c.key}
                  to={c.href!}
                  className="px-3 py-2 origin-body text-[12px] font-bold uppercase tracking-[0.22em] text-foreground/90 hover:text-primary transition-colors relative group"
                >
                  {c.label}
                  <span className="absolute left-3 right-3 -bottom-1 h-[2px] bg-primary scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
                </Link>
              ) : (
                <button
                  key={c.key}
                  onClick={() => handleNavClick(c.id!)}
                  className="px-3 py-2 origin-body text-[12px] font-bold uppercase tracking-[0.22em] text-foreground/90 hover:text-primary transition-colors relative group"
                >
                  {c.label}
                  <span className="absolute left-3 right-3 -bottom-1 h-[2px] bg-primary scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
                </button>
              )
            )}
          </nav>

          {/* Right side */}
          <div className="ml-auto flex items-center gap-2 md:gap-3">
            <LanguageSwitcher />
            {user ? (
              <ProfileMenu />
            ) : (
              <button
                onClick={() => navigate("/auth")}
                className="hidden sm:flex items-center gap-2 px-3 py-2 origin-body text-[12px] font-bold uppercase tracking-[0.25em] text-foreground hover:text-primary transition-colors"
              >
                <User className="w-4 h-4" />
                ENTRAR
              </button>
            )}
            <Button
              onClick={() => navigate("/shop")}
              className="origin-display text-[13px] md:text-sm bg-primary hover:bg-[hsl(24_100%_58%)] text-primary-foreground rounded-none px-4 md:px-6 py-2 h-10 md:h-11 tracking-[0.15em] shadow-[0_0_24px_hsl(var(--primary)/0.5)]"
            >
              LOJA
            </Button>
          </div>
        </div>
      </div>

      {/* Slide-out menu */}
      <div className={`overflow-hidden transition-all duration-300 border-t border-primary/20 bg-background/98 backdrop-blur-xl ${isMenuOpen ? "max-h-[85vh]" : "max-h-0"}`}>
        <div className="container mx-auto px-4 py-6">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-w-4xl">
            {scrollLinks.map((l) => (
              <button
                key={l.id}
                onClick={() => handleNavClick(l.id)}
                className="flex items-center gap-3 px-4 py-3 bg-secondary/60 border border-primary/20 hover:border-primary hover:bg-primary/10 origin-body font-bold uppercase tracking-[0.2em] text-sm text-foreground transition-all"
              >
                <l.icon className="w-4 h-4 text-primary" />
                {l.label}
              </button>
            ))}
            {pageLinks.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setIsMenuOpen(false)}
                className="flex items-center gap-3 px-4 py-3 bg-secondary/60 border border-primary/20 hover:border-primary hover:bg-primary/10 origin-body font-bold uppercase tracking-[0.2em] text-sm text-foreground transition-all"
              >
                <l.icon className="w-4 h-4 text-primary" />
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
};

export default OriginHeader;
