import { useNavigate } from "react-router-dom";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Crosshair, Zap } from "lucide-react";

const ThemeSwitcher = () => {
  const { theme } = useTheme();
  const { isAdmin } = useAuth();
  const navigate = useNavigate();

  // Only show theme indicator, admin can change it in panel
  return (
    <Badge
      variant="outline"
      className={`gap-2 cursor-default ${
        theme === "combat"
          ? "border-primary/50 text-primary"
          : "border-border"
      }`}
      onClick={isAdmin ? () => navigate("/admin") : undefined}
      title={isAdmin ? "Alterar tema no painel admin" : `Tema: ${theme === "combat" ? "Combat" : "Oberon"}`}
    >
      {theme === "oberon" ? (
        <>
          <Zap className="w-3 h-3" />
          <span className="hidden sm:inline text-xs">Oberon</span>
        </>
      ) : (
        <>
          <Crosshair className="w-3 h-3" />
          <span className="hidden sm:inline text-xs">Combat</span>
        </>
      )}
    </Badge>
  );
};

export default ThemeSwitcher;
