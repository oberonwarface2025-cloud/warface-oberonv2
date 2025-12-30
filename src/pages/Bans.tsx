import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/contexts/ThemeContext";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Search, Ban, AlertTriangle, Calendar, User, Zap } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

interface BanRecord {
  id: string;
  nick: string;
  reason: string;
  banned_at: string;
  status: string;
  expires_at: string | null;
  is_permanent: boolean;
}

const Bans = () => {
  const [bans, setBans] = useState<BanRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const { theme } = useTheme();
  const navigate = useNavigate();
  const isCombat = theme === "combat";
  const isFuturista = theme === "futurista";

  useEffect(() => {
    fetchBans();
  }, []);

  const fetchBans = async () => {
    try {
      const { data, error } = await supabase
        .from("bans")
        .select("*")
        // Ordena pela criação do registro (último ban cadastrado primeiro)
        .order("created_at", { ascending: false })
        // Desempate: data do ban
        .order("banned_at", { ascending: false });

      if (error) throw error;
      setBans(data || []);
    } catch (error) {
      console.error("Error fetching bans:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredBans = bans.filter((ban) =>
    ban.nick.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "destructive";
      case "expired":
        return "secondary";
      case "appealed":
        return "outline";
      default:
        return "default";
    }
  };

  return (
    <div className={`min-h-screen bg-background ${isCombat ? "scanlines" : ""} ${isFuturista ? "hex-pattern" : ""}`}>
      <Header />
      
      {/* Futurista decorative elements */}
      {isFuturista && (
        <div className="fixed inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-1/4 -left-20 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-secondary/10 rounded-full blur-3xl" />
        </div>
      )}
      
      <main className="container mx-auto px-4 pt-24 pb-12 relative z-10">
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate("/")}
            className={`mb-4 gap-2 ${isCombat ? "font-mono" : ""} ${isFuturista ? "text-primary hover:text-primary/80" : ""}`}
          >
            <ArrowLeft className="w-4 h-4" />
            {isCombat ? "// VOLTAR" : "Voltar"}
          </Button>

          <div className={`flex items-center gap-3 mb-2 ${isCombat ? "hud-bracket" : ""}`}>
            {isFuturista ? (
              <Zap className="w-8 h-8 text-primary animate-pulse" />
            ) : (
              <Ban className={`w-8 h-8 ${isCombat ? "text-primary" : "text-destructive"}`} />
            )}
            <h1 className={`text-4xl font-bold ${
              isCombat ? "font-mono tracking-wider text-primary glitch-text" : 
              isFuturista ? "text-shimmer" :
              "bg-gradient-to-r from-primary to-destructive bg-clip-text text-transparent"
            }`}>
              {isCombat ? "LISTA DE BANIDOS" : isFuturista ? "REGISTROS DE EXCLUSÃO" : "Lista de Banidos"}
            </h1>
          </div>
          <p className={`text-muted-foreground ${isCombat ? "font-mono" : ""}`}>
            {isCombat ? "// Jogadores marcados por violação de regras" : 
             isFuturista ? "◈ Jogadores excluídos do sistema por violação de protocolos" :
             "Jogadores banidos por violação das regras do servidor"}
          </p>
        </div>

        {/* Search */}
        <div className={`relative mb-8 max-w-md ${isCombat ? "corner-cut" : ""}`}>
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder={isCombat ? "// BUSCAR NICK..." : isFuturista ? "◈ Buscar jogador..." : "Buscar por nick..."}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`pl-10 ${
              isCombat ? "font-mono bg-background/50 border-primary/30 focus:border-primary" : 
              isFuturista ? "bg-background/50 border-primary/30 focus:border-primary rounded-xl" :
              ""
            }`}
          />
        </div>

        {/* Ban List */}
        {loading ? (
          <div className="text-center py-12">
            <div className={`animate-pulse ${isCombat ? "font-mono text-primary" : ""}`}>
              {isCombat ? "CARREGANDO DADOS..." : "Carregando..."}
            </div>
          </div>
        ) : filteredBans.length === 0 ? (
          <div className={`text-center py-12 ${isCombat ? "border border-primary/30 corner-cut" : "border border-border rounded-lg"}`}>
            <AlertTriangle className={`w-12 h-12 mx-auto mb-4 ${isCombat ? "text-primary" : "text-muted-foreground"}`} />
            <p className={`text-muted-foreground ${isCombat ? "font-mono" : ""}`}>
              {searchTerm ? (isCombat ? "// NENHUM REGISTRO ENCONTRADO" : "Nenhum resultado encontrado") : (isCombat ? "// LISTA VAZIA" : "Nenhum jogador banido")}
            </p>
          </div>
        ) : (
          <div className="grid gap-4">
            {filteredBans.map((ban, index) => (
              <div
                key={ban.id}
                className={`p-6 transition-all duration-300 ${
                  isCombat
                    ? "bg-card/50 border border-primary/30 corner-cut hover:border-primary hover:shadow-glow"
                    : "bg-card border border-border rounded-lg hover:shadow-lg"
                }`}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-lg ${isCombat ? "bg-primary/20 corner-cut" : "bg-destructive/10"}`}>
                      <User className={`w-6 h-6 ${isCombat ? "text-primary" : "text-destructive"}`} />
                    </div>
                    <div>
                      <h3 className={`text-xl font-bold ${isCombat ? "font-mono text-primary" : ""}`}>
                        {ban.nick}
                      </h3>
                      <p className={`text-sm text-muted-foreground ${isCombat ? "font-mono" : ""}`}>
                        {ban.reason}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    <div className={`flex items-center gap-2 text-sm text-muted-foreground ${isCombat ? "font-mono" : ""}`}>
                      <Calendar className="w-4 h-4" />
                      {new Date(ban.banned_at).toLocaleDateString("pt-BR")}
                    </div>
                    <div>
                      {ban.is_permanent ? (
                        <Badge variant="destructive" className={isCombat ? "font-mono uppercase" : ""}>
                          PERMANENTE
                        </Badge>
                      ) : ban.expires_at ? (
                        <Badge variant="outline" className={isCombat ? "font-mono" : ""}>
                          Até {new Date(ban.expires_at).toLocaleDateString("pt-BR")}
                        </Badge>
                      ) : null}
                    </div>
                    <Badge variant={getStatusColor(ban.status)} className={isCombat ? "font-mono uppercase" : ""}>
                      {ban.status === "active" ? "Ativo" :
                       ban.status === "expired" ? "Expirado" : "Apelado"}
                    </Badge>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Stats */}
        <div className={`mt-12 p-6 ${isCombat ? "border border-primary/30 corner-cut bg-card/30" : "border border-border rounded-lg bg-card"}`}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
            <div>
              <div className={`text-3xl font-bold ${isCombat ? "text-primary font-mono" : ""}`}>
                {bans.length}
              </div>
              <div className={`text-sm text-muted-foreground ${isCombat ? "font-mono" : ""}`}>
                Total de Banimentos
              </div>
            </div>
            <div>
              <div className={`text-3xl font-bold ${isCombat ? "text-primary font-mono" : ""}`}>
                {bans.filter(b => b.status === "active").length}
              </div>
              <div className={`text-sm text-muted-foreground ${isCombat ? "font-mono" : ""}`}>
                Bans Ativos
              </div>
            </div>
            <div>
              <div className={`text-3xl font-bold ${isCombat ? "text-primary font-mono" : ""}`}>
                {bans.filter(b => b.status === "expired").length}
              </div>
              <div className={`text-sm text-muted-foreground ${isCombat ? "font-mono" : ""}`}>
                Expirados
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Bans;
