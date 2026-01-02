import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Gift, Users, CheckCircle2, Clock, X } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";

interface ActiveRaffle {
  id: string;
  title: string;
  description: string | null;
  scheduled_at: string | null;
}

const RafflePopup = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [activeRaffle, setActiveRaffle] = useState<ActiveRaffle | null>(null);
  const [isParticipating, setIsParticipating] = useState(false);
  const [discordUsername, setDiscordUsername] = useState("");
  const [userProfile, setUserProfile] = useState<{
    nick: string | null;
    discord_username: string | null;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [participantCount, setParticipantCount] = useState(0);

  const checkInFlightRef = useRef(false);
  const TERMS_VERSION = "1.0";

  const isTermsAccepted = async () => {
    if (!user) {
      return localStorage.getItem("terms_accepted_version") === TERMS_VERSION;
    }

    const { data } = await supabase
      .from("profiles")
      .select("terms_version")
      .eq("id", user.id)
      .maybeSingle();

    return data?.terms_version === TERMS_VERSION;
  };

  // Check raffle on mount AND when user logs in (so it appears right after login)
  useEffect(() => {
    const timer = setTimeout(() => {
      checkActiveRaffle();
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (user) {
      const timer = setTimeout(() => {
        checkActiveRaffle();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [user]);

  // When user accepts Terms, re-check and open raffle popup
  useEffect(() => {
    const onTermsAccepted = () => {
      setTimeout(() => {
        checkActiveRaffle();
      }, 50);
    };

    window.addEventListener("termsAccepted", onTermsAccepted);
    return () => window.removeEventListener("termsAccepted", onTermsAccepted);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (user && activeRaffle) {
      fetchUserProfile();
      checkParticipation();
    }
  }, [user, activeRaffle]);

  // Real-time subscription for participant count
  useEffect(() => {
    if (!activeRaffle) return;

    const channel = supabase
      .channel("popup-participants")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "raffle_participants",
          filter: `raffle_id=eq.${activeRaffle.id}`,
        },
        async () => {
          const { count } = await supabase
            .from("raffle_participants")
            .select("*", { count: "exact", head: true })
            .eq("raffle_id", activeRaffle.id);
          setParticipantCount(count || 0);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeRaffle]);

  const getSeenKey = (raffleId: string) =>
    `rafflePopupSeen:${raffleId}:${user?.id ?? "anon"}`;

  const checkActiveRaffle = async () => {
    // Prevent concurrent checks (mount + login effect)
    if (checkInFlightRef.current) return;
    checkInFlightRef.current = true;

    try {
      const { data, error } = await supabase
        .from("raffles")
        .select("id, title, description, scheduled_at")
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      console.log("Raffle popup check:", { data, error });

      if (!data) return;

      // If popup was already shown for THIS raffle + THIS user (persist across reloads)
      if (localStorage.getItem(getSeenKey(data.id))) {
        return;
      }

      // Avoid reopening if we already have it open for the same raffle
      if (isOpen && activeRaffle?.id === data.id) {
        return;
      }

      setActiveRaffle(data);

      // Fetch participant count
      const { count } = await supabase
        .from("raffle_participants")
        .select("*", { count: "exact", head: true })
        .eq("raffle_id", data.id);

      setParticipantCount(count || 0);

      // If terms modal is open, do not open raffle popup yet
      const termsAccepted = await isTermsAccepted();
      if (!termsAccepted) return;

      // Mark as seen BEFORE opening so it won't keep popping up on re-checks
      localStorage.setItem(getSeenKey(data.id), "true");

      // Show popup
      setIsOpen(true);
    } finally {
      checkInFlightRef.current = false;
    }
  };

  const fetchUserProfile = async () => {
    if (!user) return;

    const { data } = await supabase
      .from("profiles")
      .select("nick, discord_username")
      .eq("id", user.id)
      .single();

    if (data) {
      setUserProfile(data);
      if (data.discord_username) {
        setDiscordUsername(data.discord_username);
      }
    }
  };

  const checkParticipation = async () => {
    if (!user || !activeRaffle) return;

    const { data } = await supabase
      .from("raffle_participants")
      .select("id")
      .eq("raffle_id", activeRaffle.id)
      .eq("user_id", user.id)
      .maybeSingle();

    setIsParticipating(!!data);
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  const handleParticipate = async () => {
    if (!user) {
      handleClose();
      navigate("/auth");
      return;
    }

    if (!userProfile?.nick) {
      toast({
        title: "Nick obrigatório",
        description: "Atualize seu perfil com seu nick do jogo",
        variant: "destructive",
      });
      return;
    }

    if (!discordUsername.trim()) {
      toast({
        title: "Discord obrigatório",
        description: "Informe seu nome de usuário do Discord",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);

    try {
      // Update profile with discord username if changed
      if (discordUsername !== userProfile?.discord_username) {
        await supabase
          .from("profiles")
          .update({ discord_username: discordUsername })
          .eq("id", user.id);
      }

      // Add participation
      const { error } = await supabase.from("raffle_participants").insert({
        raffle_id: activeRaffle!.id,
        user_id: user.id,
        discord_username: discordUsername,
      });

      if (error) {
        if (error.code === "23505") {
          toast({
            title: "Você já está participando",
            description: "Você já está inscrito neste sorteio",
          });
        } else {
          throw error;
        }
      } else {
        toast({ title: "Participação confirmada!" });
        setIsParticipating(true);
      }
    } catch (error: any) {
      toast({
        title: "Erro ao participar",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const goToRafflePage = () => {
    handleClose();
    navigate("/sorteios");
  };

  if (!activeRaffle) return null;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-md">
        <button
          onClick={handleClose}
          className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
        >
          <X className="h-4 w-4" />
          <span className="sr-only">Fechar</span>
        </button>
        
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-primary">
            <Gift className="w-6 h-6 animate-bounce" />
            Sorteio Ativo!
          </DialogTitle>
          <DialogDescription className="text-base">
            {activeRaffle.title}
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-4">
          {activeRaffle.description && (
            <p className="text-muted-foreground">{activeRaffle.description}</p>
          )}

          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Users className="w-4 h-4" />
            {participantCount} participante{participantCount !== 1 ? "s" : ""} inscritos
          </div>

          {!user ? (
            <div className="bg-muted/50 p-4 rounded-lg text-center">
              <p className="text-sm text-muted-foreground mb-3">
                Faça login para participar do sorteio!
              </p>
              <Button onClick={handleParticipate} className="w-full gap-2">
                <Gift className="w-4 h-4" />
                Fazer Login para Participar
              </Button>
            </div>
          ) : isParticipating ? (
            <div className="bg-green-500/10 border border-green-500/30 p-4 rounded-lg text-center">
              <CheckCircle2 className="w-8 h-8 text-green-500 mx-auto mb-2" />
              <p className="font-semibold text-green-600">Você já está participando!</p>
              <p className="text-sm text-muted-foreground mt-1">
                Fique online no Discord no dia do sorteio
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-muted/50 p-3 rounded-lg text-sm">
                <p className="font-medium mb-1">Requisitos:</p>
                <ul className="text-muted-foreground space-y-1">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className={`w-4 h-4 ${userProfile?.nick ? "text-green-500" : "text-muted-foreground"}`} />
                    Nick do jogo cadastrado {userProfile?.nick ? `(${userProfile.nick})` : "- configure no perfil"}
                  </li>
                  <li className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-yellow-500" />
                    Estar online no Discord no momento do sorteio
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <Label htmlFor="popup-discord">Seu Discord *</Label>
                <Input
                  id="popup-discord"
                  value={discordUsername}
                  onChange={(e) => setDiscordUsername(e.target.value)}
                  placeholder="usuario#1234 ou @usuario"
                />
              </div>

              <Button 
                onClick={handleParticipate} 
                disabled={submitting || !userProfile?.nick}
                className="w-full gap-2"
              >
                <Gift className="w-4 h-4" />
                {submitting ? "Participando..." : "Participar do Sorteio"}
              </Button>
            </div>
          )}
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={handleClose} className="w-full sm:w-auto">
            Fechar
          </Button>
          <Button variant="link" onClick={goToRafflePage} className="w-full sm:w-auto">
            Ver página do sorteio
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default RafflePopup;
