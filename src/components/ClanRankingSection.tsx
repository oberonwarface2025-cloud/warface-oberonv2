import { useState, useEffect } from "react";
import { Trophy, Users, Crown, Shield } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface Clan {
  id: string;
  position: number;
  name: string;
  tag: string;
  leader: string;
  members: number;
  wins: number;
  score: number;
}

const ClanRankingSection = () => {
  const [clans, setClans] = useState<Clan[]>([]);
  const [loading, setLoading] = useState(true);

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

  const getRowStyle = (position: number) => {
    switch (position) {
      case 1: return "bg-yellow-500/10 border-yellow-500/30";
      case 2: return "bg-gray-400/10 border-gray-400/30";
      case 3: return "bg-amber-600/10 border-amber-600/30";
      default: return "bg-muted/30 border-border/30";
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
    <section id="clans" className="py-16 bg-background relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-primary rounded-full blur-3xl" />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        {/* Section Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Trophy className="w-8 h-8 text-primary" />
            <h2 className="text-3xl md:text-4xl font-black text-white tracking-tight">
              RANKING <span className="text-primary">GLOBAL</span>
            </h2>
          </div>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Os 10 melhores clãs do Warface Oberon. Batalhe, vença e conquiste sua posição!
          </p>
        </div>

        {/* Ranking Table */}
        <div className="max-w-5xl mx-auto">
          {/* Table Header */}
          <div className="grid grid-cols-12 gap-2 px-4 py-3 text-xs font-bold text-muted-foreground uppercase tracking-wider border-b border-border/50 bg-muted/20 rounded-t-lg">
            <div className="col-span-1 text-center">
              <span className="hidden sm:inline">Placar</span>
              <span className="sm:hidden">#</span>
            </div>
            <div className="col-span-4 sm:col-span-3">Clã</div>
            <div className="col-span-3 sm:col-span-3">
              <Crown className="w-4 h-4 inline-block mr-1" />
              <span className="hidden sm:inline">Líder</span>
            </div>
            <div className="col-span-2 text-center">Pontos</div>
            <div className="col-span-2 sm:col-span-3 text-center">
              <Users className="w-4 h-4 inline-block mr-1" />
              <span className="hidden sm:inline">Membros</span>
            </div>
          </div>

          {/* Clan Rows */}
          <div className="space-y-2 mt-2">
            {clans.map((clan) => (
              <div
                key={clan.id}
                className={`grid grid-cols-12 gap-2 px-4 py-4 rounded-lg border transition-all duration-300 hover:scale-[1.01] ${getRowStyle(clan.position)}`}
              >
                {/* Position - Placar Global */}
                <div className={`col-span-1 text-center font-black text-xl flex items-center justify-center ${getMedalColor(clan.position)}`}>
                  {clan.position <= 3 ? (
                    <div className="relative">
                      <Trophy className={`w-6 h-6 ${getMedalColor(clan.position)}`} />
                      <span className="absolute -bottom-1 -right-1 text-[10px] bg-background rounded-full w-4 h-4 flex items-center justify-center">
                        {clan.position}
                      </span>
                    </div>
                  ) : (
                    <span>{clan.position}º</span>
                  )}
                </div>

                {/* Clan Name & Tag */}
                <div className="col-span-4 sm:col-span-3 flex items-center">
                  <div className="flex items-center gap-2">
                    <Shield className="w-5 h-5 text-primary hidden sm:block" />
                    <div>
                      {clan.tag && <span className="text-primary font-bold">{clan.tag} </span>}
                      <span className="text-white font-semibold text-sm">{clan.name}</span>
                    </div>
                  </div>
                </div>

                {/* Leader */}
                <div className="col-span-3 sm:col-span-3 flex items-center">
                  <div className="flex items-center gap-1">
                    <Crown className="w-4 h-4 text-yellow-500 hidden sm:block" />
                    <span className="text-muted-foreground text-sm truncate">{clan.leader}</span>
                  </div>
                </div>

                {/* Score/Pontos */}
                <div className="col-span-2 text-center flex items-center justify-center">
                  <span className={`font-black text-lg ${clan.position <= 3 ? "text-primary" : "text-white"}`}>
                    {clan.score.toLocaleString()}
                  </span>
                </div>

                {/* Members */}
                <div className="col-span-2 sm:col-span-3 text-center flex items-center justify-center">
                  <div className="flex items-center gap-1">
                    <Users className="w-4 h-4 text-muted-foreground hidden sm:block" />
                    <span className="text-muted-foreground font-medium">{clan.members}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="text-center mt-10">
          <p className="text-sm text-muted-foreground">
            Crie seu clã e dispute o topo do ranking!
          </p>
        </div>
      </div>
    </section>
  );
};

export default ClanRankingSection;
