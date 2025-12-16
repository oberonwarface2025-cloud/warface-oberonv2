import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/contexts/ThemeContext";
import { Button } from "@/components/ui/button";
import { ArrowLeft, FileText, Shield, AlertTriangle } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

interface EulaContent {
  id: string;
  title: string;
  content: string;
  updated_at: string;
}

const Eula = () => {
  const [eula, setEula] = useState<EulaContent | null>(null);
  const [loading, setLoading] = useState(true);
  const { theme } = useTheme();
  const navigate = useNavigate();
  const isCombat = theme === "combat";

  useEffect(() => {
    fetchEula();
  }, []);

  const fetchEula = async () => {
    try {
      const { data, error } = await supabase
        .from("eula_content")
        .select("*")
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      setEula(data);
    } catch (error) {
      console.error("Error fetching EULA:", error);
    } finally {
      setLoading(false);
    }
  };

  const renderMarkdown = (content: string) => {
    // Simple markdown-like rendering
    return content.split('\n').map((line, index) => {
      if (line.startsWith('# ')) {
        return (
          <h1 key={index} className={`text-3xl font-bold mb-4 mt-8 first:mt-0 ${isCombat ? "font-mono text-primary" : ""}`}>
            {line.substring(2)}
          </h1>
        );
      }
      if (line.startsWith('## ')) {
        return (
          <h2 key={index} className={`text-2xl font-bold mb-3 mt-6 ${isCombat ? "font-mono text-primary/90" : ""}`}>
            {isCombat && <span className="text-primary/50 mr-2">//</span>}
            {line.substring(3)}
          </h2>
        );
      }
      if (line.startsWith('### ')) {
        return (
          <h3 key={index} className={`text-xl font-semibold mb-2 mt-4 ${isCombat ? "font-mono" : ""}`}>
            {line.substring(4)}
          </h3>
        );
      }
      if (line.startsWith('- ')) {
        return (
          <li key={index} className={`ml-6 mb-1 ${isCombat ? "font-mono list-none before:content-['►'] before:text-primary before:mr-2" : "list-disc"}`}>
            {line.substring(2)}
          </li>
        );
      }
      if (line.trim() === '') {
        return <br key={index} />;
      }
      return (
        <p key={index} className={`mb-2 ${isCombat ? "font-mono text-foreground/90" : ""}`}>
          {line}
        </p>
      );
    });
  };

  return (
    <div className={`min-h-screen bg-background ${isCombat ? "scanlines" : ""}`}>
      <Header />
      
      <main className="container mx-auto px-4 pt-24 pb-12">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <Button
              variant="ghost"
              onClick={() => navigate("/")}
              className={`mb-4 gap-2 ${isCombat ? "font-mono" : ""}`}
            >
              <ArrowLeft className="w-4 h-4" />
              {isCombat ? "// VOLTAR" : "Voltar"}
            </Button>

            <div className={`flex items-center gap-3 mb-2 ${isCombat ? "hud-bracket" : ""}`}>
              <FileText className={`w-8 h-8 text-primary ${isCombat ? "animate-pulse" : ""}`} />
              <h1 className={`text-4xl font-bold ${isCombat ? "font-mono tracking-wider text-primary glitch-text" : "bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent"}`}>
                {eula?.title || (isCombat ? "PROTOCOL" : "Termos de Uso")}
              </h1>
            </div>
            {eula && (
              <p className={`text-sm text-muted-foreground ${isCombat ? "font-mono" : ""}`}>
                {isCombat ? "// ÚLTIMA ATUALIZAÇÃO: " : "Última atualização: "}
                {new Date(eula.updated_at).toLocaleDateString("pt-BR")}
              </p>
            )}
          </div>

          {/* Warning Banner */}
          <div className={`mb-8 p-4 flex items-start gap-3 ${
            isCombat 
              ? "bg-primary/10 border border-primary/30 corner-cut" 
              : "bg-yellow-500/10 border border-yellow-500/30 rounded-lg"
          }`}>
            <AlertTriangle className={`w-5 h-5 mt-0.5 ${isCombat ? "text-primary" : "text-yellow-500"}`} />
            <div className={isCombat ? "font-mono text-sm" : "text-sm"}>
              <strong>{isCombat ? "ATENÇÃO:" : "Importante:"}</strong>{" "}
              {isCombat 
                ? "Ao acessar nossos servidores, você concorda automaticamente com todos os termos abaixo."
                : "Ao utilizar nossos serviços, você concorda com os termos descritos abaixo."}
            </div>
          </div>

          {/* Content */}
          {loading ? (
            <div className="text-center py-12">
              <div className={`animate-pulse ${isCombat ? "font-mono text-primary" : ""}`}>
                {isCombat ? "CARREGANDO PROTOCOLO..." : "Carregando..."}
              </div>
            </div>
          ) : eula ? (
            <div className={`p-8 ${
              isCombat 
                ? "bg-card/50 border border-primary/30 corner-cut" 
                : "bg-card border border-border rounded-xl"
            }`}>
              <div className="prose prose-invert max-w-none">
                {renderMarkdown(eula.content)}
              </div>
            </div>
          ) : (
            <div className={`text-center py-12 ${isCombat ? "border border-primary/30 corner-cut" : "border border-border rounded-lg"}`}>
              <Shield className={`w-12 h-12 mx-auto mb-4 ${isCombat ? "text-primary" : "text-muted-foreground"}`} />
              <p className={`text-muted-foreground ${isCombat ? "font-mono" : ""}`}>
                {isCombat ? "// CONTEÚDO NÃO ENCONTRADO" : "Conteúdo não disponível"}
              </p>
            </div>
          )}

          {/* Acceptance */}
          <div className={`mt-8 p-6 text-center ${
            isCombat 
              ? "bg-card/30 border border-primary/20 corner-cut" 
              : "bg-muted/50 rounded-lg"
          }`}>
            <Shield className={`w-8 h-8 mx-auto mb-3 ${isCombat ? "text-primary" : "text-primary"}`} />
            <p className={`text-muted-foreground ${isCombat ? "font-mono text-sm" : ""}`}>
              {isCombat 
                ? "Ao jogar em nossos servidores, você confirma ter lido e aceito todos os termos acima."
                : "Ao utilizar nossos serviços, você confirma que leu e concorda com todos os termos acima."}
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Eula;
