import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Vote, Eye, StopCircle, Trash2, Trophy, Users } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface VotingSession {
  id: string;
  title: string;
  description: string | null;
  status: string;
  created_at: string;
  closed_at: string | null;
}

interface VoteResult {
  weapon_id: string;
  weapon_name: string;
  weapon_image: string | null;
  vote_count: number;
}

const AdminWeaponVoting = () => {
  const [sessions, setSessions] = useState<VotingSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [resultsDialogOpen, setResultsDialogOpen] = useState(false);
  const [selectedSession, setSelectedSession] = useState<VotingSession | null>(null);
  const [results, setResults] = useState<VoteResult[]>([]);
  const [totalVoters, setTotalVoters] = useState(0);
  const [newSession, setNewSession] = useState({
    title: "",
    description: "",
  });

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    try {
      const { data, error } = await supabase
        .from("weapon_votes_sessions")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setSessions(data || []);
    } catch (error) {
      console.error("Error fetching sessions:", error);
      toast.error("Erro ao carregar sessões de votação");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSession = async () => {
    if (!newSession.title.trim()) {
      toast.error("Título é obrigatório");
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from("weapon_votes_sessions")
        .insert({
          title: newSession.title,
          description: newSession.description || null,
          created_by: user?.id,
        });

      if (error) throw error;

      toast.success("Votação criada com sucesso!");
      setNewSession({ title: "", description: "" });
      setCreateDialogOpen(false);
      fetchSessions();
    } catch (error) {
      console.error("Error creating session:", error);
      toast.error("Erro ao criar votação");
    }
  };

  const handleCloseSession = async (sessionId: string) => {
    try {
      const { error } = await supabase
        .from("weapon_votes_sessions")
        .update({ 
          status: "closed",
          closed_at: new Date().toISOString(),
        })
        .eq("id", sessionId);

      if (error) throw error;

      toast.success("Votação encerrada!");
      fetchSessions();
    } catch (error) {
      console.error("Error closing session:", error);
      toast.error("Erro ao encerrar votação");
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    try {
      const { error } = await supabase
        .from("weapon_votes_sessions")
        .delete()
        .eq("id", sessionId);

      if (error) throw error;

      toast.success("Votação excluída!");
      fetchSessions();
    } catch (error) {
      console.error("Error deleting session:", error);
      toast.error("Erro ao excluir votação");
    }
  };

  const handleViewResults = async (session: VotingSession) => {
    setSelectedSession(session);
    
    try {
      // Fetch votes with weapon info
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

      // Count votes per weapon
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

      // Sort by vote count
      const sortedResults = Array.from(voteMap.values()).sort(
        (a, b) => b.vote_count - a.vote_count
      );

      setResults(sortedResults);

      // Count unique voters
      const { data: uniqueVoters } = await supabase
        .from("weapon_votes")
        .select("user_id")
        .eq("session_id", session.id);

      const uniqueUserIds = new Set(uniqueVoters?.map(v => v.user_id));
      setTotalVoters(uniqueUserIds.size);

      setResultsDialogOpen(true);
    } catch (error) {
      console.error("Error fetching results:", error);
      toast.error("Erro ao carregar resultados");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-semibold">Votação de Armas</h2>
          <p className="text-sm text-muted-foreground">
            Crie votações para os usuários escolherem novas armas
          </p>
        </div>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              Nova Votação
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Criar Nova Votação</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Título</label>
                <Input
                  value={newSession.title}
                  onChange={(e) => setNewSession({ ...newSession, title: e.target.value })}
                  placeholder="Ex: Votação Março 2026"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Descrição (opcional)</label>
                <Textarea
                  value={newSession.description}
                  onChange={(e) => setNewSession({ ...newSession, description: e.target.value })}
                  placeholder="Descreva o objetivo da votação..."
                  rows={3}
                />
              </div>
              <Button onClick={handleCreateSession} className="w-full">
                Criar Votação
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {sessions.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Vote className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Nenhuma votação criada ainda</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {sessions.map((session) => (
            <Card key={session.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2">
                      {session.title}
                      <Badge variant={session.status === "open" ? "default" : "secondary"}>
                        {session.status === "open" ? "Aberta" : "Encerrada"}
                      </Badge>
                    </CardTitle>
                    {session.description && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {session.description}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleViewResults(session)}
                      className="gap-1"
                    >
                      <Eye className="w-4 h-4" />
                      Resultados
                    </Button>
                    {session.status === "open" && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="outline" size="sm" className="gap-1">
                            <StopCircle className="w-4 h-4" />
                            Encerrar
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Encerrar Votação?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Após encerrada, os usuários não poderão mais votar.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleCloseSession(session.id)}>
                              Encerrar
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Excluir Votação?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Esta ação não pode ser desfeita. Todos os votos serão perdidos.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction 
                            onClick={() => handleDeleteSession(session.id)}
                            className="bg-destructive hover:bg-destructive/90"
                          >
                            Excluir
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex gap-4 text-sm text-muted-foreground">
                  <span>Criada em: {new Date(session.created_at).toLocaleDateString("pt-BR")}</span>
                  {session.closed_at && (
                    <span>Encerrada em: {new Date(session.closed_at).toLocaleDateString("pt-BR")}</span>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Results Dialog */}
      <Dialog open={resultsDialogOpen} onOpenChange={setResultsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-yellow-500" />
              Resultados: {selectedSession?.title}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Users className="w-4 h-4" />
              <span>{totalVoters} usuários votaram</span>
            </div>
            
            {results.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                Nenhum voto registrado ainda
              </p>
            ) : (
              <ScrollArea className="h-[400px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">#</TableHead>
                      <TableHead>Arma</TableHead>
                      <TableHead className="text-right">Votos</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {results.map((result, index) => (
                      <TableRow key={result.weapon_id}>
                        <TableCell>
                          {index === 0 ? (
                            <Trophy className="w-5 h-5 text-yellow-500" />
                          ) : index === 1 ? (
                            <Trophy className="w-5 h-5 text-gray-400" />
                          ) : index === 2 ? (
                            <Trophy className="w-5 h-5 text-amber-700" />
                          ) : (
                            <span className="text-muted-foreground">{index + 1}</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            {result.weapon_image ? (
                              <img
                                src={result.weapon_image}
                                alt={result.weapon_name}
                                className="w-12 h-8 object-contain bg-muted rounded"
                              />
                            ) : (
                              <div className="w-12 h-8 bg-muted rounded flex items-center justify-center">
                                <Vote className="w-4 h-4 text-muted-foreground" />
                              </div>
                            )}
                            <span className="font-medium">{result.weapon_name}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          {result.vote_count}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminWeaponVoting;
