import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Plus,
  Trash2,
  Search,
  Users,
  Trophy,
  UserPlus,
  X,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface PrizeSession {
  id: string;
  title: string;
  description: string | null;
  status: string;
  created_at: string;
  closed_at: string | null;
}

interface Participant {
  id: string;
  nick: string;
  user_id: string | null;
  is_manual: boolean;
  created_at: string;
}

interface NickSuggestion {
  id: string;
  nick: string;
  email: string;
}

const AdminPrizeRoom = () => {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<PrizeSession[]>([]);
  const [selectedSession, setSelectedSession] = useState<PrizeSession | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);

  // New session dialog
  const [showNewSession, setShowNewSession] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");

  // Add participant
  const [nickInput, setNickInput] = useState("");
  const [suggestions, setSuggestions] = useState<NickSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchingNick, setSearchingNick] = useState(false);

  useEffect(() => {
    fetchSessions();
  }, []);

  useEffect(() => {
    if (selectedSession) {
      fetchParticipants(selectedSession.id);
    }
  }, [selectedSession]);

  const fetchSessions = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("prize_room_sessions")
      .select("*")
      .order("created_at", { ascending: false });
    setSessions((data as any[]) || []);
    setLoading(false);
  };

  const fetchParticipants = async (sessionId: string) => {
    const { data } = await supabase
      .from("prize_room_participants")
      .select("*")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true });
    setParticipants((data as any[]) || []);
  };

  const createSession = async () => {
    if (!newTitle.trim()) {
      toast({ title: "Informe o título da sala", variant: "destructive" });
      return;
    }
    const { error } = await supabase.from("prize_room_sessions").insert({
      title: newTitle.trim(),
      description: newDescription.trim() || null,
      created_by: user?.id,
    } as any);
    if (error) {
      toast({ title: "Erro ao criar sala", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Sala criada com sucesso!" });
    setShowNewSession(false);
    setNewTitle("");
    setNewDescription("");
    fetchSessions();
  };

  const closeSession = async (session: PrizeSession) => {
    const newStatus = session.status === "open" ? "closed" : "open";
    await supabase
      .from("prize_room_sessions")
      .update({ status: newStatus, closed_at: newStatus === "closed" ? new Date().toISOString() : null } as any)
      .eq("id", session.id);
    toast({ title: newStatus === "closed" ? "Sala fechada" : "Sala reaberta" });
    fetchSessions();
    if (selectedSession?.id === session.id) {
      setSelectedSession({ ...session, status: newStatus });
    }
  };

  const deleteSession = async (id: string) => {
    if (!confirm("Tem certeza? Todos os participantes serão removidos.")) return;
    await supabase.from("prize_room_sessions").delete().eq("id", id);
    toast({ title: "Sala removida" });
    if (selectedSession?.id === id) setSelectedSession(null);
    fetchSessions();
  };

  // Nick search with debounce
  const searchNicks = useCallback(async (query: string) => {
    if (query.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    setSearchingNick(true);
    const { data } = await supabase
      .from("profiles")
      .select("id, nick, email")
      .not("nick", "is", null)
      .ilike("nick", `%${query}%`)
      .limit(10);
    setSuggestions((data as NickSuggestion[]) || []);
    setShowSuggestions(true);
    setSearchingNick(false);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      searchNicks(nickInput);
    }, 300);
    return () => clearTimeout(timer);
  }, [nickInput, searchNicks]);

  const addParticipant = async (nick: string, userId: string | null, isManual: boolean) => {
    if (!selectedSession || !nick.trim()) return;

    // Check duplicate
    if (participants.some((p) => p.nick.toLowerCase() === nick.toLowerCase())) {
      toast({ title: "Já cadastrado", description: `${nick} já está na sala`, variant: "destructive" });
      return;
    }

    const { error } = await supabase.from("prize_room_participants").insert({
      session_id: selectedSession.id,
      nick: nick.trim(),
      user_id: userId,
      is_manual: isManual,
      added_by: user?.id,
    } as any);

    if (error) {
      if (error.code === "23505") {
        toast({ title: "Nick já cadastrado nesta sala", variant: "destructive" });
      } else {
        toast({ title: "Erro ao adicionar", description: error.message, variant: "destructive" });
      }
      return;
    }

    toast({ title: `${nick} adicionado!` });
    setNickInput("");
    setSuggestions([]);
    setShowSuggestions(false);
    fetchParticipants(selectedSession.id);
  };

  const removeParticipant = async (id: string, nick: string) => {
    if (!confirm(`Remover ${nick}?`)) return;
    await supabase.from("prize_room_participants").delete().eq("id", id);
    toast({ title: `${nick} removido` });
    if (selectedSession) fetchParticipants(selectedSession.id);
  };

  // Session list view
  if (!selectedSession) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-semibold">Salas Premiadas</h2>
          </div>
          <Button onClick={() => setShowNewSession(true)} className="gap-2">
            <Plus className="w-4 h-4" />
            Nova Sala
          </Button>
        </div>

        {loading ? (
          <p className="text-muted-foreground text-center py-8">Carregando...</p>
        ) : sessions.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              <Trophy className="w-12 h-12 mx-auto mb-4 opacity-30" />
              <p>Nenhuma sala criada ainda</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {sessions.map((session) => (
              <Card
                key={session.id}
                className="cursor-pointer hover:border-primary/50 transition-colors"
                onClick={() => setSelectedSession(session)}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{session.title}</CardTitle>
                    <Badge variant={session.status === "open" ? "default" : "secondary"}>
                      {session.status === "open" ? "Aberta" : "Fechada"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  {session.description && (
                    <p className="text-sm text-muted-foreground mb-2">{session.description}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Criada em {new Date(session.created_at).toLocaleDateString("pt-BR")}
                  </p>
                  <div className="flex gap-2 mt-3" onClick={(e) => e.stopPropagation()}>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => closeSession(session)}
                    >
                      {session.status === "open" ? "Fechar" : "Reabrir"}
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => deleteSession(session.id)}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* New Session Dialog */}
        <Dialog open={showNewSession} onOpenChange={setShowNewSession}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nova Sala Premiada</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Título *</Label>
                <Input
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ex: Sala Premiada #1"
                />
              </div>
              <div>
                <Label>Descrição</Label>
                <Input
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Opcional"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowNewSession(false)}>
                Cancelar
              </Button>
              <Button onClick={createSession}>Criar Sala</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // Session detail view with participants
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => setSelectedSession(null)}>
            ← Voltar
          </Button>
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-2">
              {selectedSession.title}
              <Badge variant={selectedSession.status === "open" ? "default" : "secondary"}>
                {selectedSession.status === "open" ? "Aberta" : "Fechada"}
              </Badge>
            </h2>
            {selectedSession.description && (
              <p className="text-sm text-muted-foreground">{selectedSession.description}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">{participants.length} participantes</span>
        </div>
      </div>

      <Separator />

      {/* Add participant section */}
      {selectedSession.status === "open" && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <UserPlus className="w-4 h-4" />
              Adicionar Participante
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    value={nickInput}
                    onChange={(e) => setNickInput(e.target.value)}
                    placeholder="Buscar nick do jogador..."
                    className="pl-9"
                    onFocus={() => nickInput.length >= 2 && setShowSuggestions(true)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && nickInput.trim()) {
                        addParticipant(nickInput.trim(), null, true);
                      }
                    }}
                  />

                  {/* Suggestions dropdown */}
                  {showSuggestions && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-popover border border-border rounded-md shadow-lg z-50 max-h-60 overflow-y-auto">
                      {searchingNick ? (
                        <div className="p-3 text-sm text-muted-foreground text-center">
                          Buscando...
                        </div>
                      ) : suggestions.length > 0 ? (
                        <>
                          {suggestions.map((s) => (
                            <button
                              key={s.id}
                              className="w-full flex items-center justify-between px-3 py-2 hover:bg-accent text-sm text-left transition-colors"
                              onClick={() => {
                                addParticipant(s.nick, s.id, false);
                              }}
                            >
                              <div className="flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-green-500" />
                                <span className="font-medium">{s.nick}</span>
                              </div>
                              <span className="text-xs text-muted-foreground">{s.email}</span>
                            </button>
                          ))}
                          <Separator />
                          <button
                            className="w-full flex items-center gap-2 px-3 py-2 hover:bg-accent text-sm text-left transition-colors text-muted-foreground"
                            onClick={() => {
                              addParticipant(nickInput.trim(), null, true);
                            }}
                          >
                            <AlertCircle className="w-4 h-4 text-yellow-500" />
                            Adicionar "{nickInput}" manualmente
                          </button>
                        </>
                      ) : (
                        <button
                          className="w-full flex items-center gap-2 px-3 py-2 hover:bg-accent text-sm text-left transition-colors"
                          onClick={() => {
                            addParticipant(nickInput.trim(), null, true);
                          }}
                        >
                          <AlertCircle className="w-4 h-4 text-yellow-500" />
                          Nenhum nick encontrado. Adicionar "{nickInput}" manualmente
                        </button>
                      )}
                      <button
                        className="w-full text-center py-1 text-xs text-muted-foreground hover:bg-accent"
                        onClick={() => setShowSuggestions(false)}
                      >
                        Fechar
                      </button>
                    </div>
                  )}
                </div>
                <Button
                  onClick={() => nickInput.trim() && addParticipant(nickInput.trim(), null, true)}
                  disabled={!nickInput.trim()}
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Digite o nick para buscar usuários cadastrados ou adicione manualmente
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Participants list */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Participantes ({participants.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {participants.length === 0 ? (
            <p className="text-center text-muted-foreground py-6">Nenhum participante cadastrado</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Nick</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Adicionado em</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {participants.map((p, i) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{i + 1}</TableCell>
                    <TableCell className="font-medium">{p.nick}</TableCell>
                    <TableCell>
                      <Badge variant={p.is_manual ? "outline" : "default"} className="text-xs">
                        {p.is_manual ? "Manual" : "Cadastrado"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {new Date(p.created_at).toLocaleString("pt-BR")}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => removeParticipant(p.id, p.nick)}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminPrizeRoom;
