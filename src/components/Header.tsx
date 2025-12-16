import { useState } from "react";
import { Menu, X, Download, Shield, LogOut, User, Target, Ban, ShoppingCart, FileText } from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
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

  const navLinks = [
    { id: "home", label: isCombat ? "Base" : "Início" },
    { id: "download", label: "Download" },
    { id: "news", label: isCombat ? "Intel" : "Notícias" },
    { id: "updates", label: "Updates" },
    { id: "community", label: "Squad" },
  ];

  const pageLinks = [
    { to: "/shop", label: isCombat ? "Armory" : "Loja", icon: ShoppingCart },
    { to: "/bans", label: isCombat ? "Blacklist" : "Banidos", icon: Ban },
    { to: "/eula", label: isCombat ? "Protocol" : "Regras", icon: FileText },
  ];

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 border-b border-border/50 backdrop-blur-md bg-background/80 ${isCombat ? "scanlines" : ""}`}>
      <nav className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-2">
            {isCombat && <Target className="w-6 h-6 text-primary animate-pulse" />}
            <div className={`text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent ${isCombat ? "tracking-widest font-mono" : ""}`}>
              {isCombat ? "COMBAT" : "WARFACE"}
            </div>
            <span className={`text-xs font-semibold ${isCombat ? "text-primary font-mono tracking-wider" : "text-muted-foreground"}`}>
              {isCombat ? "// ZONE" : "OBERON"}
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center space-x-6">
            {navLinks.map((link) => (
              <button
                key={link.id}
                onClick={() => scrollToSection(link.id)}
                className={`text-sm font-medium hover:text-primary transition-colors ${isCombat ? "uppercase tracking-wider font-mono" : ""}`}
              >
                {isCombat && <span className="text-primary mr-1">//</span>}
                {link.label}
              </button>
            ))}
            
            <div className="h-4 w-px bg-border" />
            
            {pageLinks.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`text-sm font-medium hover:text-primary transition-colors flex items-center gap-1 ${isCombat ? "uppercase tracking-wider font-mono" : ""}`}
                >
                  <Icon className="w-3 h-3" />
                  {link.label}
                </Link>
              );
            })}
            
            <ThemeSwitcher />
            
            <Button size="sm" className={`shadow-glow ${isCombat ? "corner-cut font-mono uppercase tracking-wider" : ""}`}>
              <Download className="w-4 h-4 mr-2" />
              {isCombat ? "Deploy" : "Baixar"}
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
            className="lg:hidden"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="lg:hidden mt-4 pb-4 space-y-3 animate-fade-in">
            {navLinks.map((link) => (
              <button
                key={link.id}
                onClick={() => scrollToSection(link.id)}
                className={`block w-full text-left text-sm font-medium hover:text-primary transition-colors py-2 ${isCombat ? "uppercase tracking-wider font-mono" : ""}`}
              >
                {isCombat && <span className="text-primary mr-1">//</span>}
                {link.label}
              </button>
            ))}
            
            <div className="h-px bg-border my-2" />
            
            {pageLinks.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setIsMenuOpen(false)}
                  className={`flex items-center gap-2 w-full text-left text-sm font-medium hover:text-primary transition-colors py-2 ${isCombat ? "uppercase tracking-wider font-mono" : ""}`}
                >
                  <Icon className="w-4 h-4" />
                  {link.label}
                </Link>
              );
            })}
            
            <div className="h-px bg-border my-2" />
            
            <div className="flex items-center gap-2">
              <ThemeSwitcher />
            </div>
            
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
