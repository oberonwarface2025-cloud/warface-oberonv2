import { Facebook, Twitter, Instagram, Youtube, Terminal, Signal } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";

const Footer = () => {
  const { theme } = useTheme();
  const isCombat = theme === "combat";

  return (
    <footer className={`border-t border-border/50 py-12 ${isCombat ? "relative bg-card/50" : "bg-secondary/30"}`}>
      {isCombat && (
        <div className="absolute inset-0 scanlines opacity-50" />
      )}
      
      <div className="container mx-auto px-4 relative">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          <div>
            <h3 className={`font-bold text-xl mb-4 ${isCombat ? "font-mono tracking-wider cyber-glow" : ""} text-primary`}>
              {isCombat ? (
                <span className="flex items-center gap-2">
                  <Terminal className="w-5 h-5" />
                  COMBAT ZONE
                </span>
              ) : (
                "WARFACE OBERON"
              )}
            </h3>
            <p className={`text-sm ${isCombat ? "font-mono" : ""} text-muted-foreground`}>
              {isCombat 
                ? "// Sistema tático de combate multiplayer. Junte-se a milhões de operadores." 
                : "O melhor FPS tático multiplayer. Junte-se a milhões de jogadores no campo de batalha."}
            </p>
          </div>

          <div>
            <h4 className={`font-semibold mb-4 ${isCombat ? "font-mono text-primary" : ""}`}>
              {isCombat ? "// NAVIGATION" : "Jogo"}
            </h4>
            <ul className={`space-y-2 text-sm ${isCombat ? "font-mono" : ""} text-muted-foreground`}>
              {[
                { href: "#download", label: isCombat ? "DEPLOY" : "Download" },
                { href: "#news", label: isCombat ? "INTEL" : "Notícias" },
                { href: "#updates", label: isCombat ? "CHANGELOG" : "Atualizações" },
                { href: "#community", label: isCombat ? "SQUAD" : "Comunidade" },
              ].map((link) => (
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
              {isCombat ? "// SUPPORT" : "Suporte"}
            </h4>
            <ul className={`space-y-2 text-sm ${isCombat ? "font-mono" : ""} text-muted-foreground`}>
              {[
                { label: "FAQ" },
                { label: isCombat ? "GUIDES" : "Guias" },
                { label: isCombat ? "CONTACT" : "Contato" },
                { label: isCombat ? "REPORT_BUG" : "Relatar Bug" },
              ].map((link) => (
                <li key={link.label}>
                  <a href="#" className="hover:text-primary transition-colors">
                    {isCombat && <span className="text-primary mr-1">&gt;</span>}
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className={`font-semibold mb-4 ${isCombat ? "font-mono text-primary flex items-center gap-2" : ""}`}>
              {isCombat && <Signal className="w-4 h-4 animate-pulse" />}
              {isCombat ? "// SOCIAL" : "Redes Sociais"}
            </h4>
            <div className="flex gap-4">
              {[Facebook, Twitter, Instagram, Youtube].map((Icon, i) => (
                <a
                  key={i}
                  href="#"
                  className={`w-10 h-10 flex items-center justify-center transition-all ${
                    isCombat 
                      ? "bg-secondary/50 hover:bg-primary hover:shadow-glow corner-cut border border-primary/30" 
                      : "rounded-full bg-muted hover:bg-primary"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className={`border-t border-border/50 pt-8 text-center text-sm ${isCombat ? "font-mono" : ""} text-muted-foreground`}>
          <p>
            {isCombat 
              ? "// © 2025 COMBAT ZONE. ALL RIGHTS RESERVED." 
              : "© 2025 Warface Oberon. Todos os direitos reservados."}
          </p>
          <p className="mt-2">
            <a href="#" className="hover:text-primary transition-colors">
              {isCombat ? "TERMS" : "Termos de Uso"}
            </a>
            {" • "}
            <a href="#" className="hover:text-primary transition-colors">
              {isCombat ? "PRIVACY" : "Política de Privacidade"}
            </a>
            {" • "}
            <a href="#" className="hover:text-primary transition-colors">
              EULA
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
