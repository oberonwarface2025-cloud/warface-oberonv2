import { useState, useEffect } from "react";
import { Smartphone, Apple, Download, CheckCircle, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const Install = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Check if iOS
    const isIOSDevice = /iPad|iPhone|iPod/.test(navigator.userAgent);
    setIsIOS(isIOSDevice);

    // Check if already installed
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
    }

    // Listen for install prompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;

    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === "accepted") {
      setIsInstalled(true);
    }
    setDeferredPrompt(null);
  };

  return (
    <div className="min-h-screen bg-background pt-20">
      <div className="container mx-auto px-4 py-12">
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="mb-6 gap-2 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar
        </Button>

        <div className="max-w-2xl mx-auto text-center">
          <div className="mb-8">
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-primary/20 flex items-center justify-center border border-primary/30">
              <Smartphone className="w-10 h-10 text-primary" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-foreground mb-4">
              INSTALAR APP
            </h1>
            <p className="text-muted-foreground text-lg">
              Tenha o Oberon Project na tela inicial do seu celular
            </p>
          </div>

          {isInstalled ? (
            <Card className="bg-card/50 border-green-500/30">
              <CardContent className="p-8">
                <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                <h2 className="text-xl font-bold text-foreground mb-2">
                  App Instalado!
                </h2>
                <p className="text-muted-foreground">
                  O Oberon Project já está na sua tela inicial.
                </p>
              </CardContent>
            </Card>
          ) : isIOS ? (
            <Card className="bg-card/50 border-border/50">
              <CardContent className="p-8">
                <Apple className="w-12 h-12 text-foreground mx-auto mb-6" />
                <h2 className="text-xl font-bold text-foreground mb-4">
                  Instalar no iPhone/iPad
                </h2>
                <div className="text-left space-y-4 text-muted-foreground">
                  <div className="flex items-start gap-3">
                    <span className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold shrink-0">
                      1
                    </span>
                    <p>Toque no botão <strong className="text-foreground">Compartilhar</strong> (ícone de quadrado com seta) na barra inferior do Safari</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold shrink-0">
                      2
                    </span>
                    <p>Role para baixo e toque em <strong className="text-foreground">"Adicionar à Tela de Início"</strong></p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold shrink-0">
                      3
                    </span>
                    <p>Toque em <strong className="text-foreground">"Adicionar"</strong> no canto superior direito</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-card/50 border-border/50">
              <CardContent className="p-8">
                <Smartphone className="w-12 h-12 text-primary mx-auto mb-6" />
                <h2 className="text-xl font-bold text-foreground mb-4">
                  Instalar no Android
                </h2>
                
                {deferredPrompt ? (
                  <>
                    <p className="text-muted-foreground mb-6">
                      Clique no botão abaixo para instalar o app diretamente no seu celular.
                    </p>
                    <Button 
                      size="lg" 
                      onClick={handleInstall}
                      className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold gap-2 w-full sm:w-auto"
                    >
                      <Download className="w-5 h-5" />
                      INSTALAR AGORA
                    </Button>
                  </>
                ) : (
                  <>
                    <p className="text-muted-foreground mb-6">
                      Siga os passos abaixo para instalar o app:
                    </p>
                    <div className="text-left space-y-4 text-muted-foreground mb-6">
                      <div className="flex items-start gap-3">
                        <span className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold shrink-0">
                          1
                        </span>
                        <p>Abra o menu do navegador (três pontos no canto superior)</p>
                      </div>
                      <div className="flex items-start gap-3">
                        <span className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold shrink-0">
                          2
                        </span>
                        <p>Toque em <strong className="text-foreground">"Instalar aplicativo"</strong> ou <strong className="text-foreground">"Adicionar à tela inicial"</strong></p>
                      </div>
                      <div className="flex items-start gap-3">
                        <span className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold shrink-0">
                          3
                        </span>
                        <p>Confirme tocando em <strong className="text-foreground">"Instalar"</strong></p>
                      </div>
                    </div>
                    <Button 
                      size="lg" 
                      variant="outline"
                      onClick={() => window.location.reload()}
                      className="gap-2 border-primary/50 text-primary hover:bg-primary/10"
                    >
                      <Download className="w-5 h-5" />
                      VERIFICAR INSTALAÇÃO
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          )}

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-card/30 border border-border/30 rounded-lg p-4">
              <h3 className="font-bold text-foreground mb-1">Acesso Rápido</h3>
              <p className="text-sm text-muted-foreground">Abra direto da tela inicial</p>
            </div>
            <div className="bg-card/30 border border-border/30 rounded-lg p-4">
              <h3 className="font-bold text-foreground mb-1">Funciona Offline</h3>
              <p className="text-sm text-muted-foreground">Carrega mesmo sem internet</p>
            </div>
            <div className="bg-card/30 border border-border/30 rounded-lg p-4">
              <h3 className="font-bold text-foreground mb-1">Sem Download</h3>
              <p className="text-sm text-muted-foreground">Não ocupa espaço no celular</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Install;
