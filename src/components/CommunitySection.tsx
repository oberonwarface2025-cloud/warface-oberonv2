import { useEffect, useState } from "react";
import MouseGlow from "@/components/MouseGlow";
import GridPattern from "@/components/GridPattern";
import * as LucideIcons from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/contexts/ThemeContext";
import { useLanguage } from "@/contexts/LanguageContext";

interface CommunityLink {
  id: string;
  name: string;
  url: string;
  icon: string;
  description: string;
  order_index: number;
}

const CommunitySection = () => {
  const [communityLinks, setCommunityLinks] = useState<CommunityLink[]>([]);
  const { theme } = useTheme();
  const { t } = useLanguage();
  const isCombat = theme === "combat" || theme === "combat-v2";
  const isEsports = theme === "esports";

  useEffect(() => {
    const fetchLinks = async () => {
      const { data } = await supabase
        .from("community_links")
        .select("*")
        .order("order_index", { ascending: true });

      if (data) setCommunityLinks(data);
    };

    fetchLinks();
  }, []);

  const getIcon = (iconName: string) => {
    const IconComponent = (LucideIcons as any)[iconName];
    return IconComponent || LucideIcons.Link;
  };

  return (
    <MouseGlow>
    <section id="community" className={`py-20 ${isCombat ? "relative bg-[hsl(0,0%,5%)] overflow-hidden" : isEsports ? "relative bg-background" : "bg-secondary/30"}`}>
      {isCombat && (
        <>
          <GridPattern />
          <div className="absolute inset-0 bg-gradient-to-b from-[hsl(0,0%,4%)] to-transparent" />
        </>
      )}
      
      <div className="container mx-auto px-4 relative">
        <div className="text-center mb-12">
          {isCombat && (
            <div className="flex items-center justify-center gap-2 mb-4 text-primary font-mono text-sm">
              <LucideIcons.Radio className="w-4 h-4 animate-pulse" />
              <span>{t("community.section_title")}</span>
            </div>
          )}
          <h2 className={`mb-4 ${isCombat ? "text-4xl md:text-5xl font-mono font-bold tracking-wider" : "text-4xl md:text-5xl font-bold"}`}>
            {isCombat ? (
              <span className="text-primary cyber-glow">{t("community.title_combat")}</span>
            ) : (
              <>{t("community.title_prefix")}<span className="text-primary">{t("community.title_suffix")}</span></>
            )}
          </h2>
          <p className={`text-lg max-w-2xl mx-auto ${isCombat ? "font-mono text-muted-foreground" : "text-muted-foreground"}`}>
            {isCombat ? t("community.desc_combat") : t("community.desc_default")}
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto mb-12">
          {communityLinks.map((link, index) => {
            const Icon = getIcon(link.icon);
            return (
              <Card
                key={link.id}
                className={`border-border/50 hover:border-primary/50 transition-all cursor-pointer group hover:scale-105 animate-slide-up ${
                  isCombat ? "corner-cut bg-card/80 backdrop-blur-sm" : ""
                }`}
                style={{ animationDelay: `${index * 0.1}s` }}
                onClick={() => window.open(link.url, "_blank")}
              >
                <CardHeader>
                  <Icon className={`w-12 h-12 mb-4 group-hover:scale-110 transition-transform ${
                    isCombat ? "text-primary cyber-glow" : "text-primary"
                  }`} />
                  <CardTitle className={isCombat ? "font-mono uppercase tracking-wider" : ""}>
                    {isCombat && <span className="text-primary">&gt; </span>}
                    {link.name}
                  </CardTitle>
                  <CardDescription className={isCombat ? "font-mono text-xs" : ""}>
                    {link.description}
                  </CardDescription>
                </CardHeader>
              </Card>
            );
          })}
        </div>

        <div className="text-center">
          <Card className={`max-w-3xl mx-auto border-primary/20 shadow-intense ${
            isCombat ? "corner-cut bg-card/80 backdrop-blur-sm pulse-border" : ""
          }`}>
            <CardContent className="p-8">
              <h3 className={`text-2xl font-bold mb-3 ${isCombat ? "font-mono" : ""}`}>
                {isCombat ? (
                  <span className="text-primary cyber-glow">{t("community.recruit_combat")}</span>
                ) : (
                  t("community.recruit_default")
                )}
              </h3>
              <p className={`mb-6 ${isCombat ? "font-mono text-sm" : ""} text-muted-foreground`}>
                {isCombat ? t("community.recruit_desc_combat") : t("community.recruit_desc_default")}
              </p>
              <Button size="lg" className={`shadow-glow ${isCombat ? "corner-cut font-mono uppercase tracking-wider" : ""}`}>
                <LucideIcons.Users className="w-5 h-5 mr-2" />
                {isCombat ? t("community.apply_combat") : t("community.apply_default")}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
    </MouseGlow>
  );
};

export default CommunitySection;
