import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";

const LanguageSwitcher = () => {
  const { language, setLanguage } = useLanguage();
  const { theme } = useTheme();
  const isFuturista = theme === "futurista";
  const isCombat = theme === "combat" || theme === "combat-v2";

  const toggleLanguage = () => {
    setLanguage(language === "pt" ? "en" : "pt");
  };

  return (
    <button
      onClick={toggleLanguage}
      className={`flex items-center gap-1.5 px-2 py-1 rounded-full border transition-all duration-300 hover:scale-105 text-xs font-rajdhani font-medium ${
        isFuturista
          ? "bg-background/60 border-primary/30 hover:border-primary/60 hover:bg-primary/10"
          : isCombat
            ? "bg-muted/50 border-primary/30 hover:border-primary/50 hover:bg-primary/10"
            : "bg-muted/50 border-border/50 hover:bg-muted"
      }`}
      title={language === "pt" ? "Switch to English" : "Mudar para Português"}
    >
      <span className="text-base leading-none">{language === "pt" ? "🇧🇷" : "🇺🇸"}</span>
      <span className="hidden sm:inline text-muted-foreground">
        {language === "pt" ? "PT" : "EN"}
      </span>
    </button>
  );
};

export default LanguageSwitcher;
