import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";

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

  return (
    <section id="updates" className="py-20">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            <span className="text-primary">Atualizações</span> Recentes
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Confira o histórico completo de patches e atualizações
          </p>
        </div>

        <div className="max-w-4xl mx-auto space-y-6">
          {updates.map((update) => (
            <Card
              key={update.id}
              className="border-border/50 hover:border-primary/50 transition-all"
            >
              <CardHeader>
                <div className="flex flex-wrap items-center gap-3">
                  <CardTitle className="text-2xl">v{update.version}</CardTitle>
                  <Badge
                    variant={
                      update.type === "patch"
                        ? "default"
                        : update.type === "hotfix"
                        ? "destructive"
                        : "secondary"
                    }
                  >
                    {update.type.toUpperCase()}
                  </Badge>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="w-4 h-4" />
                    {new Date(update.released_at).toLocaleDateString("pt-BR")}
                  </div>
                </div>
                <p className="text-base font-semibold text-primary">{update.title}</p>
                <p className="text-sm text-muted-foreground">{update.description}</p>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {update.changes.map((change, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm">
                      <span className="text-primary mt-1">•</span>
                      <span>{change}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default UpdatesSection;
