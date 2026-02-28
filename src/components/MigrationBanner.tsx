import { ArrowRightLeft, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

const MigrationBanner = () => {
  const navigate = useNavigate();
  const [dismissed, setDismissed] = useState(false);
  const [isEnabled, setIsEnabled] = useState(false);
  const [loading, setLoading] = useState(true);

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

  if (loading || !isEnabled || dismissed) return null;

  return (
    <div className="fixed bottom-6 right-6 z-40 animate-fade-in">
      <div className="relative group">
        <div className="absolute -inset-0.5 bg-gradient-to-r from-amber-500 to-primary rounded-xl blur opacity-60 group-hover:opacity-100 transition duration-500 animate-pulse" />
        <div className="relative bg-card border border-border/50 rounded-xl p-4 shadow-2xl max-w-xs">
          <button
            onClick={() => setDismissed(true)}
            className="absolute top-2 right-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-start gap-3 pr-4">
            <div className="p-2 rounded-lg bg-amber-500/20 shrink-0">
              <ArrowRightLeft className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-foreground mb-1">Migração de Conta</h3>
              <p className="text-xs text-muted-foreground mb-3">
                Transfira suas armas e fitas para o Oberon!
              </p>
              <Button
                size="sm"
                onClick={() => navigate("/migration")}
                className="w-full bg-amber-500 hover:bg-amber-600 text-black font-bold text-xs"
              >
                Migrar Agora
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MigrationBanner;
