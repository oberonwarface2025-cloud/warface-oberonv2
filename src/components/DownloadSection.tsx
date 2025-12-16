import { useEffect, useState } from "react";
import { Download, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";

interface DownloadData {
  id: string;
  title: string;
  version: string;
  download_url: string;
  file_size: string;
}

const DownloadSection = () => {
  const [downloadData, setDownloadData] = useState<DownloadData | null>(null);

  useEffect(() => {
    const fetchDownload = async () => {
      const { data } = await supabase
        .from("downloads")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (data) setDownloadData(data);
    };

    fetchDownload();
  }, []);

  return (
    <section id="download" className="py-20 relative">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Baixe <span className="text-primary">Warface Oberon</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Comece sua jornada agora mesmo. Download gratuito e instalação simples.
          </p>
        </div>

        <div className="max-w-4xl mx-auto">
          <Card className="border-primary/20 shadow-intense">
            <CardHeader>
              <CardTitle className="text-2xl">
                {downloadData?.title || "Warface Oberon Client"}
              </CardTitle>
              <CardDescription>
                Versão {downloadData?.version || "2.1.5"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-semibold mb-3">Recursos Inclusos</h4>
                  <ul className="space-y-2">
                    <li className="flex items-center gap-2 text-sm">
                      <Check className="w-4 h-4 text-primary" />
                      <span>Todos os mapas e modos</span>
                    </li>
                    <li className="flex items-center gap-2 text-sm">
                      <Check className="w-4 h-4 text-primary" />
                      <span>Conteúdo exclusivo Oberon</span>
                    </li>
                    <li className="flex items-center gap-2 text-sm">
                      <Check className="w-4 h-4 text-primary" />
                      <span>Suporte para mods</span>
                    </li>
                    <li className="flex items-center gap-2 text-sm">
                      <Check className="w-4 h-4 text-primary" />
                      <span>Multiplayer e offline</span>
                    </li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-semibold mb-3">Requisitos Mínimos</h4>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li>• Windows 10 64-bit</li>
                    <li>• Intel Core i5-6600K</li>
                    <li>• 8 GB RAM</li>
                    <li>• NVIDIA GTX 1060 6GB</li>
                  </ul>
                </div>
              </div>

              <Button
                size="lg"
                className="w-full shadow-glow hover:scale-105 transition-transform"
                onClick={() => downloadData?.download_url && window.open(downloadData.download_url, "_blank")}
                disabled={!downloadData}
              >
                <Download className="w-5 h-5 mr-2" />
                Baixar Warface Oberon ({downloadData?.file_size || "4.2 GB"})
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
};

export default DownloadSection;
