import { useEffect, useState } from "react";
import * as LucideIcons from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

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
    <section id="community" className="py-20 bg-secondary/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Junte-se à <span className="text-primary">Comunidade</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Conecte-se com milhares de jogadores e participe de eventos
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto mb-12">
          {communityLinks.map((link) => {
            const Icon = getIcon(link.icon);
            return (
              <Card
                key={link.id}
                className="border-border/50 hover:border-primary/50 transition-all cursor-pointer group hover:scale-105"
                onClick={() => window.open(link.url, "_blank")}
              >
                <CardHeader>
                  <Icon className="w-12 h-12 mb-4 text-primary group-hover:scale-110 transition-transform" />
                  <CardTitle>{link.name}</CardTitle>
                  <CardDescription>{link.description}</CardDescription>
                </CardHeader>
              </Card>
            );
          })}
        </div>

        <div className="text-center">
          <Card className="max-w-3xl mx-auto border-primary/20 shadow-intense">
            <CardContent className="p-8">
              <h3 className="text-2xl font-bold mb-3">Quer fazer parte da equipe?</h3>
              <p className="text-muted-foreground mb-6">
                Estamos sempre procurando por moderadores e criadores de conteúdo.
              </p>
              <Button size="lg" className="shadow-glow">
                <LucideIcons.Users className="w-5 h-5 mr-2" />
                Candidate-se Agora
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
};

export default CommunitySection;
