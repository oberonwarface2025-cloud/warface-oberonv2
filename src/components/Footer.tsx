import { Facebook, Twitter, Instagram, Youtube, Terminal, Signal } from "lucide-react";

import { Link } from "react-router-dom";
import { useTheme } from "@/contexts/ThemeContext";
import { useLanguage } from "@/contexts/LanguageContext";

const Footer = () => {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const isCombat = theme === "combat" || theme === "combat-v2" || theme === "warface" || theme === "warface-evolution";
  const isCombatV2 = theme === "combat-v2" || theme === "warface" || theme === "warface-evolution";
  const isWarface = theme === "warface";
  const isWarfaceEvo = theme === "warface-evolution";
  const brandName = isWarfaceEvo ? "WARFACE EVOLUTION" : isWarface ? "WARFACE" : "OBERON PROJECT";

  return (
    <footer className={`border-t py-12 ${isCombatV2 ? "relative bg-[hsl(0,0%,5%)] border-primary/15" : isCombat ? "relative bg-card/50 border-border/50" : "bg-secondary/30 border-border/50"}`}>
      {isCombat && <div className="absolute inset-0 scanlines opacity-50" />}
      
      <div className="container mx-auto px-4 relative">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          <div>
            <h3 className={`font-bold text-xl mb-4 ${isWarface ? "warface-stencil text-2xl" : isCombat ? "font-mono tracking-wider cyber-glow" : ""} text-primary`}>
              {isCombat ? (
                <span className="flex items-center gap-2">
                  <Terminal className="w-5 h-5" />
                  {brandName}
                </span>
              ) : brandName}
            </h3>
            <p className={`text-sm ${isCombat ? "font-mono" : ""} text-muted-foreground`}>
              {isCombat ? t("footer.desc_combat") : t("footer.desc_default")}
            </p>
          </div>

          <div>
            <h4 className={`font-semibold mb-4 ${isCombat ? "font-mono text-primary" : ""}`}>
              {isCombat ? t("footer.nav_combat") : t("footer.nav_default")}
            </h4>
            <ul className={`space-y-2 text-sm ${isCombat ? "font-mono" : ""} text-muted-foreground`}>
              {[
                { href: "#download", label: t("footer.download") },
                { href: "#news", label: t("footer.news") },
                { href: "#updates", label: t("footer.updates") },
                { href: "#community", label: t("footer.community") },
              ].map(link => (
                <li key={link.href}>
                  <a href={link.href} className="hover:text-primary transition-colors">
                    {isCombat && <span className="text-primary mr-1">&gt;</span>}
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className={`font-semibold mb-4 ${isCombat ? "font-mono text-primary" : ""}`}>
              {isCombat ? t("footer.pages_combat") : t("footer.pages_default")}
            </h4>
            <ul className={`space-y-2 text-sm ${isCombat ? "font-mono" : ""} text-muted-foreground`}>
              <li>
                <Link to="/shop" className="hover:text-primary transition-colors">
                  {isCombat && <span className="text-primary mr-1">&gt;</span>}
                  {t("footer.shop")}
                </Link>
              </li>
              <li>
                <Link to="/bans" className="hover:text-primary transition-colors">
                  {isCombat && <span className="text-primary mr-1">&gt;</span>}
                  {t("footer.ban_list")}
                </Link>
              </li>
              <li>
                <Link to="/eula" className="hover:text-primary transition-colors">
                  {isCombat && <span className="text-primary mr-1">&gt;</span>}
                  {t("footer.rules")}
                </Link>
              </li>
              <li>
                <a href="#" className="hover:text-primary transition-colors">
                  {isCombat && <span className="text-primary mr-1">&gt;</span>}
                  {t("footer.support")}
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className={`font-semibold mb-4 ${isCombat ? "font-mono text-primary flex items-center gap-2" : ""}`}>
              {isCombat && <Signal className="w-4 h-4 animate-pulse" />}
              {isCombat ? t("footer.social_combat") : t("footer.social_default")}
            </h4>
            <div className="flex gap-4">
              {[Facebook, Twitter, Instagram, Youtube].map((Icon, i) => (
                <a key={i} href="#" className={`w-10 h-10 flex items-center justify-center transition-all ${
                  isCombatV2 
                    ? "bg-[hsl(0,0%,10%)] border border-primary/30 rounded-lg hover:bg-primary hover:shadow-glow"
                    : isCombat 
                    ? "bg-secondary/50 hover:bg-primary hover:shadow-glow corner-cut border border-primary/30" 
                    : "rounded-full bg-muted hover:bg-primary"
                }`}>
                  <Icon className="w-5 h-5" />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Selo de Compra Segura */}
        <div className="flex flex-col items-center gap-3 mb-8">
          <div className={`flex items-center gap-3 px-6 py-3 rounded-lg border ${isCombatV2 ? "border-primary/30 bg-[hsl(0,0%,8%)]" : isCombat ? "border-primary/30 bg-secondary/30" : "border-border bg-muted/50"}`}>
            <svg viewBox="0 0 24 24" className="w-6 h-6 text-green-500 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            <div className="flex flex-col items-start">
              <span className={`text-sm font-bold ${isCombat ? "font-mono text-primary" : "text-foreground"}`}>
                🔒 Compra 100% Segura
              </span>
              <span className={`text-xs ${isCombat ? "font-mono" : ""} text-muted-foreground`}>
                Pagamentos processados exclusivamente pelo Mercado Pago
              </span>
            </div>
            <img 
              src="/mercado-pago-logo.jpeg" 
              alt="Mercado Pago - Compra Segura" 
              className="h-14 object-contain rounded ml-2"
            />
          </div>
          <p className={`text-xs ${isCombat ? "font-mono" : ""} text-muted-foreground/70`}>
            Seus dados financeiros nunca são armazenados em nosso servidor
          </p>
        </div>

        <div className={`border-t border-border/50 pt-8 text-center text-sm ${isCombat ? "font-mono" : ""} text-muted-foreground`}>
          <p>© 2023 {brandName}.</p>
          <p className="mt-2">
            <Link to="/eula" className="hover:text-primary transition-colors">{t("footer.terms")}</Link>
            {" • "}
            <a href="#" className="hover:text-primary transition-colors">{t("footer.privacy")}</a>
            {" • "}
            <Link to="/eula" className="hover:text-primary transition-colors">{t("footer.rules")}</Link>
          </p>
          <p className="mt-4 text-xs text-muted-foreground/70 max-w-2xl mx-auto">{t("footer.disclaimer")}</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
