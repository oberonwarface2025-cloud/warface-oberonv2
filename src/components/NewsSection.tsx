import { useEffect, useState } from "react";
import { Calendar, Radio, FileText, Crosshair, ArrowRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/contexts/ThemeContext";

interface NewsItem {
  id: string;
  title: string;
  excerpt: string;
  category: string;
  published_at: string;
}

const NewsSection = () => {
  const [newsItems, setNewsItems] = useState<NewsItem[]>([]);
  const { theme } = useTheme();
  const isCombat = theme === "combat";

  useEffect(() => {
    const fetchNews = async () => {
      const { data } = await supabase
        .from("news")
        .select("id, title, excerpt, category, published_at")
        .order("published_at", { ascending: false })
        .limit(6);

      if (data) setNewsItems(data);
    };

    fetchNews();
  }, []);

  return (
    <section id="news" className={`py-20 relative overflow-hidden ${isCombat ? "" : "bg-secondary/30"}`}>
      {isCombat && (
        <>
          <div className="absolute inset-0 warzone-gradient" />
          <div className="absolute inset-0 tactical-grid-enhanced opacity-50" />
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
          {/* Decorative corners */}
          <div className="absolute top-8 left-8 w-16 h-16 border-t-2 border-l-2 border-primary/30" />
          <div className="absolute top-8 right-8 w-16 h-16 border-t-2 border-r-2 border-primary/30" />
          <div className="absolute bottom-8 left-8 w-16 h-16 border-b-2 border-l-2 border-primary/30" />
          <div className="absolute bottom-8 right-8 w-16 h-16 border-b-2 border-r-2 border-primary/30" />
        </>
      )}
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center mb-12">
          {isCombat ? (
            <div className="inline-flex items-center gap-3 mb-6">
              <div className="h-px w-12 bg-gradient-to-r from-transparent to-primary" />
              <div className="combat-badge">
                <Radio className="w-3 h-3 inline mr-2 animate-pulse" />
                TRANSMISSÃO ATIVA
              </div>
              <div className="h-px w-12 bg-gradient-to-l from-transparent to-primary" />
            </div>
          ) : null}
          
          <h2 className={`mb-4 ${isCombat ? "text-4xl md:text-5xl font-mono font-bold tracking-wider" : "text-4xl md:text-5xl font-bold"}`}>
            {isCombat ? (
              <span className="combat-header">
                <Crosshair className="w-8 h-8 text-primary" />
                <span className="text-primary cyber-glow">ÚLTIMAS NOTÍCIAS</span>
                <Crosshair className="w-8 h-8 text-primary" />
              </span>
            ) : (
              <>Últimas <span className="text-primary">Notícias</span></>
            )}
          </h2>
          <p className={`text-lg max-w-2xl mx-auto ${isCombat ? "font-mono text-muted-foreground" : "text-muted-foreground"}`}>
            {isCombat 
              ? "> Transmissões recentes do comando. Mantenha-se informado, soldado." 
              : "Fique por dentro de todas as novidades e atualizações"}
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
          {newsItems.map((item, index) => (
            <Card
              key={item.id}
              className={`group cursor-pointer transition-all duration-300 ${
                isCombat 
                  ? "tactical-card military-corner-cut backdrop-blur-sm tactical-hover border-primary/20 hover:border-primary/50" 
                  : "border-border/50 hover:border-primary/50 hover:scale-105"
              }`}
              style={{ 
                animation: `fadeInUp 0.6s ease-out ${index * 0.1}s both`
              }}
            >
              {/* Combat theme top accent */}
              {isCombat && (
                <div className="h-0.5 bg-gradient-to-r from-primary/50 via-primary to-primary/50" />
              )}
              
              <CardHeader className="relative">
                <Badge 
                  variant="secondary" 
                  className={`w-fit mb-3 ${
                    isCombat 
                      ? "font-mono uppercase tracking-wider bg-primary/20 text-primary border border-primary/30 hover:bg-primary/30" 
                      : ""
                  }`}
                >
                  {isCombat && <FileText className="w-3 h-3 mr-1" />}
                  {item.category}
                </Badge>
                <CardTitle className={`group-hover:text-primary transition-colors line-clamp-2 ${
                  isCombat ? "font-mono text-lg" : ""
                }`}>
                  {isCombat && <span className="text-primary/70 mr-1">&gt;</span>}
                  {item.title}
                </CardTitle>
                <CardDescription className={`line-clamp-3 ${isCombat ? "font-mono text-xs text-foreground/60" : ""}`}>
                  {item.excerpt}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className={`flex items-center justify-between ${isCombat ? "font-mono text-xs" : "text-sm"}`}>
                  <div className={`flex items-center gap-2 ${isCombat ? "text-primary/70" : "text-muted-foreground"}`}>
                    <Calendar className="w-4 h-4" />
                    {isCombat && <span className="text-primary/50">DATA:</span>}
                    {new Date(item.published_at).toLocaleDateString("pt-BR")}
                  </div>
                  {isCombat && (
                    <div className="flex items-center gap-1 text-primary/50 group-hover:text-primary transition-colors">
                      <span>ACESSAR</span>
                      <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default NewsSection;