import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Vote, Check, Loader2, Trophy, Clock, ChevronDown, ChevronUp } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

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
}

const WeaponVotingSection = () => {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<VotingSession[]>([]);
  const [weapons, setWeapons] = useState<Weapon[]>([]);
  const [userVotes, setUserVotes] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [votingWeaponId, setVotingWeaponId] = useState<string | null>(null);
  const [activeSession, setActiveSession] = useState<VotingSession | null>(null);
  const [closedSessions, setClosedSessions] = useState<VotingSession[]>([]);
  const [showResults, setShowResults] = useState<string | null>(null);
  const [results, setResults] = useState<VoteResult[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [categories, setCategories] = useState<string[]>([]);
  const [isGalleryOpen, setIsGalleryOpen] = useState(true);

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

      // Get unique categories
      const uniqueCategories = [...new Set(weaponsData?.map(w => w.category) || [])];
      setCategories(uniqueCategories);

      // Fetch user votes if logged in and session exists
      if (user && openSession) {
        const { data: votesData, error: votesError } = await supabase
          .from("weapon_votes")
          .select("weapon_id")
          .eq("session_id", openSession.id)
          .eq("user_id", user.id);

        if (votesError) throw votesError;
        setUserVotes(new Set(votesData?.map(v => v.weapon_id) || []));
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (weaponId: string) => {
    if (!user) {
      toast.error("Você precisa estar logado para votar");
      return;
    }

    if (!activeSession) {
      toast.error("Nenhuma votação ativa no momento");
      return;
    }

    setVotingWeaponId(weaponId);

    try {
      if (userVotes.has(weaponId)) {
        // Remove vote
        const { error } = await supabase
          .from("weapon_votes")
          .delete()
          .eq("session_id", activeSession.id)
          .eq("weapon_id", weaponId)
          .eq("user_id", user.id);

        if (error) throw error;

        setUserVotes(prev => {
          const newSet = new Set(prev);
          newSet.delete(weaponId);
          return newSet;
        });
        toast.success("Voto removido");
      } else {
        // Add vote
        const { error } = await supabase
          .from("weapon_votes")
          .insert({
            session_id: activeSession.id,
            weapon_id: weaponId,
            user_id: user.id,
          });

        if (error) throw error;

        setUserVotes(prev => new Set([...prev, weaponId]));
        toast.success("Voto registrado!");
      }
    } catch (error) {
      console.error("Error voting:", error);
      toast.error("Erro ao registrar voto");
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
            image_url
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
      toast.error("Erro ao carregar resultados");
    }
  };

  const filteredWeapons = weapons.filter(weapon => {
    const matchesSearch = weapon.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === "all" || weapon.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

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
            Votação de Armas
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Vote nas armas que você quer ver na loja! As mais votadas serão adicionadas ao jogo.
          </p>
        </div>

        {/* Active Voting Session */}
        {activeSession && (
          <div className="mb-8">
            <Card className="border-primary/50 bg-gradient-to-br from-primary/5 to-transparent">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-semibold flex items-center gap-2">
                      {activeSession.title}
                      <Badge className="bg-green-500">Aberta</Badge>
                    </h3>
                    {activeSession.description && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {activeSession.description}
                      </p>
                    )}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Seus votos: <span className="font-bold text-primary">{userVotes.size}</span>
                  </div>
                </div>

                {/* Filters */}
                <div className="flex flex-col sm:flex-row gap-4 mb-4">
                  <Input
                    placeholder="Buscar arma..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="flex-1"
                  />
                  <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                    <SelectTrigger className="w-full sm:w-48">
                      <SelectValue placeholder="Categoria" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas categorias</SelectItem>
                      {categories.map(cat => (
                        <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Collapsible Gallery */}
                <Collapsible open={isGalleryOpen} onOpenChange={setIsGalleryOpen}>
                  <CollapsibleTrigger asChild>
                    <Button variant="ghost" className="w-full mb-4 gap-2">
                      {isGalleryOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      {isGalleryOpen ? "Ocultar Galeria" : "Mostrar Galeria"} ({filteredWeapons.length} armas)
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <ScrollArea className="h-[500px]">
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                        {filteredWeapons.map((weapon) => {
                          const isVoted = userVotes.has(weapon.id);
                          const isVoting = votingWeaponId === weapon.id;

                          return (
                            <Card
                              key={weapon.id}
                              className={`relative cursor-pointer transition-all hover:scale-105 ${
                                isVoted ? "ring-2 ring-primary bg-primary/10" : ""
                              }`}
                              onClick={() => handleVote(weapon.id)}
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
                                <p className="text-xs text-muted-foreground text-center">
                                  {weapon.category}
                                </p>
                              </CardContent>
                            </Card>
                          );
                        })}
                      </div>
                    </ScrollArea>
                  </CollapsibleContent>
                </Collapsible>

                {!user && (
                  <p className="text-center text-sm text-muted-foreground mt-4">
                    Faça login para participar da votação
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
              Votações Encerradas
            </h3>
            {closedSessions.map((session) => (
              <Card key={session.id}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium">{session.title}</h4>
                      <p className="text-sm text-muted-foreground">
                        Encerrada em: {session.closed_at ? new Date(session.closed_at).toLocaleDateString("pt-BR") : "-"}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleViewResults(session)}
                      className="gap-1"
                    >
                      <Trophy className="w-4 h-4" />
                      {showResults === session.id ? "Ocultar" : "Ver Resultado"}
                    </Button>
                  </div>

                  {showResults === session.id && results.length > 0 && (
                    <div className="mt-4 space-y-2">
                      {results.slice(0, 10).map((result, index) => (
                        <div
                          key={result.weapon_id}
                          className="flex items-center gap-3 p-2 rounded bg-muted/50"
                        >
                          <span className="w-6 text-center font-bold">
                            {index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : `${index + 1}º`}
                          </span>
                          {result.weapon_image && (
                            <img
                              src={result.weapon_image}
                              alt={result.weapon_name}
                              className="w-12 h-8 object-contain bg-background rounded"
                            />
                          )}
                          <span className="flex-1 font-medium">{result.weapon_name}</span>
                          <Badge variant="secondary">{result.vote_count} votos</Badge>
                        </div>
                      ))}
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
