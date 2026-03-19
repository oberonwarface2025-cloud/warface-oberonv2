import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/contexts/ThemeContext";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Search, Ban, AlertTriangle, Calendar, User, Zap, Shield, Clock, Flame, Skull, MessageSquareX } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import EsportsNavigation from "@/components/layouts/EsportsNavigation";
import CombatV2Header from "@/components/layouts/CombatV2Header";

interface BanRecord {
  id: string;
  nick: string;
  reason: string;
  banned_at: string;
  status: string;
  expires_at: string | null;
  is_permanent: boolean;
  source: 'bans' | 'ban_history';
  category?: 'account' | 'chat';
}

const Bans = () => {
  const [bans, setBans] = useState<BanRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const { theme } = useTheme();
  const navigate = useNavigate();
  const isCombat = theme === "combat" || theme === "combat-v2";
  const isFuturista = theme === "futurista";
  const isEsports = theme === "esports";
  const isCombatV2 = theme === "combat-v2";

  useEffect(() => {
    fetchBans();
  }, []);

  const fetchBans = async () => {
    try {
      // Fetch legacy bans from 'bans' table
      const { data: legacyBans, error: legacyError } = await supabase
        .from("bans")
        .select("*")
        .order("created_at", { ascending: false })
        .order("banned_at", { ascending: false });

      if (legacyError) throw legacyError;

      // Fetch ALL bans from ban_history (both chat and account)
      const { data: historyBans, error: historyError } = await supabase
        .from("ban_history")
        .select("*")
        .neq("status", "removed")
        .order("created_at", { ascending: false });

      if (historyError) throw historyError;

      // Map legacy bans
      const mappedLegacy: BanRecord[] = (legacyBans || []).map((ban) => ({
        id: ban.id,
        nick: ban.nick,
        reason: ban.reason,
        banned_at: ban.banned_at || ban.created_at,
        status: ban.status,
        expires_at: ban.expires_at,
        is_permanent: ban.is_permanent ?? true,
        source: 'bans' as const,
        category: 'account' as const,
      }));

      // Map history bans
      const mappedHistory: BanRecord[] = (historyBans || []).map((ban) => ({
        id: ban.id,
        nick: ban.nick,
        reason: ban.reason,
        banned_at: ban.banned_at,
        status: ban.status,
        expires_at: ban.expires_at,
        is_permanent: ban.ban_type === 'permanent',
        source: 'ban_history' as const,
        category: ban.category as 'account' | 'chat',
      }));

      // Combine and sort by date
      const allBans = [...mappedLegacy, ...mappedHistory]
        // Auto-remove expired chat bans (temporary bans whose period has ended)
        .filter(ban => {
          if (ban.category === 'chat' && !ban.is_permanent && ban.expires_at) {
            return new Date(ban.expires_at) > new Date();
          }
          return true;
        })
        .sort((a, b) => 
          new Date(b.banned_at).getTime() - new Date(a.banned_at).getTime()
        );

      setBans(allBans);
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

  const activeBans = bans.filter(b => b.status === "active").length;
  const expiredBans = bans.filter(b => b.status === "expired").length;
  const permanentBans = bans.filter(b => b.is_permanent).length;

  return (
    <div className={`min-h-screen bg-background ${isCombat ? "scanlines" : ""} ${isFuturista ? "hex-pattern" : ""} ${isEsports ? "pb-20" : ""}`}>
      {isEsports ? <EsportsNavigation /> : isCombatV2 ? <CombatV2Header /> : <Header />}
      
      {/* Background decorative elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-destructive/5 via-transparent to-transparent" />
        <div className="absolute top-1/4 -left-32 w-[500px] h-[500px] bg-destructive/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/4 -right-32 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[120px]" />
        {isFuturista && (
          <>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] border border-primary/5 rounded-full" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] border border-destructive/5 rounded-full animate-pulse" />
          </>
        )}
      </div>
      
      <main className="container mx-auto px-4 pt-24 pb-12 relative z-10">
        {/* Header Section */}
        <div className="mb-12">
          <Button
            variant="ghost"
            onClick={() => navigate("/")}
            className={`mb-6 gap-2 group ${isCombat ? "font-mono" : ""}`}
          >
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            {isCombat ? "// VOLTAR" : "Voltar"}
          </Button>

          <div className="relative">
            <div className={`flex items-center gap-4 mb-4 ${isCombat ? "hud-bracket p-4" : ""}`}>
              <div className={`p-4 rounded-2xl ${
                isFuturista 
                  ? "bg-gradient-to-br from-destructive/30 to-primary/20 neon-box" 
                  : "bg-destructive/20"
              }`}>
                {isFuturista ? (
                  <Skull className="w-10 h-10 text-destructive animate-pulse" />
                ) : (
                  <Ban className={`w-10 h-10 ${isCombat ? "text-primary" : "text-destructive"}`} />
                )}
              </div>
              <div>
                <h1 className={`text-4xl md:text-5xl font-bold ${
                  isCombat ? "font-mono tracking-wider text-primary glitch-text" : 
                  isFuturista ? "text-shimmer" :
                  "bg-gradient-to-r from-destructive via-primary to-destructive bg-clip-text text-transparent"
                }`}>
                  {isCombat ? "LISTA DE BANIDOS" : isFuturista ? "HALL DA INFÂMIA" : "Lista de Banidos"}
                </h1>
                <p className={`text-muted-foreground mt-1 ${isCombat ? "font-mono text-sm" : ""}`}>
                  {isCombat ? "// Registros de jogadores marcados por violações" : 
                   isFuturista ? "◈ Jogadores excluídos por violação de protocolos" :
                   "Jogadores banidos por violação das regras do servidor"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className={`p-5 rounded-xl transition-all duration-300 hover:scale-105 ${
            isCombat 
              ? "bg-card/80 border border-primary/30 corner-cut" 
              : isFuturista
              ? "bg-gradient-to-br from-card to-card/50 border border-primary/20 neon-box"
              : "bg-card border border-border"
          }`}>
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${isFuturista ? "bg-primary/20" : "bg-muted"}`}>
                <Shield className={`w-5 h-5 ${isFuturista ? "text-primary" : "text-muted-foreground"}`} />
              </div>
              <div>
                <div className={`text-2xl font-bold ${isCombat ? "font-mono text-primary" : isFuturista ? "text-primary" : ""}`}>
                  {bans.length}
                </div>
                <div className={`text-xs text-muted-foreground ${isCombat ? "font-mono" : ""}`}>
                  Total
                </div>
              </div>
            </div>
          </div>

          <div className={`p-5 rounded-xl transition-all duration-300 hover:scale-105 ${
            isCombat 
              ? "bg-card/80 border border-destructive/30 corner-cut" 
              : isFuturista
              ? "bg-gradient-to-br from-card to-destructive/10 border border-destructive/20"
              : "bg-card border border-border"
          }`}>
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${isFuturista ? "bg-destructive/20" : "bg-destructive/10"}`}>
                <Flame className="w-5 h-5 text-destructive" />
              </div>
              <div>
                <div className={`text-2xl font-bold text-destructive ${isCombat ? "font-mono" : ""}`}>
                  {activeBans}
                </div>
                <div className={`text-xs text-muted-foreground ${isCombat ? "font-mono" : ""}`}>
                  Ativos
                </div>
              </div>
            </div>
          </div>

          <div className={`p-5 rounded-xl transition-all duration-300 hover:scale-105 ${
            isCombat 
              ? "bg-card/80 border border-muted/30 corner-cut" 
              : isFuturista
              ? "bg-gradient-to-br from-card to-muted/20 border border-muted/20"
              : "bg-card border border-border"
          }`}>
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg bg-muted/50`}>
                <Clock className="w-5 h-5 text-muted-foreground" />
              </div>
              <div>
                <div className={`text-2xl font-bold text-muted-foreground ${isCombat ? "font-mono" : ""}`}>
                  {expiredBans}
                </div>
                <div className={`text-xs text-muted-foreground ${isCombat ? "font-mono" : ""}`}>
                  Expirados
                </div>
              </div>
            </div>
          </div>

          <div className={`p-5 rounded-xl transition-all duration-300 hover:scale-105 ${
            isCombat 
              ? "bg-card/80 border border-accent/30 corner-cut" 
              : isFuturista
              ? "bg-gradient-to-br from-card to-accent/10 border border-accent/20"
              : "bg-card border border-border"
          }`}>
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${isFuturista ? "bg-accent/20" : "bg-accent/10"}`}>
                <Skull className="w-5 h-5 text-accent" />
              </div>
              <div>
                <div className={`text-2xl font-bold text-accent ${isCombat ? "font-mono" : ""}`}>
                  {permanentBans}
                </div>
                <div className={`text-xs text-muted-foreground ${isCombat ? "font-mono" : ""}`}>
                  Permanentes
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className={`relative mb-8 max-w-lg ${isCombat ? "corner-cut" : ""}`}>
          <div className={`relative ${isFuturista ? "neon-box rounded-xl" : ""}`}>
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              placeholder={isCombat ? "// BUSCAR NICK..." : isFuturista ? "◈ Buscar jogador..." : "Buscar por nick..."}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`pl-12 h-12 text-base ${
                isCombat ? "font-mono bg-background/50 border-primary/30 focus:border-primary" : 
                isFuturista ? "bg-background/50 border-primary/30 focus:border-primary rounded-xl" :
                "rounded-lg"
              }`}
            />
          </div>
        </div>

        {/* Ban List */}
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <div className={`flex flex-col items-center gap-4 ${isCombat ? "font-mono" : ""}`}>
              <div className={`w-16 h-16 border-4 border-primary/30 border-t-primary rounded-full animate-spin`} />
              <span className="text-muted-foreground">
                {isCombat ? "CARREGANDO DADOS..." : "Carregando..."}
              </span>
            </div>
          </div>
        ) : filteredBans.length === 0 ? (
          <div className={`text-center py-24 ${
            isCombat ? "border border-primary/30 corner-cut bg-card/30" : 
            isFuturista ? "border border-primary/20 rounded-2xl bg-card/30 neon-box" :
            "border border-border rounded-2xl bg-card/30"
          }`}>
            <AlertTriangle className={`w-16 h-16 mx-auto mb-6 ${isCombat ? "text-primary" : "text-muted-foreground"}`} />
            <p className={`text-xl text-muted-foreground ${isCombat ? "font-mono" : ""}`}>
              {searchTerm 
                ? (isCombat ? "// NENHUM REGISTRO ENCONTRADO" : "Nenhum resultado encontrado") 
                : (isCombat ? "// LISTA VAZIA" : "Nenhum jogador banido")}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredBans.map((ban, index) => (
              <div
                key={ban.id}
                className={`group relative p-6 transition-all duration-300 hover:-translate-y-1 ${
                  isCombat
                    ? "bg-card/70 border border-primary/20 corner-cut hover:border-primary/60 hover:shadow-glow"
                    : isFuturista
                    ? "bg-gradient-to-r from-card via-card/80 to-card border border-primary/10 rounded-xl hover:border-primary/40 hover:shadow-glow"
                    : "bg-card border border-border rounded-xl hover:shadow-xl hover:border-primary/30"
                }`}
                style={{ 
                  animationDelay: `${index * 50}ms`,
                  opacity: 0,
                  animation: `fade-in 0.3s ease-out ${index * 50}ms forwards`
                }}
              >
                {/* Status indicator bar */}
                <div className={`absolute left-0 top-0 bottom-0 w-1 ${
                  ban.status === "active" 
                    ? "bg-gradient-to-b from-destructive to-destructive/50" 
                    : "bg-gradient-to-b from-muted to-muted/50"
                } ${isCombat ? "" : "rounded-l-xl"}`} />

                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pl-4">
                  {/* User info */}
                  <div className="flex items-center gap-4">
                    <div className={`relative p-3 rounded-xl ${
                      ban.status === "active"
                        ? isFuturista 
                          ? "bg-gradient-to-br from-destructive/30 to-destructive/10" 
                          : "bg-destructive/15"
                        : "bg-muted/30"
                    }`}>
                      <User className={`w-7 h-7 ${
                        ban.status === "active" ? "text-destructive" : "text-muted-foreground"
                      }`} />
                      {ban.is_permanent && (
                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-destructive rounded-full flex items-center justify-center">
                          <Flame className="w-2.5 h-2.5 text-white" />
                        </div>
                      )}
                    </div>
                    <div>
                      <h3 className={`text-xl font-bold ${
                        isCombat ? "font-mono text-primary" : 
                        isFuturista ? "text-foreground" : ""
                      }`}>
                        {ban.nick}
                      </h3>
                      <div className={`flex items-center gap-2 mt-1 ${isCombat ? "font-mono" : ""}`}>
                        {ban.reason === "FEZ O L" ? (
                          <span className="rainbow-badge inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold text-white border-2 border-white/30 shadow-lg">
                            <span className="flex items-center justify-center w-5 h-5 bg-white text-black text-[10px] font-black rounded-full">PT</span>
                            FEZ O L
                            <span className="flex items-center justify-center w-5 h-5 bg-white text-black text-[10px] font-black rounded-full">PT</span>
                          </span>
                        ) : (
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                            isFuturista 
                              ? "bg-destructive/20 text-destructive border border-destructive/30" 
                              : "bg-muted text-muted-foreground"
                          }`}>
                            <Ban className="w-3 h-3" />
                            {ban.reason}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {/* Meta info */}
                  <div className="flex flex-wrap items-center gap-3 lg:gap-4">
                    {ban.category === 'chat' && (
                      <Badge 
                        variant="outline" 
                        className={`px-3 py-1.5 border-orange-500/50 bg-orange-500/10 text-orange-500 ${isCombat ? "font-mono" : ""}`}
                      >
                        <MessageSquareX className="w-3.5 h-3.5 mr-1.5" />
                        Ban de Chat
                      </Badge>
                    )}
                    <div className={`flex items-center gap-2 text-sm text-muted-foreground px-3 py-1.5 rounded-lg bg-muted/30 ${isCombat ? "font-mono" : ""}`}>
                      <Calendar className="w-4 h-4" />
                      <span>{new Date(ban.banned_at).toLocaleDateString("pt-BR")}</span>
                    </div>
                    
                    {ban.is_permanent ? (
                      <Badge 
                        variant="destructive" 
                        className={`px-3 py-1.5 ${isCombat ? "font-mono uppercase" : ""} ${
                          isFuturista ? "animate-pulse" : ""
                        }`}
                      >
                        <Skull className="w-3.5 h-3.5 mr-1.5" />
                        PERMANENTE
                      </Badge>
                    ) : ban.expires_at ? (
                      <Badge 
                        variant="outline" 
                        className={`px-3 py-1.5 ${isCombat ? "font-mono" : ""}`}
                      >
                        <Clock className="w-3.5 h-3.5 mr-1.5" />
                        Até {new Date(ban.expires_at).toLocaleDateString("pt-BR")}
                      </Badge>
                    ) : null}
                    
                    <Badge 
                      variant={getStatusColor(ban.status)} 
                      className={`px-3 py-1.5 ${isCombat ? "font-mono uppercase" : ""}`}
                    >
                      {ban.status === "active" ? "Ativo" :
                       ban.status === "expired" ? "Expirado" : "Apelado"}
                    </Badge>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {!isEsports && <Footer />}

      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default Bans;
