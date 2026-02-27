import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Vote, Check, Loader2, Trophy, Clock } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/contexts/LanguageContext";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface VotingSession {
  id: string;
  title: string;
  description: string | null;
  status: string;
  created_at: string;
  closed_at: string | null;
}

interface Weapon {
  id: string;
  name: string;
  image_url: string | null;
  category: string;
  weapon_type: string;
}

interface VoteResult {
  weapon_id: string;
  weapon_name: string;
  weapon_image: string | null;
  vote_count: number;
  category: string;
}

// Categorias permitidas para votação (1 voto por categoria)
const VOTING_CATEGORIES = [
  { id: "Médico", label: "Médico", icon: "🏥" },
  { id: "Fuzileiro", label: "Fuzileiro", icon: "🎖️" },
  { id: "Engenheiro", label: "Engenheiro", icon: "🔧" },
  { id: "Sniper", label: "Sniper", icon: "🎯" },
  { id: "Pistola", label: "Pistola", icon: "🔫" },
  { id: "Faca", label: "Faca", icon: "🗡️" },
];

const WeaponVotingSection = () => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [sessions, setSessions] = useState<VotingSession[]>([]);
  const [weapons, setWeapons] = useState<Weapon[]>([]);
  // Map of category -> weapon_id that user voted for
  const [userVotes, setUserVotes] = useState<Map<string, string>>(new Map());
  const [loading, setLoading] = useState(true);
  const [votingWeaponId, setVotingWeaponId] = useState<string | null>(null);
  const [activeSession, setActiveSession] = useState<VotingSession | null>(null);
  const [closedSessions, setClosedSessions] = useState<VotingSession[]>([]);
  const [showResults, setShowResults] = useState<string | null>(null);
  const [results, setResults] = useState<VoteResult[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] = useState(VOTING_CATEGORIES[0].id);

  useEffect(() => {
    fetchData();
  }, [user]);

  const fetchData = async () => {
    try {
      // Fetch sessions
      const { data: sessionsData, error: sessionsError } = await supabase
        .from("weapon_votes_sessions")
        .select("*")
        .order("created_at", { ascending: false });

      if (sessionsError) throw sessionsError;

      const openSession = sessionsData?.find(s => s.status === "open") || null;
      const closed = sessionsData?.filter(s => s.status === "closed") || [];
      
      setSessions(sessionsData || []);
      setActiveSession(openSession);
      setClosedSessions(closed);

      // Fetch weapons
      const { data: weaponsData, error: weaponsError } = await supabase
        .from("weapons")
        .select("id, name, image_url, category, weapon_type")
        .eq("is_active", true)
        .order("name");

      if (weaponsError) throw weaponsError;
      setWeapons(weaponsData || []);

      // Fetch user votes if logged in and session exists
      if (user && openSession) {
        const { data: votesData, error: votesError } = await supabase
          .from("weapon_votes")
          .select("weapon_id")
          .eq("session_id", openSession.id)
          .eq("user_id", user.id);

        if (votesError) throw votesError;
        
        // Build map of category -> weapon_id
        const voteMap = new Map<string, string>();
        votesData?.forEach(vote => {
          const weapon = weaponsData?.find(w => w.id === vote.weapon_id);
          if (weapon) {
            voteMap.set(weapon.category, vote.weapon_id);
          }
        });
        setUserVotes(voteMap);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (weapon: Weapon) => {
    if (!user) {
      toast.error(t("voting.login_error"));
      return;
    }

    if (!activeSession) {
      toast.error(t("voting.no_active"));
      return;
    }

    setVotingWeaponId(weapon.id);

    try {
      const currentVoteForCategory = userVotes.get(weapon.category);
      
      if (currentVoteForCategory === weapon.id) {
        // Remove vote if clicking on same weapon
        const { error } = await supabase
          .from("weapon_votes")
          .delete()
          .eq("session_id", activeSession.id)
          .eq("weapon_id", weapon.id)
          .eq("user_id", user.id);

        if (error) throw error;

        setUserVotes(prev => {
          const newMap = new Map(prev);
          newMap.delete(weapon.category);
          return newMap;
        });
        toast.success(t("voting.vote_removed"));
      } else {
        // If already voted for another weapon in this category, remove that vote first
        if (currentVoteForCategory) {
          const { error: deleteError } = await supabase
            .from("weapon_votes")
            .delete()
            .eq("session_id", activeSession.id)
            .eq("weapon_id", currentVoteForCategory)
            .eq("user_id", user.id);

          if (deleteError) throw deleteError;
        }

        // Add new vote
        const { error } = await supabase
          .from("weapon_votes")
          .insert({
            session_id: activeSession.id,
            weapon_id: weapon.id,
            user_id: user.id,
          });

        if (error) throw error;

        setUserVotes(prev => {
          const newMap = new Map(prev);
          newMap.set(weapon.category, weapon.id);
          return newMap;
        });
        toast.success(`${weapon.category} ${t("voting.vote_registered")}`);
      }
    } catch (error) {
      console.error("Error voting:", error);
      toast.error(t("voting.vote_error"));
    } finally {
      setVotingWeaponId(null);
    }
  };

  const handleViewResults = async (session: VotingSession) => {
    if (showResults === session.id) {
      setShowResults(null);
      return;
    }

    try {
      const { data: votes, error } = await supabase
        .from("weapon_votes")
        .select(`
          weapon_id,
          weapons (
            name,
            image_url,
            category
          )
        `)
        .eq("session_id", session.id);

      if (error) throw error;

      const voteMap = new Map<string, VoteResult>();
      
      votes?.forEach((vote: any) => {
        const weaponId = vote.weapon_id;
        if (voteMap.has(weaponId)) {
          voteMap.get(weaponId)!.vote_count++;
        } else {
          voteMap.set(weaponId, {
            weapon_id: weaponId,
            weapon_name: vote.weapons?.name || "Arma desconhecida",
            weapon_image: vote.weapons?.image_url,
            vote_count: 1,
            category: vote.weapons?.category || "Outros",
          });
        }
      });

      const sortedResults = Array.from(voteMap.values()).sort(
        (a, b) => b.vote_count - a.vote_count
      );

      setResults(sortedResults);
      setShowResults(session.id);
    } catch (error) {
      console.error("Error fetching results:", error);
      toast.error(t("voting.results_error"));
    }
  };

  const getWeaponsByCategory = (category: string) => {
    return weapons
      .filter(w => w.category === category)
      .filter(w => w.name.toLowerCase().includes(searchTerm.toLowerCase()));
  };

  const getVotedCount = () => {
    return userVotes.size;
  };

  if (loading) {
    return null;
  }

  // Don't render if no sessions exist
  if (sessions.length === 0) {
    return null;
  }

  return (
    <section className="py-16 bg-gradient-to-b from-background to-muted/20">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold mb-4 flex items-center justify-center gap-3">
            <Vote className="w-8 h-8 text-primary" />
            {t("voting.title")}
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            {t("voting.desc")}
          </p>
        </div>

        {/* Active Voting Session */}
        {activeSession && (
          <div className="mb-8">
            <Card className="border-primary/50 bg-gradient-to-br from-primary/5 to-transparent">
              <CardContent className="p-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                  <div>
                    <h3 className="text-xl font-semibold flex items-center gap-2">
                      {activeSession.title}
                      <Badge className="bg-green-500">{t("voting.open")}</Badge>
                    </h3>
                    {activeSession.description && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {activeSession.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-sm">
                      {t("voting.votes")}: <span className="font-bold text-primary">{getVotedCount()}/{VOTING_CATEGORIES.length}</span>
                    </div>
                  </div>
                </div>

                {/* Category votes summary */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 mb-6">
                  {VOTING_CATEGORIES.map(cat => {
                    const votedWeaponId = userVotes.get(cat.id);
                    const votedWeapon = weapons.find(w => w.id === votedWeaponId);
                    
                    return (
                      <div
                        key={cat.id}
                        className={`p-2 rounded-lg text-center text-sm ${
                          votedWeaponId ? "bg-primary/20 border border-primary" : "bg-muted/50"
                        }`}
                      >
                        <span className="text-lg">{cat.icon}</span>
                        <p className="font-medium">{t(`cat.${cat.id}`) || cat.label}</p>
                        {votedWeapon ? (
                          <p className="text-xs text-primary truncate">{votedWeapon.name}</p>
                        ) : (
                          <p className="text-xs text-muted-foreground">{t("voting.not_voted")}</p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Search */}
                <div className="mb-4">
                  <Input
                    placeholder={t("voting.search")}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="max-w-sm"
                  />
                </div>

                {/* Tabs by category */}
                <Tabs value={activeCategory} onValueChange={setActiveCategory}>
                  <TabsList className="flex flex-wrap h-auto gap-1 mb-4">
                    {VOTING_CATEGORIES.map(cat => {
                      const hasVote = userVotes.has(cat.id);
                      return (
                        <TabsTrigger
                          key={cat.id}
                          value={cat.id}
                          className={`gap-1 ${hasVote ? "data-[state=active]:bg-primary" : ""}`}
                        >
                          <span>{cat.icon}</span>
                          <span className="hidden sm:inline">{cat.label}</span>
                          {hasVote && <Check className="w-3 h-3" />}
                        </TabsTrigger>
                      );
                    })}
                  </TabsList>

                  {VOTING_CATEGORIES.map(cat => {
                    const categoryWeapons = getWeaponsByCategory(cat.id);
                    const votedWeaponId = userVotes.get(cat.id);

                    return (
                      <TabsContent key={cat.id} value={cat.id}>
                        <ScrollArea className="h-[400px]">
                          {categoryWeapons.length === 0 ? (
                            <p className="text-center text-muted-foreground py-8">
                              {t("voting.no_weapons")}
                            </p>
                          ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                              {categoryWeapons.map((weapon) => {
                                const isVoted = votedWeaponId === weapon.id;
                                const isVoting = votingWeaponId === weapon.id;

                                return (
                                  <Card
                                    key={weapon.id}
                                    className={`relative cursor-pointer transition-all hover:scale-105 ${
                                      isVoted ? "ring-2 ring-primary bg-primary/10" : ""
                                    }`}
                                    onClick={() => handleVote(weapon)}
                                  >
                                    <CardContent className="p-3">
                                      <div className="aspect-video relative mb-2 bg-muted rounded overflow-hidden">
                                        {weapon.image_url ? (
                                          <img
                                            src={weapon.image_url}
                                            alt={weapon.name}
                                            className="w-full h-full object-contain"
                                          />
                                        ) : (
                                          <div className="w-full h-full flex items-center justify-center">
                                            <Vote className="w-8 h-8 text-muted-foreground" />
                                          </div>
                                        )}
                                        {isVoted && (
                                          <div className="absolute top-1 right-1 bg-primary text-primary-foreground rounded-full p-1">
                                            <Check className="w-3 h-3" />
                                          </div>
                                        )}
                                        {isVoting && (
                                          <div className="absolute inset-0 bg-background/50 flex items-center justify-center">
                                            <Loader2 className="w-6 h-6 animate-spin" />
                                          </div>
                                        )}
                                      </div>
                                      <p className="text-xs font-medium text-center line-clamp-2">
                                        {weapon.name}
                                      </p>
                                    </CardContent>
                                  </Card>
                                );
                              })}
                            </div>
                          )}
                        </ScrollArea>
                      </TabsContent>
                    );
                  })}
                </Tabs>

                {!user && (
                  <p className="text-center text-sm text-muted-foreground mt-4">
                    {t("voting.login_required")}
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Closed Sessions with Results */}
        {closedSessions.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-xl font-semibold flex items-center gap-2">
              <Clock className="w-5 h-5" />
              {t("voting.closed_sessions")}
            </h3>
            {closedSessions.map((session) => (
              <Card key={session.id}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium">{session.title}</h4>
                      <p className="text-sm text-muted-foreground">
                        {t("voting.closed_at")} {session.closed_at ? new Date(session.closed_at).toLocaleDateString("pt-BR") : "-"}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleViewResults(session)}
                      className="gap-1"
                    >
                      <Trophy className="w-4 h-4" />
                      {showResults === session.id ? t("voting.hide") : t("voting.see_result")}
                    </Button>
                  </div>

                  {showResults === session.id && results.length > 0 && (
                    <div className="mt-4">
                      {/* Group results by category */}
                      {VOTING_CATEGORIES.map(cat => {
                        const categoryResults = results
                          .filter(r => r.category === cat.id)
                          .slice(0, 3);

                        if (categoryResults.length === 0) return null;

                        return (
                          <div key={cat.id} className="mb-4">
                            <h5 className="font-medium text-sm mb-2 flex items-center gap-1">
                              <span>{cat.icon}</span> {t(`cat.${cat.id}`) || cat.label}
                            </h5>
                            <div className="space-y-1">
                              {categoryResults.map((result, index) => (
                                <div
                                  key={result.weapon_id}
                                  className="flex items-center gap-3 p-2 rounded bg-muted/50"
                                >
                                  <span className="w-6 text-center font-bold">
                                    {index === 0 ? "🥇" : index === 1 ? "🥈" : "🥉"}
                                  </span>
                                  {result.weapon_image && (
                                    <img
                                      src={result.weapon_image}
                                      alt={result.weapon_name}
                                      className="w-10 h-6 object-contain bg-background rounded"
                                    />
                                  )}
                                  <span className="flex-1 text-sm font-medium">{result.weapon_name}</span>
                                  <Badge variant="secondary" className="text-xs">{result.vote_count}</Badge>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default WeaponVotingSection;
