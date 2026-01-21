import { useState, useEffect } from "react";
import { Trophy, Users, Crown, Shield, Crosshair, Target, Flame } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useTheme } from "@/contexts/ThemeContext";

interface Clan {
  id: string;
  position: number;
  name: string;
  tag: string | null;
  leader: string;
  members: number;
  wins: number;
  score: number;
}

const ClanRankingSection = () => {
  const [clans, setClans] = useState<Clan[]>([]);
  const [loading, setLoading] = useState(true);
  const { theme } = useTheme();
  const isCombat = theme === "combat";

  useEffect(() => {
    const fetchClans = async () => {
      const { data, error } = await supabase
        .from("clans")
        .select("*")
        .order("position", { ascending: true })
        .limit(10);

      if (!error && data) {
        setClans(data);
      }
      setLoading(false);
    };

    fetchClans();

    const channel = supabase
      .channel("clans-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "clans" },
        () => {
          fetchClans();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const getMedalColor = (position: number) => {
    switch (position) {
      case 1: return "text-yellow-400";
      case 2: return "text-gray-300";
      case 3: return "text-amber-600";
      default: return "text-muted-foreground";
    }
  };

  const getMedalBg = (position: number) => {
    switch (position) {
      case 1: return "bg-yellow-500/20 border-yellow-500/50";
      case 2: return "bg-gray-400/20 border-gray-400/50";
      case 3: return "bg-amber-600/20 border-amber-600/50";
      default: return "bg-primary/10 border-primary/30";
    }
  };

  if (loading) {
    return (
      <section id="clans" className="py-16 bg-background">
        <div className="container mx-auto px-4 text-center">
          <div className="animate-pulse text-muted-foreground">Carregando ranking...</div>
        </div>
      </section>
    );
  }

  if (clans.length === 0) {
    return null;
  }

  return (
    <section id="clans" className={`py-16 relative overflow-hidden ${isCombat ? "" : "bg-background"}`}>
      {/* Combat theme background */}
      {isCombat && (
        <>
          <div className="absolute inset-0 warzone-gradient" />
          <div className="absolute inset-0 tactical-grid-enhanced opacity-30" />
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
          {/* Decorative corners */}
          <div className="absolute top-8 left-8 w-20 h-20 border-t-2 border-l-2 border-primary/20" />
          <div className="absolute top-8 right-8 w-20 h-20 border-t-2 border-r-2 border-primary/20" />
        </>
      )}

      {/* Background effects for non-combat */}
      {!isCombat && (
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-primary rounded-full blur-3xl" />
        </div>
      )}

      <div className="container mx-auto px-4 relative z-10">
        {/* Section Header */}
        <div className="text-center mb-12">
          {isCombat ? (
            <div className="inline-flex items-center gap-3 mb-6">
              <div className="h-px w-12 bg-gradient-to-r from-transparent to-primary" />
              <div className="combat-badge">
                <Flame className="w-3 h-3 inline mr-2" />
                RANKING DE ELITE
              </div>
              <div className="h-px w-12 bg-gradient-to-l from-transparent to-primary" />
            </div>
          ) : null}

          <div className="flex items-center justify-center gap-3 mb-4">
            {isCombat ? (
              <h2 className="text-3xl md:text-4xl font-mono font-bold tracking-wider">
                <span className="combat-header">
                  <Crosshair className="w-8 h-8 text-primary" />
                  <span className="text-primary cyber-glow">RANKING GLOBAL</span>
                  <Crosshair className="w-8 h-8 text-primary" />
                </span>
              </h2>
            ) : (
              <>
                <Trophy className="w-8 h-8 text-primary" />
                <h2 className="text-3xl md:text-4xl font-black text-white tracking-tight">
                  RANKING <span className="text-primary">GLOBAL</span>
                </h2>
              </>
            )}
          </div>
          <p className={`max-w-2xl mx-auto ${isCombat ? "font-mono text-muted-foreground" : "text-muted-foreground"}`}>
            {isCombat 
              ? "> Os 10 melhores esquadrões do Warface Oberon. Batalhe e conquiste sua posição!"
              : "Os 10 melhores clãs do Warface Oberon. Batalhe, vença e conquiste sua posição!"}
          </p>
        </div>

        {/* Ranking Table */}
        <div className="max-w-4xl mx-auto">
          <div className={`overflow-hidden ${
            isCombat 
              ? "tactical-card military-corner-cut glow-border-animated"
              : "bg-card/50 backdrop-blur-sm rounded-lg border border-border/50"
          }`}>
            {/* Combat theme top accent */}
            {isCombat && (
              <div className="h-1 bg-gradient-to-r from-transparent via-primary to-transparent" />
            )}
            
            <Table>
              <TableHeader>
                <TableRow className={`hover:bg-transparent ${
                  isCombat 
                    ? "bg-primary/10 border-primary/30"
                    : "bg-muted/50 border-border/50"
                }`}>
                  <TableHead className={`w-24 text-center font-bold ${isCombat ? "font-mono text-primary" : "text-foreground"}`}>
                    {isCombat ? "POS" : "Posição"}
                  </TableHead>
                  <TableHead className={`min-w-[180px] font-bold ${isCombat ? "font-mono text-primary" : "text-foreground"}`}>
                    {isCombat ? "ESQUADRÃO" : "Clã"}
                  </TableHead>
                  <TableHead className={`min-w-[140px] font-bold ${isCombat ? "font-mono text-primary" : "text-foreground"}`}>
                    {isCombat ? "COMANDANTE" : "Líder"}
                  </TableHead>
                  <TableHead className={`w-28 text-center font-bold ${isCombat ? "font-mono text-primary" : "text-foreground"}`}>
                    {isCombat ? "PTS" : "Pontos"}
                  </TableHead>
                  <TableHead className={`w-28 text-center font-bold ${isCombat ? "font-mono text-primary" : "text-foreground"}`}>
                    {isCombat ? "EFETIVO" : "Membros"}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clans.map((clan, index) => (
                  <TableRow 
                    key={clan.id} 
                    className={`transition-all duration-300 ${
                      isCombat 
                        ? "hover:bg-primary/10 border-primary/20 tactical-list-item"
                        : "hover:bg-muted/30 border-border/30"
                    }`}
                    style={isCombat ? { animationDelay: `${index * 0.05}s` } : undefined}
                  >
                    <TableCell className="text-center">
                      <div className={`flex items-center justify-center gap-1 font-bold ${
                        isCombat ? "font-mono" : ""
                      } ${getMedalColor(clan.position)}`}>
                        {clan.position <= 3 ? (
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center border ${getMedalBg(clan.position)}`}>
                            <Trophy className={`w-4 h-4 ${getMedalColor(clan.position)}`} />
                          </div>
                        ) : (
                          <span className={`text-lg ${isCombat ? "text-primary/70" : ""}`}>
                            {isCombat ? `#${clan.position}` : `${clan.position}º`}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {!isCombat && <Shield className="w-5 h-5 text-primary flex-shrink-0 hidden sm:block" />}
                        {isCombat && <Target className="w-4 h-4 text-primary/70 flex-shrink-0" />}
                        <div className="flex items-center gap-2">
                          {clan.tag && (
                            <span className={`font-bold px-2 py-0.5 rounded text-sm ${
                              isCombat 
                                ? "bg-primary/20 text-primary border border-primary/30 font-mono"
                                : "text-primary bg-primary/10"
                            }`}>
                              {clan.tag}
                            </span>
                          )}
                          <span className={`font-semibold ${isCombat ? "font-mono text-foreground/90" : "text-foreground"}`}>
                            {clan.name}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Crown className={`w-4 h-4 flex-shrink-0 ${isCombat ? "text-primary/70" : "text-yellow-500"}`} />
                        <span className={`truncate ${isCombat ? "font-mono text-foreground/70" : "text-muted-foreground"}`}>
                          {clan.leader}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <span className={`font-bold ${
                        isCombat 
                          ? "font-mono text-primary" 
                          : "text-primary"
                      }`} style={isCombat ? { textShadow: "0 0 10px hsl(var(--primary) / 0.5)" } : undefined}>
                        {clan.score.toLocaleString()}
                      </span>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Users className={`w-4 h-4 hidden sm:block ${isCombat ? "text-primary/50" : "text-muted-foreground"}`} />
                        <span className={isCombat ? "font-mono text-foreground/70" : "text-muted-foreground"}>
                          {clan.members}
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="text-center mt-10">
          <p className={`text-sm ${isCombat ? "font-mono text-primary/70" : "text-muted-foreground"}`}>
            {isCombat 
              ? "> Forme seu esquadrão e dispute o topo do ranking!"
              : "Crie seu clã e dispute o topo do ranking!"}
          </p>
        </div>
      </div>
    </section>
  );
};

export default ClanRankingSection;