import { createContext, useContext, useState, ReactNode } from "react";

type Language = "pt" | "en";

const translations = {
  // Header / Nav
  "nav.home": { pt: "Início", en: "Home" },
  "nav.download": { pt: "Download", en: "Download" },
  "nav.news": { pt: "Notícias", en: "News" },
  "nav.shop": { pt: "Loja VIP", en: "VIP Shop" },
  "nav.bans": { pt: "Banidos", en: "Bans" },
  "nav.weapons": { pt: "Armas", en: "Weapons" },
  "nav.raffles": { pt: "Sorteios", en: "Raffles" },
  "nav.updates": { pt: "Atualizações", en: "Updates" },
  "nav.community": { pt: "Comunidade", en: "Community" },
  "nav.clans": { pt: "Ranking Clãs", en: "Clan Ranking" },
  "nav.more": { pt: "Mais", en: "More" },
  "nav.download_btn": { pt: "BAIXAR", en: "DOWNLOAD" },
  "nav.login": { pt: "Entrar", en: "Login" },
  "nav.logout": { pt: "Sair", en: "Logout" },
  "nav.admin": { pt: "Admin", en: "Admin" },
  "nav.vip_area": { pt: "Área VIP", en: "VIP Area" },
  "nav.server": { pt: "Servidor", en: "Server" },
  "nav.online": { pt: "Online", en: "Online" },
  "nav.offline": { pt: "Offline", en: "Offline" },
  "nav.online_suffix": { pt: "online", en: "online" },
} as const;

type TranslationKey = keyof typeof translations;

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem("app-language");
    return (saved === "en" ? "en" : "pt") as Language;
  });

  const changeLanguage = (lang: Language) => {
    setLanguage(lang);
    localStorage.setItem("app-language", lang);
  };

  const t = (key: TranslationKey): string => {
    return translations[key]?.[language] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage: changeLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
};
