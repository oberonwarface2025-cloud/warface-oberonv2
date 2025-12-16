import { Download, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import heroImage from "@/assets/warface-hero.jpg";

const HeroSection = () => {
  const scrollToDownload = () => {
    const element = document.getElementById("download");
    element?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      id="home"
      className="relative min-h-screen flex items-center justify-center overflow-hidden"
    >
      {/* Background Image with Overlay */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: `url(${heroImage})`,
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-background/95 via-background/70 to-background" />
      </div>

      {/* Content */}
      <div className="relative z-10 container mx-auto px-4 text-center">
        <div className="animate-fade-in">
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold mb-6 bg-gradient-to-r from-foreground via-primary to-foreground bg-clip-text text-transparent">
            WARFACE OBERON
          </h1>
          <p className="text-xl md:text-2xl text-muted-foreground mb-8 max-w-3xl mx-auto">
            Entre na batalha mais intensa do mundo FPS. Combate tático, armas personalizáveis e mapas épicos te esperam.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button
              size="lg"
              className="shadow-intense hover:scale-105 transition-transform text-lg px-8 py-6"
              onClick={scrollToDownload}
            >
              <Download className="w-5 h-5 mr-2" />
              Download Gratuito
            </Button>
            <Button
              size="lg"
              variant="secondary"
              className="text-lg px-8 py-6 hover:scale-105 transition-transform"
            >
              <Play className="w-5 h-5 mr-2" />
              Assistir Trailer
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mt-20 max-w-4xl mx-auto">
          <div className="animate-fade-in">
            <div className="text-4xl md:text-5xl font-bold text-primary mb-2">10M+</div>
            <div className="text-sm text-muted-foreground">Jogadores Ativos</div>
          </div>
          <div className="animate-fade-in" style={{ animationDelay: "0.1s" }}>
            <div className="text-4xl md:text-5xl font-bold text-primary mb-2">50+</div>
            <div className="text-sm text-muted-foreground">Armas Únicas</div>
          </div>
          <div className="animate-fade-in" style={{ animationDelay: "0.2s" }}>
            <div className="text-4xl md:text-5xl font-bold text-primary mb-2">30+</div>
            <div className="text-sm text-muted-foreground">Mapas Épicos</div>
          </div>
          <div className="animate-fade-in" style={{ animationDelay: "0.3s" }}>
            <div className="text-4xl md:text-5xl font-bold text-primary mb-2">24/7</div>
            <div className="text-sm text-muted-foreground">Servidores Online</div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
