import { useState, useEffect } from "react";
import { Download, Shield, LogOut, User, Ban, Crown, Sword, Gift, Home, Newspaper, Bell, UsersRound, Radio } from "lucide-react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useOnlinePresence } from "@/hooks/useOnlinePresence";
import OnlineUsersModal from "@/components/OnlineUsersModal";
import warfaceLogo from "@/assets/warface-logo.png";
import { useLanguage } from "@/contexts/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import ProfileMenu from "@/components/ProfileMenu";

const CombatV2Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [serverStatus, setServerStatus] = useState<"online" | "offline">("online");
  const [showOnlineModal, setShowOnlineModal] = useState(false);

  const { user, isAdmin, signOut } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const onlineCount = useOnlinePresence();
  const isHomePage = location.pathname === "/";

  useEffect(() => {
    const fetchSettings = async () => {
      const { data } = await supabase
        .from("site_settings")
        .select("key, value")
        .eq("key", "server_status");

      if (data) {
        data.forEach(item => {
          if (item.key === "server_status") setServerStatus(item.value as "online" | "offline");
        });
      }
    };
    fetchSettings();

    const channel = supabase
      .channel('combat-v2-header-settings')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_settings' }, (payload: any) => {
        if (payload.new?.key === "server_status") setServerStatus(payload.new.value as "online" | "offline");
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const handleNavClick = (id: string) => {
    if (isHomePage) {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    } else {
      navigate(`/#${id}`);
    }
    setIsMenuOpen(false);
  };

  const scrollToDownload = () => {
    if (isHomePage) {
      document.getElementById("download")?.scrollIntoView({ behavior: "smooth" });
    } else {
      navigate("/#download");
    }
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
    <>
      <header className="fixed top-0 left-0 right-0 z-50">
        <div className="h-[2px] combat-v2-header-line" />
        
        <nav className="bg-[hsl(0,0%,2%)] border-b border-[hsl(0,0%,2%)] shadow-[0_4px_30px_hsl(0,0%,0%/0.5)]">
          <div className="container mx-auto px-4 py-2.5">
            <div className="flex items-center justify-between">
              
              <Link to="/" className="flex items-center gap-3 group relative">
                <div className="relative">
                  <div className="absolute -inset-3 bg-primary/15 rounded-lg blur-xl group-hover:bg-primary/30 transition-all duration-500" />
                  <div className="relative w-11 h-11 flex items-center justify-center rounded-lg bg-primary/10 border border-primary/30 group-hover:border-primary/60 transition-all duration-300">
                    <img 
                      src={warfaceLogo} 
                      alt="Oberon Project Logo" 
                      className="w-8 h-8 transition-all duration-500 group-hover:scale-110 drop-shadow-[0_0_8px_hsl(var(--primary)/0.5)]"
                    />
                  </div>
                </div>
                <div className="flex flex-col">
                  <span className="text-2xl font-black text-white font-teko uppercase leading-none group-hover:text-primary transition-colors duration-300 drop-shadow-[0_0_10px_hsl(var(--primary)/0.3)]" style={{ letterSpacing: "0.08em" }}>
                    OBERON
                  </span>
                  <span className="text-[10px] font-bold tracking-[0.35em] text-primary font-space uppercase -mt-0.5 drop-shadow-[0_0_6px_hsl(var(--primary)/0.4)]">
                    PROJECT
                  </span>
                </div>
              </Link>

              <div className="hidden lg:flex items-center gap-0.5">
                {navLinks.map((link) => (
                  <button
                    key={link.id}
                    onClick={() => handleNavClick(link.id)}
                    className="relative px-4 py-2 text-sm font-medium font-space text-muted-foreground hover:text-white transition-all duration-300 group"
                  >
                    <span className="relative z-10">{link.label}</span>
                    <span className="absolute inset-x-2 bottom-0 h-[2px] bg-primary scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-center" />
                  </button>
                ))}
                {pageLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="relative px-4 py-2 text-sm font-medium font-space text-muted-foreground hover:text-white transition-all duration-300 group"
                  >
                    <span className="relative z-10">{link.label}</span>
                    <span className="absolute inset-x-2 bottom-0 h-[2px] bg-primary scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-center" />
                  </Link>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-card/60 border border-primary/15">
                  <div className={`w-2 h-2 rounded-full ${serverStatus === "online" ? "bg-green-500 shadow-[0_0_8px_#22c55e]" : "bg-red-500"}`} />
                  <span className="text-xs font-medium font-space text-muted-foreground">
                    {serverStatus === "online" ? t("nav.online") : t("nav.offline")}
                  </span>
                </div>

                <button
                  onClick={() => setShowOnlineModal(true)}
                  className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card/60 border border-primary/15 hover:border-primary/40 hover:bg-primary/5 transition-all duration-300"
                >
                  <Radio className="w-3.5 h-3.5 text-primary animate-pulse" />
                  <span className="text-xs font-bold font-space text-primary">{onlineCount}</span>
                </button>

                <LanguageSwitcher />

                <Button
                  size="sm"
                  onClick={scrollToDownload}
                  className="hidden lg:flex gap-1.5 font-bold font-space bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_0_20px_hsl(var(--primary)/0.3)] hover:shadow-[0_0_30px_hsl(var(--primary)/0.5)] transition-all duration-300 hover:scale-105"
                >
                  <Download className="w-4 h-4" />
                  {t("nav.download_btn")}
                </Button>

                <div className="hidden lg:block">
                  {user ? <ProfileMenu /> : (
                    <Button size="sm" variant="ghost" onClick={() => navigate("/auth")} className="gap-1.5 font-space text-muted-foreground hover:text-white">
                      <User className="w-4 h-4" />
                      {t("nav.login")}
                    </Button>
                  )}
                </div>

                <button
                  className="lg:hidden w-10 h-10 flex items-center justify-center rounded-lg bg-card/60 border border-primary/20 hover:border-primary/40 transition-all"
                  onClick={() => setIsMenuOpen(!isMenuOpen)}
                >
                  <div className="relative w-5 h-4 flex flex-col justify-between">
                    <span className={`block h-0.5 bg-primary rounded-full transition-all duration-300 ${isMenuOpen ? "rotate-45 translate-y-[7px]" : ""}`} />
                    <span className={`block h-0.5 bg-primary rounded-full transition-all duration-300 ${isMenuOpen ? "opacity-0 scale-0" : ""}`} />
                    <span className={`block h-0.5 bg-primary rounded-full transition-all duration-300 ${isMenuOpen ? "-rotate-45 -translate-y-[7px]" : ""}`} />
                  </div>
                </button>
              </div>
            </div>
          </div>
        </nav>

        <div className={`absolute top-full left-0 right-0 bg-background/95 backdrop-blur-2xl border-b border-primary/10 transition-all duration-500 overflow-hidden ${
          isMenuOpen ? "max-h-[80vh] opacity-100" : "max-h-0 opacity-0"
        }`}>
          <div className="container mx-auto px-4 py-6 space-y-4">
            <div className="flex gap-3 md:hidden">
              <div className="flex-1 flex items-center gap-2 px-4 py-3 rounded-xl bg-card/50 border border-primary/10">
                <div className={`w-2.5 h-2.5 rounded-full ${serverStatus === "online" ? "bg-green-500 animate-pulse" : "bg-red-500"}`} />
                <span className="text-sm font-space">{serverStatus === "online" ? "Online" : "Offline"}</span>
              </div>
              <button
                onClick={() => { setShowOnlineModal(true); setIsMenuOpen(false); }}
                className="flex items-center gap-2 px-4 py-3 rounded-xl bg-card/50 border border-primary/10 hover:bg-primary/5"
              >
                <Radio className="w-4 h-4 text-primary" />
                <span className="text-sm font-bold text-primary font-space">{onlineCount}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {navLinks.map((link) => (
                <button
                  key={link.id}
                  onClick={() => handleNavClick(link.id)}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-space text-muted-foreground hover:text-white hover:bg-primary/10 transition-all"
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
                  className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-space text-muted-foreground hover:text-white hover:bg-primary/10 transition-all"
                >
                  <link.icon className="w-4 h-4 text-primary" />
                  {link.label}
                </Link>
              ))}
            </div>

            <div className="pt-3 border-t border-primary/10 flex gap-3">
              <Button size="sm" onClick={() => { scrollToDownload(); setIsMenuOpen(false); }} className="flex-1 gap-2 font-space bg-primary hover:bg-primary/90 shadow-glow">
                <Download className="w-4 h-4" />
                Download
              </Button>
              {user ? (
                <>
                  {isAdmin && (
                    <Button size="sm" variant="outline" onClick={() => { navigate("/admin"); setIsMenuOpen(false); }} className="gap-1.5">
                      <Shield className="w-4 h-4" />
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => { signOut(); setIsMenuOpen(false); }} className="gap-1.5">
                    <LogOut className="w-4 h-4" />
                  </Button>
                </>
              ) : (
                <Button size="sm" variant="ghost" onClick={() => { navigate("/auth"); setIsMenuOpen(false); }} className="gap-1.5 font-space">
                  <User className="w-4 h-4" />
                  {t("nav.login")}
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      <OnlineUsersModal open={showOnlineModal} onOpenChange={setShowOnlineModal} />
    </>
  );
};

export default CombatV2Header;
