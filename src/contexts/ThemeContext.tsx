import React, { createContext, useContext, useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export type SiteTheme = "oberon" | "combat" | "futurista" | "warfare" | "esports" | "combat-v2" | "warface" | "warface-evolution";
export type EsportsColor = "blue" | "cyan" | "green" | "purple" | "orange" | "pink" | "red" | "emerald";

interface ThemeContextType {
  theme: SiteTheme;
  setTheme: (theme: SiteTheme) => void;
  esportsColor: EsportsColor;
  setEsportsColor: (color: EsportsColor) => void;
  loading: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const ESPORTS_COLOR_KEY = "esports_color_cache";
const THEME_KEY = "theme_cache";

const themeColorMap: Record<EsportsColor, { hue: string }> = {
  blue: { hue: "210" },
  cyan: { hue: "180" },
  green: { hue: "142" },
  purple: { hue: "270" },
  orange: { hue: "25" },
  pink: { hue: "330" },
  red: { hue: "0" },
  emerald: { hue: "160" },
};

// Apply color immediately from cache before React hydrates
const applyEsportsColor = (colorId: EsportsColor) => {
  const color = themeColorMap[colorId];
  if (color) {
    document.documentElement.style.setProperty('--primary', `${color.hue} 100% 55%`);
    document.documentElement.style.setProperty('--accent', `${Math.max(0, parseInt(color.hue) - 30)} 100% 50%`);
    document.documentElement.style.setProperty('--ring', `${color.hue} 100% 55%`);
  }
};

// Initialize color from cache immediately (before component mounts)
const initializeColorFromCache = () => {
  const cachedTheme = localStorage.getItem(THEME_KEY);
  const cachedColor = localStorage.getItem(ESPORTS_COLOR_KEY);
  
  if (cachedTheme === "esports" && cachedColor) {
    applyEsportsColor(cachedColor as EsportsColor);
  }
};

// Run immediately
if (typeof window !== 'undefined') {
  initializeColorFromCache();
}

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [theme, setThemeState] = useState<SiteTheme>(() => {
    const cached = localStorage.getItem(THEME_KEY);
    return (cached as SiteTheme) || "combat";
  });
  const [esportsColor, setEsportsColorState] = useState<EsportsColor>(() => {
    const cached = localStorage.getItem(ESPORTS_COLOR_KEY);
    return (cached as EsportsColor) || "red";
  });
  const [loading, setLoading] = useState(true);

  // Apply esports color whenever theme or color changes
  useEffect(() => {
    if (theme === "esports") {
      applyEsportsColor(esportsColor);
      localStorage.setItem(ESPORTS_COLOR_KEY, esportsColor);
    }
  }, [theme, esportsColor]);

  // Fetch global theme and esports color from database
  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from("site_settings")
        .select("key, value")
        .in("key", ["theme", "esports_color"]);

      if (data && !error) {
        data.forEach(item => {
          if (item.key === "theme") {
            setThemeState(item.value as SiteTheme);
            localStorage.setItem(THEME_KEY, item.value);
          }
          if (item.key === "esports_color") {
            setEsportsColorState(item.value as EsportsColor);
            localStorage.setItem(ESPORTS_COLOR_KEY, item.value);
            // Apply immediately if esports theme
            const currentTheme = data.find(d => d.key === "theme")?.value || theme;
            if (currentTheme === "esports") {
              applyEsportsColor(item.value as EsportsColor);
            }
          }
        });
      }
    } catch (error) {
      console.error("Error fetching theme settings:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Timeout to prevent infinite loading if DB is unreachable
    const timeout = setTimeout(() => {
      setLoading(false);
    }, 3000);

    fetchSettings().finally(() => clearTimeout(timeout));

    // Subscribe to realtime changes
    const channel = supabase
      .channel("theme_settings_changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "site_settings",
        },
        (payload) => {
          if (payload.new && "key" in payload.new && "value" in payload.new) {
            const { key, value } = payload.new as { key: string; value: string };
            if (key === "theme") {
              setThemeState(value as SiteTheme);
              localStorage.setItem(THEME_KEY, value);
            }
            if (key === "esports_color") {
              setEsportsColorState(value as EsportsColor);
              localStorage.setItem(ESPORTS_COLOR_KEY, value);
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  // Admin-only function to update theme globally
  const setTheme = async (newTheme: SiteTheme) => {
    try {
      const { error } = await supabase
        .from("site_settings")
        .update({ value: newTheme, updated_at: new Date().toISOString() })
        .eq("key", "theme");

      if (error) throw error;
      setThemeState(newTheme);
      localStorage.setItem(THEME_KEY, newTheme);
    } catch (error) {
      console.error("Error updating theme:", error);
    }
  };

  // Admin-only function to update esports color globally
  const setEsportsColor = async (newColor: EsportsColor) => {
    try {
      const { error } = await supabase
        .from("site_settings")
        .upsert({ 
          key: "esports_color", 
          value: newColor,
          updated_at: new Date().toISOString()
        }, { onConflict: "key" });

      if (error) throw error;
      setEsportsColorState(newColor);
      localStorage.setItem(ESPORTS_COLOR_KEY, newColor);
    } catch (error) {
      console.error("Error updating esports color:", error);
    }
  };

  // Show loading screen to prevent flash
  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <span className="text-white/50 text-sm">Carregando...</span>
        </div>
      </div>
    );
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme, esportsColor, setEsportsColor, loading }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};
