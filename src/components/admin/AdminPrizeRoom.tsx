import { useState, useEffect, useCallback, useRef } from "react";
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
  DialogDescription,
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
  Dices,
  Crown,
  RotateCcw,
  History,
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

interface DrawWinner {
  nick: string;
  drawnAt: string;
  round: number;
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

  // Draw system
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawHighlight, setDrawHighlight] = useState<string | null>(null);
  const [winner, setWinner] = useState<string | null>(null);
  const [showWinnerDialog, setShowWinnerDialog] = useState(false);
  const [drawHistory, setDrawHistory] = useState<DrawWinner[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [excludeWinners, setExcludeWinners] = useState(true);
  const drawIntervalRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetchSessions();
  }, []);

  useEffect(() => {
    if (selectedSession) {
      fetchParticipants(selectedSession.id);
      // Load draw history from localStorage
      const saved = localStorage.getItem(`prize_draw_history:${selectedSession.id}`);
      if (saved) setDrawHistory(JSON.parse(saved));
      else setDrawHistory([]);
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

  // ============ DRAW SYSTEM ============
  const getEligibleParticipants = () => {
    if (!excludeWinners) return participants;
    const winnerNicks = new Set(drawHistory.map((w) => w.nick.toLowerCase()));
    return participants.filter((p) => !winnerNicks.has(p.nick.toLowerCase()));
  };

  const startDraw = () => {
    const eligible = getEligibleParticipants();
    if (eligible.length < 2) {
      toast({ title: "Mínimo 2 participantes elegíveis para sortear", variant: "destructive" });
      return;
    }

    setIsDrawing(true);
    setWinner(null);
    setShowWinnerDialog(false);

    // Animated highlight cycling through names
    let count = 0;
    const totalCycles = 20 + Math.floor(Math.random() * 15); // 20-35 cycles
    let delay = 50;

    const cycle = () => {
      const randomIdx = Math.floor(Math.random() * eligible.length);
      setDrawHighlight(eligible[randomIdx].id);

      count++;
      if (count >= totalCycles) {
        // Final winner
        const winnerIdx = Math.floor(Math.random() * eligible.length);
        const selectedWinner = eligible[winnerIdx];
        setDrawHighlight(selectedWinner.id);
        setWinner(selectedWinner.nick);
        setIsDrawing(false);

        // Save to history
        const newEntry: DrawWinner = {
          nick: selectedWinner.nick,
          drawnAt: new Date().toISOString(),
          round: drawHistory.length + 1,
        };
        const newHistory = [...drawHistory, newEntry];
        setDrawHistory(newHistory);
        if (selectedSession) {
          localStorage.setItem(
            `prize_draw_history:${selectedSession.id}`,
            JSON.stringify(newHistory)
          );
        }

        // Show winner dialog after a brief delay
        setTimeout(() => {
          setShowWinnerDialog(true);
        }, 500);
        return;
      }

      // Increase delay progressively to create a slowing effect
      delay = count > totalCycles * 0.7 ? delay + 30 : delay + 5;
      drawIntervalRef.current = setTimeout(cycle, delay);
    };

    drawIntervalRef.current = setTimeout(cycle, delay);
  };

  const resetDrawHistory = () => {
    if (!confirm("Limpar todo o histórico de sorteios desta sala?")) return;
    setDrawHistory([]);
    setWinner(null);
    setDrawHighlight(null);
    if (selectedSession) {
      localStorage.removeItem(`prize_draw_history:${selectedSession.id}`);
    }
    toast({ title: "Histórico limpo" });
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (drawIntervalRef.current) clearTimeout(drawIntervalRef.current);
    };
  }, []);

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

  const eligible = getEligibleParticipants();

  // Session detail view with participants and draw
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => { setSelectedSession(null); setWinner(null); setDrawHighlight(null); }}>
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
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-medium">{participants.length} participantes</span>
          </div>
          {drawHistory.length > 0 && (
            <Button variant="outline" size="sm" onClick={() => setShowHistory(true)} className="gap-1">
              <History className="w-4 h-4" />
              Histórico ({drawHistory.length})
            </Button>
          )}
        </div>
      </div>

      <Separator />

      {/* DRAW SECTION */}
      <Card className="border-primary/30 bg-primary/5">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Dices className="w-5 h-5 text-primary" />
            Sortear Participante
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4 flex-wrap">
            <Button
              onClick={startDraw}
              disabled={isDrawing || eligible.length < 2}
              className="gap-2 text-base px-6 py-5"
              size="lg"
            >
              <Dices className={`w-5 h-5 ${isDrawing ? "animate-spin" : ""}`} />
              {isDrawing ? "Sorteando..." : "SORTEAR!"}
            </Button>

            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={excludeWinners}
                onChange={(e) => setExcludeWinners(e.target.checked)}
                className="rounded"
                disabled={isDrawing}
              />
              Excluir ganhadores anteriores
            </label>

            {drawHistory.length > 0 && (
              <Button variant="ghost" size="sm" onClick={resetDrawHistory} className="gap-1 text-muted-foreground">
                <RotateCcw className="w-3 h-3" />
                Limpar histórico
              </Button>
            )}
          </div>

          {eligible.length < 2 && (
            <p className="text-sm text-destructive">
              {participants.length < 2
                ? "Adicione pelo menos 2 participantes para sortear"
                : "Todos os participantes já foram sorteados. Limpe o histórico para sortear novamente."}
            </p>
          )}

          <p className="text-xs text-muted-foreground">
            {eligible.length} participante{eligible.length !== 1 ? "s" : ""} elegível{eligible.length !== 1 ? "eis" : ""}
            {excludeWinners && drawHistory.length > 0 && ` (${drawHistory.length} já sorteado${drawHistory.length !== 1 ? "s" : ""})`}
          </p>
        </CardContent>
      </Card>

      {/* Winners Ranking - always visible */}
      {drawHistory.length > 0 && (
        <Card className="border-primary/30">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Trophy className="w-5 h-5 text-primary" />
                Ranking de Ganhadores
              </CardTitle>
              <Badge variant="outline">{drawHistory.length} sorteado{drawHistory.length !== 1 ? "s" : ""}</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {drawHistory.map((d, i) => {
                const place = i + 1;
                const medalColor = place === 1 ? "text-yellow-500" : place === 2 ? "text-gray-400" : place === 3 ? "text-amber-600" : "text-muted-foreground";
                return (
                  <div
                    key={i}
                    className={`flex items-center justify-between p-3 rounded-lg ${
                      place <= 3 ? "bg-primary/5 border border-primary/20" : "bg-muted/30"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`text-lg font-bold ${medalColor}`}>
                        {place}º
                      </span>
                      <Crown className={`w-4 h-4 ${medalColor}`} />
                      <span className="font-semibold">{d.nick}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {new Date(d.drawnAt).toLocaleTimeString("pt-BR")}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Finalize Session Button */}
      {selectedSession.status === "open" && drawHistory.length > 0 && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="py-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <p className="font-medium">Finalizar Sala Premiada</p>
                <p className="text-sm text-muted-foreground">
                  Encerre a sala após todos os sorteios. Isso não poderá ser desfeito.
                </p>
              </div>
              <Button
                variant="destructive"
                onClick={async () => {
                  if (!confirm(`Finalizar "${selectedSession.title}" com ${drawHistory.length} ganhador(es)?`)) return;
                  await supabase
                    .from("prize_room_sessions")
                    .update({ status: "closed", closed_at: new Date().toISOString() } as any)
                    .eq("id", selectedSession.id);
                  toast({ title: "Sala finalizada!" });
                  setSelectedSession({ ...selectedSession, status: "closed" });
                  fetchSessions();
                }}
                className="gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                Finalizar Sala
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Winner announcement */}
      {winner && !isDrawing && (
        <Card className="border-primary bg-primary/10">
          <CardContent className="py-6 text-center">
            <Crown className="w-10 h-10 text-primary mx-auto mb-2 animate-bounce" />
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Último Ganhador</p>
            <p className="text-2xl font-bold text-primary">{winner}</p>
          </CardContent>
        </Card>
      )}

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
                              onClick={() => addParticipant(s.nick, s.id, false)}
                            >
                              <div className="flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-primary" />
                                <span className="font-medium">{s.nick}</span>
                              </div>
                              <span className="text-xs text-muted-foreground">{s.email}</span>
                            </button>
                          ))}
                          <Separator />
                          <button
                            className="w-full flex items-center gap-2 px-3 py-2 hover:bg-accent text-sm text-left transition-colors text-muted-foreground"
                            onClick={() => addParticipant(nickInput.trim(), null, true)}
                          >
                            <AlertCircle className="w-4 h-4 text-muted-foreground" />
                            Adicionar "{nickInput}" manualmente
                          </button>
                        </>
                      ) : (
                        <button
                          className="w-full flex items-center gap-2 px-3 py-2 hover:bg-accent text-sm text-left transition-colors"
                          onClick={() => addParticipant(nickInput.trim(), null, true)}
                        >
                          <AlertCircle className="w-4 h-4 text-muted-foreground" />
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
                  <TableHead>Status</TableHead>
                  <TableHead>Adicionado em</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {participants.map((p, i) => {
                  const isHighlighted = drawHighlight === p.id;
                  const isWinner = winner === p.nick;
                  const alreadyWon = drawHistory.some((w) => w.nick.toLowerCase() === p.nick.toLowerCase());

                  return (
                    <TableRow
                      key={p.id}
                      className={
                        isHighlighted && isDrawing
                          ? "bg-primary/20 transition-colors duration-75"
                          : isWinner && !isDrawing
                          ? "bg-primary/30 ring-2 ring-primary"
                          : ""
                      }
                    >
                      <TableCell className="font-medium">{i + 1}</TableCell>
                      <TableCell className="font-medium">
                        <span className="flex items-center gap-2">
                          {p.nick}
                          {isWinner && !isDrawing && <Crown className="w-4 h-4 text-primary" />}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant={p.is_manual ? "outline" : "default"} className="text-xs">
                          {p.is_manual ? "Manual" : "Cadastrado"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {alreadyWon ? (
                          <Badge className="text-xs bg-primary/20 text-primary border-primary/30" variant="outline">
                            <Trophy className="w-3 h-3 mr-1" /> Sorteado
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">Elegível</span>
                        )}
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
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Winner Dialog */}
      <Dialog open={showWinnerDialog} onOpenChange={setShowWinnerDialog}>
        <DialogContent className="text-center max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-center">
              <Crown className="w-12 h-12 text-primary mx-auto mb-3 animate-bounce" />
              Ganhador do Sorteio!
            </DialogTitle>
            <DialogDescription className="text-center text-base">
              Rodada #{drawHistory.length}
            </DialogDescription>
          </DialogHeader>
          <div className="py-6">
            <p className="text-3xl font-bold text-primary">{winner}</p>
          </div>
          <DialogFooter className="sm:justify-center">
            <Button onClick={() => setShowWinnerDialog(false)}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Draw History Dialog */}
      <Dialog open={showHistory} onOpenChange={setShowHistory}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <History className="w-5 h-5" />
              Histórico de Sorteios
            </DialogTitle>
          </DialogHeader>
          <div className="max-h-80 overflow-y-auto">
            {drawHistory.length === 0 ? (
              <p className="text-center text-muted-foreground py-6">Nenhum sorteio realizado</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Rodada</TableHead>
                    <TableHead>Ganhador</TableHead>
                    <TableHead>Horário</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {drawHistory.map((d, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">#{d.round}</TableCell>
                      <TableCell className="font-medium flex items-center gap-1">
                        <Trophy className="w-3 h-3 text-primary" />
                        {d.nick}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {new Date(d.drawnAt).toLocaleTimeString("pt-BR")}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
          <DialogFooter>
            {drawHistory.length > 0 && (
              <Button variant="destructive" size="sm" onClick={() => { resetDrawHistory(); setShowHistory(false); }}>
                Limpar Histórico
              </Button>
            )}
            <Button variant="outline" onClick={() => setShowHistory(false)}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminPrizeRoom;
