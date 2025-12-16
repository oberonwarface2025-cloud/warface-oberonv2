import { useState } from "react";
import { Menu, X, Download, Shield, LogOut, User, Target } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import ThemeSwitcher from "./ThemeSwitcher";
import { useTheme } from "@/contexts/ThemeContext";

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, isAdmin, signOut } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    element?.scrollIntoView({ behavior: "smooth" });
    setIsMenuOpen(false);
  };

  const isCombat = theme === "combat";

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 border-b border-border/50 backdrop-blur-md bg-background/80 ${isCombat ? "scanlines" : ""}`}>
      <nav className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            {isCombat && <Target className="w-6 h-6 text-primary animate-pulse" />}
            <div className={`text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent ${isCombat ? "tracking-widest font-mono" : ""}`}>
              {isCombat ? "COMBAT" : "WARFACE"}
            </div>
            <span className={`text-xs font-semibold ${isCombat ? "text-primary font-mono tracking-wider" : "text-muted-foreground"}`}>
              {isCombat ? "// ZONE" : "OBERON"}
            </span>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            {["home", "download", "news", "updates", "community"].map((section) => (
              <button
                key={section}
                onClick={() => scrollToSection(section)}
                className={`text-sm font-medium hover:text-primary transition-colors ${isCombat ? "uppercase tracking-wider font-mono" : ""}`}
              >
                {isCombat && <span className="text-primary mr-1">//</span>}
                {section === "home" ? "Início" : section === "download" ? "Download" : section === "news" ? "Notícias" : section === "updates" ? "Updates" : "Squad"}
              </button>
            ))}
            <ThemeSwitcher />
            <Button size="sm" className={`shadow-glow ${isCombat ? "corner-cut font-mono uppercase tracking-wider" : ""}`}>
              <Download className="w-4 h-4 mr-2" />
              {isCombat ? "Deploy" : "Baixar Agora"}
            </Button>
            {user ? (
              <>
                {isAdmin && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate("/admin")}
                    className={`gap-2 ${isCombat ? "corner-cut" : ""}`}
                  >
                    <Shield className="w-4 h-4" />
                    {isCombat ? "HQ" : "Admin"}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={signOut}
                  className="gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  {isCombat ? "Exfil" : "Sair"}
                </Button>
              </>
            ) : (
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate("/auth")}
                className={`gap-2 ${isCombat ? "corner-cut" : ""}`}
              >
                <User className="w-4 h-4" />
                {isCombat ? "Access" : "Login"}
              </Button>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="md:hidden mt-4 pb-4 space-y-4 animate-fade-in">
            {["home", "download", "news", "updates", "community"].map((section) => (
              <button
                key={section}
                onClick={() => scrollToSection(section)}
                className={`block w-full text-left text-sm font-medium hover:text-primary transition-colors py-2 ${isCombat ? "uppercase tracking-wider font-mono" : ""}`}
              >
                {isCombat && <span className="text-primary mr-1">//</span>}
                {section === "home" ? "Início" : section === "download" ? "Download" : section === "news" ? "Notícias" : section === "updates" ? "Updates" : "Squad"}
              </button>
            ))}
            <ThemeSwitcher />
            <Button size="sm" className={`w-full shadow-glow ${isCombat ? "corner-cut font-mono uppercase" : ""}`}>
              <Download className="w-4 h-4 mr-2" />
              {isCombat ? "Deploy" : "Baixar Agora"}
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
                    className={`w-full gap-2 ${isCombat ? "corner-cut" : ""}`}
                  >
                    <Shield className="w-4 h-4" />
                    {isCombat ? "HQ" : "Admin"}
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
                  {isCombat ? "Exfil" : "Sair"}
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
                className={`w-full gap-2 ${isCombat ? "corner-cut" : ""}`}
              >
                <User className="w-4 h-4" />
                {isCombat ? "Access" : "Login"}
              </Button>
            )}
          </div>
        )}
      </nav>
    </header>
  );
};

export default Header;
