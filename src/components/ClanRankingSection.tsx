import { useState, useEffect } from "react";
import { Trophy, Users, Crown, Shield } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useLanguage } from "@/contexts/LanguageContext";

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
  const { t } = useLanguage();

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
        () => { fetchClans(); }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const getMedalColor = (position: number) => {
    switch (position) {
      case 1: return "text-yellow-400";
      case 2: return "text-gray-300";
      case 3: return "text-amber-600";
      default: return "text-muted-foreground";
    }
  };

  if (loading) {
    return (
      <section id="clans" className="py-16 bg-background">
        <div className="container mx-auto px-4 text-center">
          <div className="animate-pulse text-muted-foreground">{t("clans.loading")}</div>
        </div>
      </section>
    );
  }

  if (clans.length === 0) return null;

  return (
    <section id="clans" className="py-16 bg-background relative overflow-hidden">
      <div className="absolute inset-0 opacity-5">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-primary rounded-full blur-3xl" />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Trophy className="w-8 h-8 text-primary" />
            <h2 className="text-3xl md:text-4xl font-black text-white tracking-tight">
              {t("clans.title_prefix")}<span className="text-primary">{t("clans.title_suffix")}</span>
            </h2>
          </div>
          <p className="text-muted-foreground max-w-2xl mx-auto">{t("clans.desc")}</p>
        </div>

        <div className="max-w-4xl mx-auto">
          <div className="bg-card/50 backdrop-blur-sm rounded-lg border border-border/50 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50 border-border/50">
                  <TableHead className="w-24 text-center font-bold text-foreground">{t("clans.position")}</TableHead>
                  <TableHead className="min-w-[180px] font-bold text-foreground">{t("clans.clan")}</TableHead>
                  <TableHead className="min-w-[140px] font-bold text-foreground">{t("clans.leader")}</TableHead>
                  <TableHead className="w-28 text-center font-bold text-foreground">{t("clans.points")}</TableHead>
                  <TableHead className="w-28 text-center font-bold text-foreground">{t("clans.members")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clans.map((clan) => (
                  <TableRow key={clan.id} className="hover:bg-muted/30 transition-colors border-border/30">
                    <TableCell className="text-center">
                      <div className={`flex items-center justify-center gap-1 font-bold ${getMedalColor(clan.position)}`}>
                        {clan.position <= 3 ? (
                          <Trophy className={`w-5 h-5 ${getMedalColor(clan.position)}`} />
                        ) : (
                          <span className="text-lg">{clan.position}º</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Shield className="w-5 h-5 text-primary flex-shrink-0 hidden sm:block" />
                        <div className="flex items-center gap-2">
                          {clan.tag && (
                            <span className="text-primary font-bold bg-primary/10 px-2 py-0.5 rounded text-sm">{clan.tag}</span>
                          )}
                          <span className="font-semibold text-foreground">{clan.name}</span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Crown className="w-4 h-4 text-yellow-500 flex-shrink-0" />
                        <span className="text-muted-foreground truncate">{clan.leader}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <span className="font-bold text-primary">{clan.score.toLocaleString()}</span>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Users className="w-4 h-4 text-muted-foreground hidden sm:block" />
                        <span className="text-muted-foreground">{clan.members}</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>

        <div className="text-center mt-10">
          <p className="text-sm text-muted-foreground">{t("clans.cta")}</p>
        </div>
      </div>
    </section>
  );
};

export default ClanRankingSection;
