import { useEffect, useState } from "react";
import { Clock, GitBranch, AlertTriangle, CheckCircle, Wrench } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/contexts/ThemeContext";
import { useLanguage } from "@/contexts/LanguageContext";

interface Update {
  id: string;
  version: string;
  title: string;
  type: string;
  description: string;
  changes: string[];
  released_at: string;
}

const UpdatesSection = () => {
  const [updates, setUpdates] = useState<Update[]>([]);
  const { theme } = useTheme();
  const { t, language } = useLanguage();
  const isCombat = theme === "combat" || theme === "combat-v2";

  useEffect(() => {
    const fetchUpdates = async () => {
      const { data } = await supabase
        .from("updates")
        .select("*")
        .order("released_at", { ascending: false })
        .limit(4);

      if (data) setUpdates(data);
    };

    fetchUpdates();
  }, []);

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "hotfix": return AlertTriangle;
      case "patch": return Wrench;
      default: return CheckCircle;
    }
  };

  return (
    <section id="updates" className={`py-20 ${isCombat ? "relative" : ""}`}>
      {isCombat && (
        <div className="absolute inset-0 opacity-5" style={{
          backgroundImage: `
            linear-gradient(90deg, hsl(0 85% 55% / 0.1) 1px, transparent 1px),
            linear-gradient(hsl(0 85% 55% / 0.1) 1px, transparent 1px)
          `,
          backgroundSize: "30px 30px"
        }} />
      )}
      
      <div className="container mx-auto px-4 relative">
        <div className="text-center mb-12">
          {isCombat && (
            <div className="flex items-center justify-center gap-2 mb-4 text-primary font-mono text-sm">
              <GitBranch className="w-4 h-4" />
              <span>{t("updates.section_title")}</span>
            </div>
          )}
          <h2 className={`mb-4 ${isCombat ? "text-4xl md:text-5xl font-mono font-bold tracking-wider" : "text-4xl md:text-5xl font-bold"}`}>
            {isCombat ? (
              <span className="text-primary cyber-glow">{t("updates.title_combat")}</span>
            ) : (
              <><span className="text-primary">{t("updates.title_prefix")}</span>{t("updates.title_suffix")}</>
            )}
          </h2>
          <p className={`text-lg max-w-2xl mx-auto ${isCombat ? "font-mono text-muted-foreground" : "text-muted-foreground"}`}>
            {isCombat ? t("updates.desc_combat") : t("updates.desc_default")}
          </p>
        </div>

        <div className="max-w-4xl mx-auto space-y-6">
          {updates.map((update, index) => {
            const TypeIcon = getTypeIcon(update.type);
            return (
              <Card
                key={update.id}
                className={`border-border/50 hover:border-primary/50 transition-all animate-slide-up ${
                  isCombat ? "corner-cut bg-card/80 backdrop-blur-sm" : ""
                }`}
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <CardHeader>
                  <div className="flex flex-wrap items-center gap-3">
                    <CardTitle className={`text-2xl ${isCombat ? "font-mono flex items-center gap-2" : ""}`}>
                      {isCombat && <TypeIcon className="w-5 h-5 text-primary" />}
                      {isCombat ? `VERSÃO_${update.version}` : `v${update.version}`}
                    </CardTitle>
                    <Badge
                      variant={
                        update.type === "patch"
                          ? "default"
                          : update.type === "hotfix"
                          ? "destructive"
                          : "secondary"
                      }
                      className={isCombat ? "font-mono uppercase corner-cut" : ""}
                    >
                      {update.type.toUpperCase()}
                    </Badge>
                    <div className={`flex items-center gap-2 text-sm ${isCombat ? "font-mono text-primary/70" : "text-muted-foreground"}`}>
                      <Clock className="w-4 h-4" />
                      {isCombat && t("updates.released")}
                      {new Date(update.released_at).toLocaleDateString(language === "en" ? "en-US" : "pt-BR")}
                    </div>
                  </div>
                  <p className={`text-base font-semibold ${isCombat ? "font-mono text-accent" : "text-primary"}`}>
                    {isCombat && "> "}
                    {update.title}
                  </p>
                  <p className={`text-sm ${isCombat ? "font-mono" : ""} text-muted-foreground`}>
                    {update.description}
                  </p>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {update.changes.map((change, idx) => (
                      <li key={idx} className={`flex items-start gap-2 text-sm ${isCombat ? "font-mono" : ""}`}>
                        <span className={`mt-1 ${isCombat ? "text-accent" : "text-primary"}`}>
                          {isCombat ? "[+]" : "•"}
                        </span>
                        <span>{change}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default UpdatesSection;
