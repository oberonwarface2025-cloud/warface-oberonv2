import React, { createContext, useContext, useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export type SiteTheme = "oberon" | "combat" | "futurista" | "warfare" | "esports";

interface ThemeContextType {
  theme: SiteTheme;
  setTheme: (theme: SiteTheme) => void;
  loading: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [theme, setThemeState] = useState<SiteTheme>("combat");
  const [loading, setLoading] = useState(true);

  // Fetch global theme from database
  const fetchTheme = async () => {
    try {
      const { data, error } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "theme")
        .maybeSingle();

      if (data && !error) {
        setThemeState(data.value as SiteTheme);
      }
    } catch (error) {
      console.error("Error fetching theme:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTheme();

    // Subscribe to realtime changes
    const channel = supabase
      .channel("site_settings_changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "site_settings",
          filter: "key=eq.theme",
        },
        (payload) => {
          if (payload.new && "value" in payload.new) {
            setThemeState(payload.new.value as SiteTheme);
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
    } catch (error) {
      console.error("Error updating theme:", error);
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
    <ThemeContext.Provider value={{ theme, setTheme, loading }}>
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
