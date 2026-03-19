import { useEffect, useState } from "react";
import MouseGlow from "@/components/MouseGlow";
import GridPattern from "@/components/GridPattern";
import { Calendar, Radio, FileText, ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/contexts/ThemeContext";
import { useLanguage } from "@/contexts/LanguageContext";

interface NewsItem {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  image_url: string | null;
  gallery_images: string[] | null;
  published_at: string;
}

const NewsSection = () => {
  const [newsItems, setNewsItems] = useState<NewsItem[]>([]);
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const { theme } = useTheme();
  const { t, language } = useLanguage();
  const isCombat = theme === "combat" || theme === "combat-v2";
  const isEsports = theme === "esports";

  useEffect(() => {
    const fetchNews = async () => {
      const { data } = await supabase
        .from("news")
        .select("id, title, excerpt, content, category, image_url, gallery_images, published_at")
        .order("published_at", { ascending: false })
        .limit(6);

      if (data) setNewsItems(data);
    };

    fetchNews();
  }, []);

  return (
    <MouseGlow>
    <section id="news" className={`py-20 ${isCombat ? "relative bg-[hsl(0,0%,7%)] overflow-hidden" : isEsports ? "relative bg-background" : "bg-secondary/30"}`}>
      {isCombat && (
        <>
          <GridPattern />
          <div className="absolute inset-0 bg-gradient-to-b from-[hsl(0,0%,5%)] to-transparent" />
        </>
      )}
      
      <div className="container mx-auto px-4 relative">
        <div className="text-center mb-12">
          {isCombat && (
            <div className="flex items-center justify-center gap-2 mb-4 text-primary font-mono text-sm">
              <Radio className="w-4 h-4 animate-pulse" />
              <span>{t("news.section_title")}</span>
            </div>
          )}
          <h2 className={`mb-4 ${isCombat ? "text-4xl md:text-5xl font-mono font-bold tracking-wider" : "text-4xl md:text-5xl font-bold"}`}>
            {isCombat ? (
              <span className="text-primary cyber-glow">{t("news.title_combat")}</span>
            ) : (
              <>{t("news.title_prefix")}<span className="text-primary">{t("news.title_suffix")}</span></>
            )}
          </h2>
          <p className={`text-lg max-w-2xl mx-auto ${isCombat ? "font-mono text-muted-foreground" : "text-muted-foreground"}`}>
            {isCombat ? t("news.desc_combat") : t("news.desc_default")}
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
          {newsItems.map((item, index) => (
            <Card
              key={item.id}
              onClick={() => setSelectedNews(item)}
              className={`border-border/50 hover:border-primary/50 transition-all cursor-pointer group hover:scale-105 animate-slide-up ${
                isCombat ? "corner-cut bg-card/80 backdrop-blur-sm" : ""
              }`}
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              {item.image_url && (
                <div className="overflow-hidden">
                  <img
                    src={item.image_url}
                    alt={item.title}
                    className="w-full h-48 object-cover group-hover:scale-110 transition-transform duration-500"
                    loading="lazy"
                  />
                </div>
              )}
              <CardHeader>
                <Badge 
                  variant="secondary" 
                  className={`w-fit mb-2 ${isCombat ? "font-mono uppercase tracking-wider corner-cut" : ""}`}
                >
                  {isCombat && <FileText className="w-3 h-3 mr-1" />}
                  {item.category}
                </Badge>
                <CardTitle className={`group-hover:text-primary transition-colors ${isCombat ? "font-mono" : ""}`}>
                  {isCombat && <span className="text-primary">&gt; </span>}
                  {item.title}
                </CardTitle>
                <CardDescription className={`whitespace-pre-wrap ${isCombat ? "font-mono text-xs" : ""}`}>
                  {item.excerpt}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className={`flex items-center gap-2 text-sm ${isCombat ? "font-mono text-primary/70" : "text-muted-foreground"}`}>
                  <Calendar className="w-4 h-4" />
                  {isCombat && "DATA: "}
                  {new Date(item.published_at).toLocaleDateString(language === "en" ? "en-US" : "pt-BR")}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Dialog open={!!selectedNews} onOpenChange={(open) => { if (!open) { setSelectedNews(null); setGalleryIndex(0); } }}>
        <DialogContent className="max-w-2xl max-h-[90vh] p-0 overflow-hidden">
          {selectedNews && (() => {
            const allImages = [
              ...(selectedNews.image_url ? [selectedNews.image_url] : []),
              ...(selectedNews.gallery_images || []),
            ];
            return (
              <>
                {allImages.length > 0 && (
                  <div className="relative w-full overflow-hidden">
                    <img
                      src={allImages[galleryIndex]}
                      alt={selectedNews.title}
                      className="w-full max-h-[50vh] object-contain bg-black/20"
                    />
                    {allImages.length > 1 && (
                      <>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full h-8 w-8"
                          onClick={() => setGalleryIndex((prev) => (prev - 1 + allImages.length) % allImages.length)}
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full h-8 w-8"
                          onClick={() => setGalleryIndex((prev) => (prev + 1) % allImages.length)}
                        >
                          <ChevronRight className="h-5 w-5" />
                        </Button>
                        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
                          {allImages.map((_, i) => (
                            <button
                              key={i}
                              onClick={() => setGalleryIndex(i)}
                              className={`w-2 h-2 rounded-full transition-colors ${i === galleryIndex ? "bg-white" : "bg-white/50"}`}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                )}
                <div className="p-6">
                  <DialogHeader>
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant="secondary">{selectedNews.category}</Badge>
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(selectedNews.published_at).toLocaleDateString(language === "en" ? "en-US" : "pt-BR")}
                      </span>
                    </div>
                    <DialogTitle className="text-xl">{selectedNews.title}</DialogTitle>
                  </DialogHeader>
                  <ScrollArea className="mt-4 max-h-[40vh]">
                    <div className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed pr-4">
                      {selectedNews.content}
                    </div>
                  </ScrollArea>
                </div>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>
    </section>
    </MouseGlow>
  );
};

export default NewsSection;
