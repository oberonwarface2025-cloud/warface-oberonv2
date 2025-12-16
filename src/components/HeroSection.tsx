import { Download, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import heroImage from "@/assets/warface-hero.jpg";
import { useTheme } from "@/contexts/ThemeContext";

const HeroSection = () => {
  const { theme } = useTheme();

  const scrollToDownload = () => {
    const element = document.getElementById("download");
    element?.scrollIntoView({ behavior: "smooth" });
  };

  const content = {
    oberon: {
      title: "WARFACE OBERON",
      subtitle: "Entre na batalha mais intensa do mundo FPS. Combate tático, armas personalizáveis e mapas épicos te esperam.",
      stats: [
        { value: "10M+", label: "Jogadores Ativos" },
        { value: "50+", label: "Armas Únicas" },
        { value: "30+", label: "Mapas Épicos" },
        { value: "24/7", label: "Servidores Online" },
      ],
    },
    tactical: {
      title: "TACTICAL OPS",
      subtitle: "Operações militares de elite. Estratégia, precisão e trabalho em equipe definem a vitória no campo de batalha.",
      stats: [
        { value: "5M+", label: "Operadores Ativos" },
        { value: "80+", label: "Arsenal Militar" },
        { value: "25+", label: "Zonas de Guerra" },
        { value: "99.9%", label: "Uptime Servidor" },
      ],
    },
  };

  const { title, subtitle, stats } = content[theme];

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
        {theme === "tactical" && (
          <div className="absolute inset-0 opacity-30" style={{
            backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 2px, hsl(82 65% 45% / 0.03) 2px, hsl(82 65% 45% / 0.03) 4px)"
          }} />
        )}
      </div>

      {/* Content */}
      <div className="relative z-10 container mx-auto px-4 text-center">
        <div className="animate-fade-in">
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold mb-6 bg-gradient-to-r from-foreground via-primary to-foreground bg-clip-text text-transparent">
            {title}
          </h1>
          <p className="text-xl md:text-2xl text-muted-foreground mb-8 max-w-3xl mx-auto">
            {subtitle}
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
          {stats.map((stat, index) => (
            <div
              key={stat.label}
              className="animate-fade-in"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="text-4xl md:text-5xl font-bold text-primary mb-2">
                {stat.value}
              </div>
              <div className="text-sm text-muted-foreground">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
