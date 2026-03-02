import { useState, useEffect } from "react";
import { Download, Play, Target, Shield, Award, Users, Crosshair, Map, Server, ChevronRight, Zap, Flame, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import heroImage from "@/assets/warface-hero.jpg";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import YouTubeSection from "@/components/YouTubeSection";

interface NewsItem {
  id: string;
  title: string;
  excerpt: string;
  category: string;
  published_at: string;
  image_url: string | null;
}

interface Clan {
  id: string;
  name: string;
  tag: string | null;
  position: number;
  score: number;
  wins: number;
  members: number;
}

interface Weapon {
  id: string;
  name: string;
  image_url: string | null;
  category: string;
}

interface Update {
  id: string;
  title: string;
  version: string;
  type: string;
  released_at: string;
}

const WarfareLayout = () => {
  const [wallpaper, setWallpaper] = useState<string>(heroImage);
  const [wallpaperType, setWallpaperType] = useState<string>("image");
  const [wallpaperVideo, setWallpaperVideo] = useState<string>("");
  const [trailerUrl, setTrailerUrl] = useState<string>("");
  const [showTrailer, setShowTrailer] = useState(false);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [clans, setClans] = useState<Clan[]>([]);
  const [weapons, setWeapons] = useState<Weapon[]>([]);
  const [updates, setUpdates] = useState<Update[]>([]);
  const [stats, setStats] = useState({
    players: "1.450+",
    weapons: "4.500+",
    maps: "50+",
    uptime: "24/7"
  });

  useEffect(() => {
    const fetchData = async () => {
      // Fetch settings
      const { data: settings } = await supabase
        .from("site_settings")
        .select("key, value");
      
      if (settings) {
        settings.forEach(item => {
          if (item.key === "hero_wallpaper" && item.value) setWallpaper(item.value);
          if (item.key === "hero_wallpaper_type" && item.value) setWallpaperType(item.value);
          if (item.key === "hero_wallpaper_video" && item.value) setWallpaperVideo(item.value);
          if (item.key === "trailer_url" && item.value) setTrailerUrl(item.value);
          if (item.key === "stat_players") setStats(s => ({ ...s, players: item.value }));
          if (item.key === "stat_battles") setStats(s => ({ ...s, weapons: item.value }));
          if (item.key === "stat_years") setStats(s => ({ ...s, maps: item.value }));
        });
      }

      // Fetch news
      const { data: newsData } = await supabase
        .from("news")
        .select("id, title, excerpt, category, published_at, image_url")
        .order("published_at", { ascending: false })
        .limit(4);
      if (newsData) setNews(newsData);

      // Fetch clans
      const { data: clansData } = await supabase
        .from("clans")
        .select("*")
        .order("position", { ascending: true })
        .limit(10);
      if (clansData) setClans(clansData);

      // Fetch featured weapons
      const { data: weaponsData } = await supabase
        .from("weapons")
        .select("id, name, image_url, category")
        .eq("is_featured", true)
        .order("featured_order", { ascending: true })
        .limit(6);
      if (weaponsData) setWeapons(weaponsData);

      // Fetch updates
      const { data: updatesData } = await supabase
        .from("updates")
        .select("id, title, version, type, released_at")
        .order("released_at", { ascending: false })
        .limit(3);
      if (updatesData) setUpdates(updatesData);
    };

    fetchData();
  }, []);

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    element?.scrollIntoView({ behavior: "smooth" });
  };

  const getEmbedUrl = (url: string) => {
    if (!url) return "";
    const youtubeMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/);
    if (youtubeMatch) return `https://www.youtube.com/embed/${youtubeMatch[1]}?autoplay=1`;
    return url;
  };

  return (
    <div className="min-h-screen bg-background warfare-theme">
      {/* HERO - Full Screen with Split Layout */}
      <section className="relative min-h-screen flex">
        {/* Left Side - Content */}
        <div className="relative z-10 w-full lg:w-1/2 flex flex-col justify-center px-6 lg:px-16 py-32">
          {/* Military Tag */}
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-[2px] bg-primary" />
            <span className="text-primary font-bold text-sm tracking-[0.3em] uppercase">Combate Tático</span>
          </div>

          <h1 className="text-5xl md:text-7xl lg:text-8xl font-black leading-[0.9] mb-6">
            <span className="text-foreground block warfare-title">OBERON</span>
            <span className="text-primary block warfare-accent">PROJECT</span>
          </h1>

          <p className="text-muted-foreground text-lg md:text-xl max-w-md mb-10 leading-relaxed">
            Ação militar de elite. Domine o campo de batalha com armamento pesado e táticas avançadas.
          </p>

          {/* Stats Row */}
          <div className="flex gap-8 mb-10">
            {[
              { value: stats.players, label: "SOLDADOS" },
              { value: stats.weapons, label: "ARMAS" },
              { value: stats.maps, label: "MAPAS" },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-3xl font-black text-primary mb-1">{stat.value}</div>
                <div className="text-xs text-muted-foreground tracking-widest">{stat.label}</div>
              </div>
            ))}
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4">
            <Button
              size="lg"
              onClick={() => scrollToSection("download")}
              className="warfare-btn-primary font-bold text-lg px-10 py-7 gap-3"
            >
              <Download className="w-5 h-5" />
              ALISTAR-SE
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => setShowTrailer(true)}
              disabled={!trailerUrl}
              className="warfare-btn-outline font-bold text-lg px-10 py-7 gap-3"
            >
              <Play className="w-5 h-5" />
              VER TRAILER
            </Button>
          </div>
        </div>

        {/* Right Side - Image */}
        <div className="hidden lg:block absolute inset-0 lg:left-1/2">
          {wallpaperType === "video" && wallpaperVideo ? (
            <>
              {wallpaperVideo.endsWith(".gif") ? (
                <img src={wallpaperVideo} alt="" className="absolute inset-0 w-full h-full object-cover" />
              ) : (
                <video src={wallpaperVideo} className="absolute inset-0 w-full h-full object-cover" autoPlay loop muted playsInline preload="auto" style={{ imageRendering: "auto", WebkitBackfaceVisibility: "hidden" }} />
              )}
            </>
          ) : (
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url(${wallpaper})` }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/50" />
        </div>

        {/* Mobile Background */}
        <div className="lg:hidden absolute inset-0 -z-10">
          {wallpaperType === "video" && wallpaperVideo ? (
            <>
              {wallpaperVideo.endsWith(".gif") ? (
                <img src={wallpaperVideo} alt="" className="absolute inset-0 w-full h-full object-cover" />
              ) : (
                <video src={wallpaperVideo} className="absolute inset-0 w-full h-full object-cover" autoPlay loop muted playsInline preload="auto" style={{ imageRendering: "auto", WebkitBackfaceVisibility: "hidden" }} />
              )}
            </>
          ) : (
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url(${wallpaper})` }}
            />
          )}
          <div className="absolute inset-0 bg-background/90" />
        </div>

        {/* Decorative Elements */}
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
        <div className="absolute top-1/4 left-8 w-px h-32 bg-gradient-to-b from-primary/50 to-transparent hidden lg:block" />
      </section>

      {/* QUICK LINKS - Horizontal Strip */}
      <section className="py-6 border-y border-border/50 bg-card/50">
        <div className="container mx-auto px-4">
          <div className="flex flex-wrap justify-center gap-4 md:gap-8">
            {[
              { icon: Shield, label: "Loja VIP", to: "/shop" },
              { icon: Target, label: "Armas", to: "/weapons" },
              { icon: Trophy, label: "Ranking", onClick: () => scrollToSection("clans") },
              { icon: Flame, label: "Sorteios", to: "/sorteios" },
            ].map((item) => (
              item.to ? (
                <Link
                  key={item.label}
                  to={item.to}
                  className="flex items-center gap-2 px-5 py-3 rounded border border-border/50 hover:border-primary/50 hover:bg-primary/5 transition-all group"
                >
                  <item.icon className="w-5 h-5 text-primary group-hover:scale-110 transition-transform" />
                  <span className="font-semibold text-sm">{item.label}</span>
                </Link>
              ) : (
                <button
                  key={item.label}
                  onClick={item.onClick}
                  className="flex items-center gap-2 px-5 py-3 rounded border border-border/50 hover:border-primary/50 hover:bg-primary/5 transition-all group"
                >
                  <item.icon className="w-5 h-5 text-primary group-hover:scale-110 transition-transform" />
                  <span className="font-semibold text-sm">{item.label}</span>
                </button>
              )
            ))}
          </div>
        </div>
      </section>

      {/* MAIN GRID - Bento Style */}
      <section className="py-16 px-4">
        <div className="container mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* News - Takes 2 columns */}
            <div className="lg:col-span-2 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold flex items-center gap-3">
                  <Zap className="w-6 h-6 text-primary" />
                  Últimas Notícias
                </h2>
                <button 
                  onClick={() => scrollToSection("news")}
                  className="text-primary text-sm font-semibold flex items-center gap-1 hover:gap-2 transition-all"
                >
                  Ver todas <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {news.slice(0, 4).map((item, index) => (
                  <Card 
                    key={item.id} 
                    className={`warfare-card overflow-hidden group cursor-pointer ${index === 0 ? "md:col-span-2" : ""}`}
                  >
                    {item.image_url && index === 0 && (
                      <div className="h-48 bg-cover bg-center" style={{ backgroundImage: `url(${item.image_url})` }}>
                        <div className="h-full bg-gradient-to-t from-card to-transparent" />
                      </div>
                    )}
                    <CardContent className={index === 0 ? "p-6 -mt-16 relative" : "p-5"}>
                      <Badge className="mb-3 bg-primary/20 text-primary border-0">{item.category}</Badge>
                      <h3 className={`font-bold group-hover:text-primary transition-colors ${index === 0 ? "text-xl" : "text-base"}`}>
                        {item.title}
                      </h3>
                      {index === 0 && (
                        <p className="text-muted-foreground text-sm mt-2 line-clamp-2">{item.excerpt}</p>
                      )}
                      <div className="text-xs text-muted-foreground mt-3">
                        {new Date(item.published_at).toLocaleDateString("pt-BR")}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            {/* Ranking Sidebar */}
            <div className="space-y-6" id="clans">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold flex items-center gap-3">
                  <Trophy className="w-6 h-6 text-primary" />
                  Top Clãs
                </h2>
              </div>
              
              <Card className="warfare-card">
                <CardContent className="p-0">
                  {clans.map((clan, index) => (
                    <div 
                      key={clan.id} 
                      className={`flex items-center gap-4 p-4 ${index !== clans.length - 1 ? "border-b border-border/50" : ""}`}
                    >
                      <div className={`w-10 h-10 rounded flex items-center justify-center font-bold text-lg ${
                        index === 0 ? "bg-yellow-500/20 text-yellow-500" :
                        index === 1 ? "bg-gray-400/20 text-gray-400" :
                        index === 2 ? "bg-orange-600/20 text-orange-600" :
                        "bg-muted text-muted-foreground"
                      }`}>
                        {clan.position}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold truncate">{clan.name}</div>
                        <div className="text-xs text-muted-foreground">{clan.tag || ""}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-primary">{clan.score.toLocaleString()}</div>
                        <div className="text-xs text-muted-foreground">{clan.wins} vitórias</div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED WEAPONS - Horizontal Scroll */}
      <section className="py-16 bg-card/30 border-y border-border/30">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold flex items-center gap-3">
              <Crosshair className="w-6 h-6 text-primary" />
              Arsenal em Destaque
            </h2>
            <Link 
              to="/weapons"
              className="text-primary text-sm font-semibold flex items-center gap-1 hover:gap-2 transition-all"
            >
              Ver catálogo <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          
          <div className="flex gap-4 overflow-x-auto pb-4 -mx-4 px-4 scrollbar-hide">
            {weapons.map((weapon) => (
              <Card 
                key={weapon.id} 
                className="warfare-card flex-shrink-0 w-64 overflow-hidden group"
              >
                <div className="h-40 bg-muted/50 flex items-center justify-center p-4">
                  {weapon.image_url ? (
                    <img 
                      src={weapon.image_url} 
                      alt={weapon.name} 
                      className="max-h-full max-w-full object-contain group-hover:scale-110 transition-transform duration-300"
                    />
                  ) : (
                    <Crosshair className="w-16 h-16 text-muted-foreground/30" />
                  )}
                </div>
                <CardContent className="p-4">
                  <Badge variant="secondary" className="mb-2 text-xs">{weapon.category}</Badge>
                  <h3 className="font-bold text-sm truncate">{weapon.name}</h3>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* UPDATES STRIP */}
      <section className="py-10">
        <div className="container mx-auto px-4">
          <div className="flex flex-col lg:flex-row items-stretch gap-6">
            {updates.map((update, index) => (
              <Card key={update.id} className={`warfare-card flex-1 ${index === 0 ? "border-primary/50" : ""}`}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-3">
                    <Badge className={index === 0 ? "bg-primary text-primary-foreground" : "bg-secondary/50"}>
                      {update.type === "major" ? "Major" : update.type === "minor" ? "Minor" : "Hotfix"}
                    </Badge>
                    <span className="text-primary font-mono text-sm">v{update.version}</span>
                  </div>
                  <h3 className="font-bold text-lg mb-2">{update.title}</h3>
                  <div className="text-sm text-muted-foreground">
                    {new Date(update.released_at).toLocaleDateString("pt-BR")}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* YOUTUBE VIDEOS */}
      <YouTubeSection />

      {/* DOWNLOAD SECTION */}
      <section id="download" className="py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-secondary/10" />
        <div className="absolute inset-0 warfare-grid opacity-5" />
        
        <div className="container mx-auto px-4 relative">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-primary/30 bg-primary/5 mb-8">
              <Server className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium">Servidores {stats.uptime} Online</span>
            </div>
            
            <h2 className="text-4xl md:text-5xl font-black mb-6">
              Pronto para o <span className="text-primary">Combate</span>?
            </h2>
            <p className="text-xl text-muted-foreground mb-10 max-w-xl mx-auto">
              Baixe agora e entre na batalha. Instalação rápida e suporte 24 horas.
            </p>
            
            <Button
              size="lg"
              onClick={() => window.open("#", "_blank")}
              className="warfare-btn-primary font-bold text-xl px-14 py-8 gap-4"
            >
              <Download className="w-6 h-6" />
              BAIXAR AGORA
            </Button>
          </div>
        </div>
      </section>

      {/* Trailer Modal */}
      <Dialog open={showTrailer} onOpenChange={setShowTrailer}>
        <DialogContent className="sm:max-w-4xl p-0 overflow-hidden bg-background border-primary/30">
          <DialogTitle className="sr-only">Trailer</DialogTitle>
          <div className="relative aspect-video">
            {showTrailer && trailerUrl && (
              <iframe
                src={getEmbedUrl(trailerUrl)}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WarfareLayout;
