import { useState } from "react";
import { Menu, X, Download, Shield, LogOut, User } from "lucide-react";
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

  const siteName = theme === "oberon" ? "WARFACE" : "TACTICAL OPS";
  const siteSubtitle = theme === "oberon" ? "OBERON" : "RECON";

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 backdrop-blur-md bg-background/80">
      <nav className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              {siteName}
            </div>
            <span className="text-xs text-muted-foreground font-semibold">{siteSubtitle}</span>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            <button
              onClick={() => scrollToSection("home")}
              className="text-sm font-medium hover:text-primary transition-colors"
            >
              Início
            </button>
            <button
              onClick={() => scrollToSection("download")}
              className="text-sm font-medium hover:text-primary transition-colors"
            >
              Download
            </button>
            <button
              onClick={() => scrollToSection("news")}
              className="text-sm font-medium hover:text-primary transition-colors"
            >
              Notícias
            </button>
            <button
              onClick={() => scrollToSection("updates")}
              className="text-sm font-medium hover:text-primary transition-colors"
            >
              Atualizações
            </button>
            <button
              onClick={() => scrollToSection("community")}
              className="text-sm font-medium hover:text-primary transition-colors"
            >
              Comunidade
            </button>
            <ThemeSwitcher />
            <Button size="sm" className="shadow-glow">
              <Download className="w-4 h-4 mr-2" />
              Baixar Agora
            </Button>
            {user ? (
              <>
                {isAdmin && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate("/admin")}
                    className="gap-2"
                  >
                    <Shield className="w-4 h-4" />
                    Admin
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={signOut}
                  className="gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  Sair
                </Button>
              </>
            ) : (
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate("/auth")}
                className="gap-2"
              >
                <User className="w-4 h-4" />
                Login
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
            <button
              onClick={() => scrollToSection("home")}
              className="block w-full text-left text-sm font-medium hover:text-primary transition-colors py-2"
            >
              Início
            </button>
            <button
              onClick={() => scrollToSection("download")}
              className="block w-full text-left text-sm font-medium hover:text-primary transition-colors py-2"
            >
              Download
            </button>
            <button
              onClick={() => scrollToSection("news")}
              className="block w-full text-left text-sm font-medium hover:text-primary transition-colors py-2"
            >
              Notícias
            </button>
            <button
              onClick={() => scrollToSection("updates")}
              className="block w-full text-left text-sm font-medium hover:text-primary transition-colors py-2"
            >
              Atualizações
            </button>
            <button
              onClick={() => scrollToSection("community")}
              className="block w-full text-left text-sm font-medium hover:text-primary transition-colors py-2"
            >
              Comunidade
            </button>
            <ThemeSwitcher />
            <Button size="sm" className="w-full shadow-glow">
              <Download className="w-4 h-4 mr-2" />
              Baixar Agora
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
                    className="w-full gap-2"
                  >
                    <Shield className="w-4 h-4" />
                    Admin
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
                  Sair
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
                className="w-full gap-2"
              >
                <User className="w-4 h-4" />
                Login
              </Button>
            )}
          </div>
        )}
      </nav>
    </header>
  );
};

export default Header;
