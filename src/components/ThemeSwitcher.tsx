import { useNavigate } from "react-router-dom";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Crosshair, Zap } from "lucide-react";

const ThemeSwitcher = () => {
  const { theme } = useTheme();
  const { isAdmin } = useAuth();
  const navigate = useNavigate();

  return (
    <Badge
      variant="outline"
      className={`gap-2 cursor-default ${
        theme === "combat"
          ? "border-primary/50 text-primary"
          : "border-border"
      }`}
      onClick={isAdmin ? () => navigate("/admin") : undefined}
      title={isAdmin ? "Alterar tema no painel admin" : `Tema: ${theme === "combat" ? "Tático" : "Clássico"}`}
    >
      {theme === "oberon" ? (
        <>
          <Zap className="w-3 h-3" />
          <span className="hidden sm:inline text-xs">Clássico</span>
        </>
      ) : (
        <>
          <Crosshair className="w-3 h-3" />
          <span className="hidden sm:inline text-xs">Tático</span>
        </>
      )}
    </Badge>
  );
};

export default ThemeSwitcher;
