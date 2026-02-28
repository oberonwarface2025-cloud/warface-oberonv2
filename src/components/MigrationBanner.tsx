import { ArrowRightLeft } from "lucide-react";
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
  const isCombat = theme === "combat";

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
    <section className="w-full py-3">
      <div className="container mx-auto px-4">
        <div className={`relative overflow-hidden rounded-xl border transition-all duration-300 ${
          isFuturista
            ? "border-primary/40 bg-card/80 backdrop-blur-sm"
            : isCombat
              ? "border-primary/30 bg-card/90"
              : "border-border/50 bg-card/90"
        }`}>
          {/* Gradient accent line */}
          <div className={`absolute top-0 left-0 right-0 h-0.5 ${
            isFuturista
              ? "bg-gradient-to-r from-transparent via-primary to-transparent"
              : "bg-gradient-to-r from-transparent via-amber-500 to-transparent"
          }`} />

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg shrink-0 ${
                isFuturista
                  ? "bg-primary/20"
                  : "bg-amber-500/20"
              }`}>
                <ArrowRightLeft className={`w-5 h-5 ${
                  isFuturista ? "text-primary" : "text-amber-400"
                }`} />
              </div>
              <div>
                <h3 className="font-bold text-sm text-foreground font-rajdhani">Migração de Conta</h3>
                <p className="text-xs text-muted-foreground">
                  Transfira suas armas e fitas para o Oberon!
                </p>
              </div>
            </div>
            <Button
              size="sm"
              onClick={() => navigate("/migration")}
              className={`shrink-0 font-bold text-xs font-rajdhani ${
                isFuturista
                  ? "bg-primary hover:bg-primary/90 text-primary-foreground"
                  : "bg-amber-500 hover:bg-amber-600 text-black"
              }`}
            >
              Migrar Agora
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MigrationBanner;
