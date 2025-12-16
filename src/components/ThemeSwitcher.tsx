import { Crosshair, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/contexts/ThemeContext";

const ThemeSwitcher = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={toggleTheme}
      className={`gap-2 transition-all ${
        theme === "combat" 
          ? "border-primary/50 hover:border-primary hover:shadow-glow" 
          : "hover:border-primary/50"
      }`}
      title={theme === "oberon" ? "Mudar para tema Combat" : "Mudar para tema Oberon"}
    >
      {theme === "oberon" ? (
        <>
          <Crosshair className="w-4 h-4" />
          <span className="hidden sm:inline">Combat Mode</span>
        </>
      ) : (
        <>
          <Zap className="w-4 h-4" />
          <span className="hidden sm:inline">Oberon</span>
        </>
      )}
    </Button>
  );
};

export default ThemeSwitcher;
