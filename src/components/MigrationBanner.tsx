import { ArrowRightLeft, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/contexts/ThemeContext";

const MigrationBanner = () => {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const [isEnabled, setIsEnabled] = useState(false);
  const [loading, setLoading] = useState(true);

  const isFuturista = theme === "futurista";

  useEffect(() => {
    const fetchEnabled = async () => {
      const { data } = await supabase
        .from("migration_settings")
        .select("is_enabled")
        .limit(1)
        .single();
      if (data) setIsEnabled(data.is_enabled);
      setLoading(false);
    };
    fetchEnabled();
  }, []);

  if (loading || !isEnabled) return null;

  return (
    <section className="w-full py-4">
      <div className="container mx-auto px-4">
        <div className={`relative overflow-hidden rounded-2xl border-2 transition-all duration-300 ${
          isFuturista
            ? "border-primary/60 bg-gradient-to-r from-primary/20 via-card to-primary/20"
            : "border-amber-500/60 bg-gradient-to-r from-amber-500/15 via-card to-amber-500/15"
        }`}>
          {/* Top glow line */}
          <div className={`absolute top-0 left-0 right-0 h-1 ${
            isFuturista
              ? "bg-gradient-to-r from-transparent via-primary to-transparent"
              : "bg-gradient-to-r from-transparent via-amber-500 to-transparent"
          }`} />
          {/* Bottom glow line */}
          <div className={`absolute bottom-0 left-0 right-0 h-1 ${
            isFuturista
              ? "bg-gradient-to-r from-transparent via-primary to-transparent"
              : "bg-gradient-to-r from-transparent via-amber-500 to-transparent"
          }`} />

          {/* Animated shimmer overlay */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent animate-pulse pointer-events-none" />

          <div className="relative flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-5 sm:px-8">
            <div className="flex items-center gap-4">
              <div className={`relative p-3 rounded-xl shrink-0 ${
                isFuturista
                  ? "bg-primary/30 shadow-[0_0_20px_hsl(var(--primary)/0.4)]"
                  : "bg-amber-500/30 shadow-[0_0_20px_rgba(245,158,11,0.4)]"
              }`}>
                <ArrowRightLeft className={`w-7 h-7 ${
                  isFuturista ? "text-primary" : "text-amber-400"
                }`} />
                <Sparkles className={`absolute -top-1 -right-1 w-4 h-4 animate-pulse ${
                  isFuturista ? "text-primary" : "text-amber-400"
                }`} />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-0.5">
                  <h3 className={`font-black text-lg sm:text-xl font-rajdhani tracking-wide ${
                    isFuturista ? "text-primary" : "text-amber-400"
                  }`}>
                    🔥 MIGRAÇÃO DE CONTA
                  </h3>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider animate-pulse ${
                    isFuturista
                      ? "bg-primary/30 text-primary"
                      : "bg-amber-500/30 text-amber-400"
                  }`}>
                    NOVO
                  </span>
                </div>
                <p className="text-sm text-muted-foreground font-rajdhani">
                  Transfira suas armas e fitas para o Oberon agora mesmo!
                </p>
              </div>
            </div>
            <Button
              size="lg"
              onClick={() => navigate("/migration")}
              className={`shrink-0 font-black text-sm font-rajdhani tracking-wider px-8 transition-all duration-300 hover:scale-105 ${
                isFuturista
                  ? "bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_0_25px_hsl(var(--primary)/0.5)] hover:shadow-[0_0_40px_hsl(var(--primary)/0.7)]"
                  : "bg-amber-500 hover:bg-amber-600 text-black shadow-[0_0_25px_rgba(245,158,11,0.4)] hover:shadow-[0_0_40px_rgba(245,158,11,0.6)]"
              }`}
            >
              MIGRAR AGORA →
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MigrationBanner;
