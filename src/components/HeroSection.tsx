import { Download, Play, Target, Crosshair, Map, Server, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import heroImage from "@/assets/warface-hero.jpg";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";

const HeroSection = () => {
  const [wallpaper, setWallpaper] = useState<string>(heroImage);
  const [loading, setLoading] = useState(true);
  const [trailerUrl, setTrailerUrl] = useState<string>("");
  const [showTrailer, setShowTrailer] = useState(false);
  const [stats, setStats] = useState({
    players: "1.450+",
    weapons: "4.500+",
    maps: "50+",
    uptime: "24/7"
  });

  useEffect(() => {
    const fetchSettings = async () => {
      const { data } = await supabase
        .from("site_settings")
        .select("key, value");
      
      if (data) {
        data.forEach(item => {
          if (item.key === "hero_wallpaper" && item.value) {
            setWallpaper(item.value);
          }
          if (item.key === "trailer_url" && item.value) {
            setTrailerUrl(item.value);
          }
          if (item.key === "stat_players") setStats(s => ({ ...s, players: item.value }));
          if (item.key === "stat_battles") setStats(s => ({ ...s, weapons: item.value }));
          if (item.key === "stat_years") setStats(s => ({ ...s, maps: item.value }));
        });
      }
      setLoading(false);
    };
    fetchSettings();
  }, []);

  const scrollToDownload = () => {
    const element = document.getElementById("download");
    element?.scrollIntoView({ behavior: "smooth" });
  };

  const getEmbedUrl = (url: string) => {
    if (!url) return "";
    // Convert YouTube watch URL to embed URL
    const youtubeMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/);
    if (youtubeMatch) {
      return `https://www.youtube.com/embed/${youtubeMatch[1]}?autoplay=1`;
    }
    return url;
  };

  const statItems = [
    { value: stats.players, label: "JOGADORES ATIVOS", icon: Target },
    { value: stats.weapons, label: "ARMAS ÚNICAS", icon: Crosshair },
    { value: stats.maps, label: "MAPAS ÉPICOS", icon: Map },
    { value: stats.uptime, label: "SERVIDORES ONLINE", icon: Server },
  ];

  return (
    <section
      id="home"
      className="relative min-h-screen flex items-center overflow-hidden pt-20"
    >
      {/* Background */}
      <div
        className={`absolute inset-0 bg-cover bg-center bg-no-repeat transition-opacity duration-300 ${loading ? 'opacity-0' : 'opacity-100'}`}
        style={{ backgroundImage: `url(${wallpaper})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-background/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/50" />
      </div>

      {/* Content */}
      <div className="relative z-10 container mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left Content */}
          <div className="animate-fade-in">
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-black leading-none mb-6">
              <span className="text-white italic">WARFACE</span>
              <br />
              <span className="text-primary">OBERON</span>
            </h1>
            
            <p className="text-lg md:text-xl text-muted-foreground mb-8 max-w-lg">
              Entre na batalha mais intensa do mundo FPS. Combate tático, armas personalizáveis e mapas épicos te esperam.
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              <Button
                size="lg"
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-lg px-8 py-6 gap-2"
                onClick={scrollToDownload}
              >
                <Download className="w-5 h-5" />
                ALISTAR-SE AGORA
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-white/30 bg-white/5 hover:bg-white/10 text-white font-bold text-lg px-8 py-6 gap-2"
                onClick={() => setShowTrailer(true)}
                disabled={!trailerUrl}
              >
                <Play className="w-5 h-5" />
                VER TRAILER
              </Button>
            </div>
          </div>

          {/* Right Stats Panel */}
          <div className="animate-fade-in" style={{ animationDelay: "0.2s" }}>
            <div className="relative border border-primary/50 bg-background/60 backdrop-blur-sm p-6">
              {/* Corner decorations */}
              <div className="absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2 border-primary" />
              <div className="absolute -top-1 -right-1 w-4 h-4 border-t-2 border-r-2 border-primary" />
              <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-2 border-l-2 border-primary" />
              <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 border-primary" />
              
              <div className="text-xs text-primary font-mono mb-6 tracking-wider">
                // ESTATÍSTICAS DE COMBATE
              </div>
              
              <div className="grid grid-cols-2 gap-6">
                {statItems.map((stat, index) => (
                  <div
                    key={stat.label}
                    className="relative"
                    style={{ animationDelay: `${0.3 + index * 0.1}s` }}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-3xl md:text-4xl font-black text-primary mb-1">
                          {stat.value}
                        </div>
                        <div className="text-xs text-muted-foreground tracking-wider">
                          {stat.label}
                        </div>
                      </div>
                      <div className="w-10 h-10 rounded-full border border-primary/30 flex items-center justify-center">
                        <stat.icon className="w-5 h-5 text-primary/60" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Trailer Modal */}
      <Dialog open={showTrailer} onOpenChange={setShowTrailer}>
        <DialogContent className="sm:max-w-4xl p-0 bg-black border-primary/50 overflow-hidden">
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
    </section>
  );
};

export default HeroSection;