import { Crosshair, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/contexts/ThemeContext";

const ThemeSwitcher = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={toggleTheme}
      className="gap-2 border border-border/50 hover:border-primary/50 transition-all"
      title={theme === "oberon" ? "Mudar para tema Tático" : "Mudar para tema Oberon"}
    >
      {theme === "oberon" ? (
        <>
          <Target className="w-4 h-4" />
          <span className="hidden sm:inline">Tático</span>
        </>
      ) : (
        <>
          <Crosshair className="w-4 h-4" />
          <span className="hidden sm:inline">Oberon</span>
        </>
      )}
    </Button>
  );
};

export default ThemeSwitcher;
