import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sparkles } from "lucide-react";

interface FeaturedWeapon {
  id: string;
  name: string;
  image_url: string | null;
  category: string;
  weapon_type: string;
}

const FeaturedWeaponsSection = () => {
  const [weapons, setWeapons] = useState<FeaturedWeapon[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFeaturedWeapons = async () => {
      const { data, error } = await supabase
        .from("weapons")
        .select("id, name, image_url, category, weapon_type")
        .eq("is_active", true)
        .eq("is_featured", true)
        .order("featured_order", { ascending: true });

      if (!error && data) {
        setWeapons(data);
      }
      setLoading(false);
    };

    fetchFeaturedWeapons();
  }, []);

  if (loading || weapons.length === 0) {
    return null;
  }

  const getCategoryLabel = (category: string) => {
    const categories: Record<string, string> = {
      Assault: "Fuzileiro",
      SMG: "SMG",
      Sniper: "Sniper",
      Shotgun: "Escopeta",
      LMG: "Metralhadora",
      Pistol: "Pistola",
      Knife: "Faca",
      Grenade: "Granada",
      Other: "Outros",
    };
    return categories[category] || category;
  };

  return (
    <section className="py-16 bg-gradient-to-b from-background to-muted/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 mb-4">
            <Sparkles className="h-6 w-6 text-primary" />
            <h2 className="text-3xl md:text-4xl font-bold">Novidades na Loja</h2>
            <Sparkles className="h-6 w-6 text-primary" />
          </div>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Confira as armas mais recentes disponíveis na loja do jogo
          </p>
        </div>

        <Carousel
          opts={{
            align: "start",
            loop: true,
          }}
          className="w-full max-w-5xl mx-auto"
        >
          <CarouselContent className="-ml-2 md:-ml-4">
            {weapons.map((weapon) => (
              <CarouselItem
                key={weapon.id}
                className="pl-2 md:pl-4 basis-full sm:basis-1/2 lg:basis-1/3"
              >
                <Card className="overflow-hidden border-primary/20 hover:border-primary/50 transition-all duration-300 group">
                  <CardContent className="p-0">
                    <div className="relative aspect-video bg-gradient-to-br from-muted to-muted/50 overflow-hidden">
                      {weapon.image_url ? (
                        <img
                          src={weapon.image_url}
                          alt={weapon.name}
                          className="w-full h-full object-contain p-4 group-hover:scale-110 transition-transform duration-500"
                        />
                      ) : (
                        <div className="flex items-center justify-center h-full text-muted-foreground">
                          Sem imagem
                        </div>
                      )}
                      <Badge
                        variant="secondary"
                        className="absolute top-2 right-2 bg-primary text-primary-foreground"
                      >
                        {getCategoryLabel(weapon.category)}
                      </Badge>
                    </div>
                    <div className="p-4 text-center bg-card">
                      <h3 className="font-semibold text-lg truncate">
                        {weapon.name}
                      </h3>
                    </div>
                  </CardContent>
                </Card>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious className="hidden md:flex -left-12" />
          <CarouselNext className="hidden md:flex -right-12" />
        </Carousel>
      </div>
    </section>
  );
};

export default FeaturedWeaponsSection;
