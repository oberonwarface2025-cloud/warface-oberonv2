import { useNavigate } from "react-router-dom";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Crosshair, Zap, Shield, Flame } from "lucide-react";

const ThemeSwitcher = () => {
  const { theme } = useTheme();
  const { isAdmin } = useAuth();
  const navigate = useNavigate();

  const getThemeInfo = () => {
    switch (theme) {
      case "oberon":
        return { icon: Zap, label: "Clássico" };
      case "combat":
        return { icon: Crosshair, label: "Tático" };
      case "futurista":
        return { icon: Zap, label: "Futurista" };
      case "warfare":
        return { icon: Shield, label: "Warfare" };
      case "esports":
        return { icon: Crosshair, label: "E-sports" };
      case "combat-v2":
        return { icon: Crosshair, label: "Tático V2" };
      case "warface":
        return { icon: Flame, label: "WARFACE" };
      case "warface-evolution":
        return { icon: Shield, label: "Warface Evolution" };
      default:
        return { icon: Crosshair, label: "Tático" };
    }
  };

  const { icon: ThemeIcon, label } = getThemeInfo();

  return (
    <Badge
      variant="outline"
      className={`gap-2 cursor-default ${
        theme === "combat" || theme === "warfare" || theme === "combat-v2" || theme === "warface" || theme === "warface-evolution"
          ? "border-primary/50 text-primary"
          : "border-border"
      }`}
      onClick={isAdmin ? () => navigate("/admin") : undefined}
      title={isAdmin ? "Alterar tema no painel admin" : `Tema: ${label}`}
    >
      <ThemeIcon className="w-3 h-3" />
      <span className="hidden sm:inline text-xs">{label}</span>
    </Badge>
  );
};

export default ThemeSwitcher;
