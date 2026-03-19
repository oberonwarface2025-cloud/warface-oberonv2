import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/contexts/ThemeContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { Gift, Users, Trophy, Clock, CheckCircle2, Calendar, Loader2, Sparkles, Crown, Shield, RotateCcw, Check, X, Award, Copy } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import EsportsNavigation from "@/components/layouts/EsportsNavigation";
import CombatV2Header from "@/components/layouts/CombatV2Header";
import AdminPrizeRoom from "@/components/admin/AdminPrizeRoom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Raffle {
  id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  status: string;
  scheduled_at: string | null;
  completed_at: string | null;
}

interface RafflePackage {
  id: string;
  shop_plan_id: string;
  winner_user_id: string | null;
  pin_confirmed: boolean;
  shop_plan?: {
    id: string;
    name: string;
    cash_amount: number;
    gp_amount: number;
    crown_amount: number;
  };
  winner_profile?: {
    nick: string | null;
    email: string;
    discord_username: string | null;
  };
}

interface Participant {
  id: string;
  user_id: string;
  discord_username: string;
  discord_verified: boolean;
  is_hidden: boolean;
  profile?: {
    nick: string | null;
    email: string;
  };
}

interface UserPrize {
  id: string;
  raffleTitle: string;
  rafflePrizeIndex: number;
  planName: string;
  cashAmount: number;
  gpAmount: number;
  crownAmount: number;
  pinCode: string | null;
  currencyType: string | null;
  pinConfirmed: boolean;
  drawnAt: string | null;
}

const Raffles = () => {
  const { user, isAdmin } = useAuth();
  const { theme } = useTheme();
  const isEsports = theme === "esports";
  const isCombatV2 = theme === "combat-v2";
  const [raffles, setRaffles] = useState<Raffle[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRaffle, setSelectedRaffle] = useState<Raffle | null>(null);
  const [rafflePackages, setRafflePackages] = useState<RafflePackage[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [participantCount, setParticipantCount] = useState(0);
  const [isParticipating, setIsParticipating] = useState(false);
  const [isParticipateDialogOpen, setIsParticipateDialogOpen] = useState(false);
  const [discordUsername, setDiscordUsername] = useState("");
  const [submitting, setSubmitting] = useState(false);
  
  // My Prizes
  const [showMyPrizes, setShowMyPrizes] = useState(false);
  const [myPrizes, setMyPrizes] = useState<UserPrize[]>([]);
  const [loadingPrizes, setLoadingPrizes] = useState(false);
  const [userProfile, setUserProfile] = useState<{ nick: string | null; discord_username: string | null } | null>(null);
  
  // Drawing state
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawingPackageId, setDrawingPackageId] = useState<string | null>(null);
  const [currentDrawnName, setCurrentDrawnName] = useState<string | null>(null);
  const [drawnWinner, setDrawnWinner] = useState<Participant | null>(null);
  const [showWinnerAnimation, setShowWinnerAnimation] = useState(false);

  useEffect(() => {
    fetchRaffles();
    if (user) {
      fetchUserProfile();
    }
  }, [user]);

  // Real-time: if the user is viewing "Meus Prêmios", refresh when their package is updated (PIN confirmed/assigned)
  useEffect(() => {
    if (!user || !showMyPrizes) return;

    const channel = supabase
      .channel("my-prizes-live")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "raffle_packages",
          filter: `winner_user_id=eq.${user.id}`,
        },
        async () => {
          await fetchMyPrizes();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, showMyPrizes]);

  // Real-time listener for raffle packages updates (winners, pins)
  useEffect(() => {
    if (!selectedRaffle) return;

    const packagesChannel = supabase
      .channel('raffle-packages-live')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'raffle_packages',
          filter: `raffle_id=eq.${selectedRaffle.id}`
        },
        async () => {
          await fetchRaffleDetails(selectedRaffle);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(packagesChannel);
    };
  }, [selectedRaffle]);

  // Real-time listener for participants joining
  useEffect(() => {
    if (!selectedRaffle) return;

    const participantsChannel = supabase
      .channel('raffle-participants-live')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'raffle_participants',
          filter: `raffle_id=eq.${selectedRaffle.id}`
        },
        async (payload) => {
          console.log("New participant event:", payload);
          await fetchRaffleDetails(selectedRaffle);
          
          // Show toast for new participants (if admin)
          if (payload.eventType === 'INSERT' && isAdmin) {
            const newParticipant = payload.new as any;
            toast({
              title: "Novo participante!",
              description: newParticipant.discord_username,
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(participantsChannel);
    };
  }, [selectedRaffle, isAdmin]);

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

  const fetchMyPrizes = async () => {
    if (!user) return;
    
    setLoadingPrizes(true);
    try {
      // Fetch all packages where user is winner
      const { data: packagesData, error } = await supabase
        .from("raffle_packages")
        .select("id, raffle_id, shop_plan_id, pin_confirmed, pin_awarded_id, drawn_at")
        .eq("winner_user_id", user.id)
        .order("drawn_at", { ascending: false });

      if (error) throw error;
      if (!packagesData || packagesData.length === 0) {
        setMyPrizes([]);
        return;
      }

      // Fetch raffles for these packages
      const raffleIds = [...new Set(packagesData.map(p => p.raffle_id))];
      const { data: rafflesData } = await supabase
        .from("raffles")
        .select("id, title")
        .in("id", raffleIds);

      // Fetch shop plans
      const planIds = [...new Set(packagesData.map(p => p.shop_plan_id))];
      const { data: plansData } = await supabase
        .from("shop_plans")
        .select("id, name, cash_amount, gp_amount, crown_amount")
        .in("id", planIds);

      // Fetch pins if confirmed
      const pinIds = packagesData.filter(p => p.pin_awarded_id).map(p => p.pin_awarded_id);
      let pinsData: any[] = [];
      if (pinIds.length > 0) {
        const { data } = await supabase
          .from("cash_pins")
          .select("id, pin_code, currency_type")
          .in("id", pinIds);
        pinsData = data || [];
      }

      // Calculate prize index for each raffle
      const packageIndexMap: Record<string, number> = {};
      for (const raffleId of raffleIds) {
        const { data: allPackages } = await supabase
          .from("raffle_packages")
          .select("id")
          .eq("raffle_id", raffleId)
          .order("created_at", { ascending: true });
        
        allPackages?.forEach((pkg, index) => {
          packageIndexMap[pkg.id] = index + 1;
        });
      }

      const prizes: UserPrize[] = packagesData.map(pkg => {
        const raffle = rafflesData?.find(r => r.id === pkg.raffle_id);
        const plan = plansData?.find(p => p.id === pkg.shop_plan_id);
        const pin = pinsData?.find(p => p.id === pkg.pin_awarded_id);

        return {
          id: pkg.id,
          raffleTitle: raffle?.title || "Sorteio",
          rafflePrizeIndex: packageIndexMap[pkg.id] || 1,
          planName: plan?.name || "Prêmio",
          cashAmount: plan?.cash_amount || 0,
          gpAmount: plan?.gp_amount || 0,
          crownAmount: plan?.crown_amount || 0,
          pinCode: pin?.pin_code || null,
          currencyType: pin?.currency_type || null,
          pinConfirmed: pkg.pin_confirmed,
          drawnAt: pkg.drawn_at,
        };
      });

      setMyPrizes(prizes);
    } catch (error) {
      console.error("Error fetching prizes:", error);
    } finally {
      setLoadingPrizes(false);
    }
  };

  const copyPin = (pin: string) => {
    navigator.clipboard.writeText(pin);
    toast({ title: "PIN copiado!" });
  };

  const handleOpenMyPrizes = async () => {
    if (!user) {
      toast({
        title: "Faça login",
        description: "Você precisa estar logado para ver seus prêmios",
        variant: "destructive",
      });
      return;
    }
    setShowMyPrizes(true);
    await fetchMyPrizes();
  };

  const fetchRaffles = async () => {
    try {
      const { data, error } = await supabase
        .from("raffles")
        .select("*")
        .in("status", ["active", "completed", "finished"])
        .order("created_at", { ascending: false });

      if (error) throw error;
      setRaffles(data || []);
      
      // Auto select first active raffle
      const activeRaffle = data?.find(r => r.status === "active");
      if (activeRaffle) {
        await fetchRaffleDetails(activeRaffle);
      } else if (data && data.length > 0) {
        await fetchRaffleDetails(data[0]);
      }
    } catch (error: any) {
      console.error("Error fetching raffles:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRaffleDetails = async (raffle: Raffle) => {
    setSelectedRaffle(raffle);

    try {
      // Fetch packages with winners
      const { data: packagesData } = await supabase
        .from("raffle_packages")
        .select("id, shop_plan_id, winner_user_id, pin_confirmed")
        .eq("raffle_id", raffle.id);

      if (packagesData && packagesData.length > 0) {
        const planIds = packagesData.map((p) => p.shop_plan_id);
        const { data: plansData } = await supabase
          .from("shop_plans")
          .select("id, name, cash_amount, gp_amount, crown_amount")
          .in("id", planIds);

        // Fetch winner profiles if any
        const winnerIds = packagesData.filter(p => p.winner_user_id).map(p => p.winner_user_id);
        let profilesData: any[] = [];
        if (winnerIds.length > 0) {
          const { data } = await supabase
            .from("profiles")
            .select("id, nick, email, discord_username")
            .in("id", winnerIds);
          profilesData = data || [];
        }

        const packagesWithDetails = packagesData.map((pkg) => ({
          ...pkg,
          shop_plan: plansData?.find((p) => p.id === pkg.shop_plan_id),
          winner_profile: profilesData?.find((p) => p.id === pkg.winner_user_id),
        }));

        setRafflePackages(packagesWithDetails);
      } else {
        setRafflePackages([]);
      }

      // Fetch participants (include is_hidden for admin draw logic)
      const { data: participantsData, count } = await supabase
        .from("raffle_participants")
        .select("id, user_id, discord_username, discord_verified, is_hidden", { count: "exact" })
        .eq("raffle_id", raffle.id);

      if (participantsData && participantsData.length > 0) {
        const userIds = participantsData.map(p => p.user_id);
        const { data: profilesData } = await supabase
          .from("profiles")
          .select("id, nick, email")
          .in("id", userIds);

        const participantsWithProfiles = participantsData.map(p => ({
          ...p,
          is_hidden: p.is_hidden ?? false,
          profile: profilesData?.find(pr => pr.id === p.user_id)
        }));
        setParticipants(participantsWithProfiles);
      } else {
        setParticipants([]);
      }

      setParticipantCount(count || 0);

      // Check if user is participating
      if (user) {
        const isParticipant = participantsData?.some(p => p.user_id === user.id);
        setIsParticipating(!!isParticipant);
      }
    } catch (error) {
      console.error("Error fetching raffle details:", error);
    }
  };

  const handleParticipate = async () => {
    if (!user) {
      toast({
        title: "Faça login para participar",
        description: "Você precisa estar logado para participar do sorteio",
        variant: "destructive",
      });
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
      if (discordUsername !== userProfile?.discord_username) {
        await supabase
          .from("profiles")
          .update({ discord_username: discordUsername })
          .eq("id", user.id);
      }

      const { error } = await supabase.from("raffle_participants").insert({
        raffle_id: selectedRaffle!.id,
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
        await fetchRaffleDetails(selectedRaffle!);
      }

      setIsParticipateDialogOpen(false);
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

  // Admin: Execute draw for a specific package
  const executeDrawForPackage = async (packageId: string) => {
    if (!isAdmin || !selectedRaffle) return;

    setIsDrawing(true);
    setDrawingPackageId(packageId);
    setDrawnWinner(null);
    setShowWinnerAnimation(false);

    const eligibleParticipants = participants.filter(p => {
      const isAlreadyWinner = rafflePackages.some(pkg => pkg.winner_user_id === p.user_id);
      return !isAlreadyWinner && !p.is_hidden;
    });

    if (eligibleParticipants.length === 0) {
      toast({
        title: "Sem participantes elegíveis",
        description: "Não há participantes disponíveis para este sorteio",
        variant: "destructive",
      });
      setIsDrawing(false);
      setDrawingPackageId(null);
      return;
    }

    // Animate through names
    let currentIndex = 0;
    const animationDuration = 3000;
    const intervalTime = 100;
    const totalIterations = animationDuration / intervalTime;

    for (let i = 0; i < totalIterations; i++) {
      await new Promise(resolve => setTimeout(resolve, intervalTime + (i * 2)));
      currentIndex = Math.floor(Math.random() * eligibleParticipants.length);
      setCurrentDrawnName(eligibleParticipants[currentIndex].profile?.nick || eligibleParticipants[currentIndex].discord_username);
    }

    // Select final winner
    const winnerIndex = Math.floor(Math.random() * eligibleParticipants.length);
    const winner = eligibleParticipants[winnerIndex];
    setDrawnWinner(winner);
    setCurrentDrawnName(winner.profile?.nick || winner.discord_username);
    setShowWinnerAnimation(true);

    try {
      // Update package with winner
      const { error } = await supabase
        .from("raffle_packages")
        .update({ 
          winner_user_id: winner.user_id,
          drawn_at: new Date().toISOString(),
          pin_confirmed: false
        })
        .eq("id", packageId);

      if (error) throw error;

      toast({ title: "Sorteio realizado!", description: `Vencedor: ${winner.profile?.nick || winner.discord_username}` });
      await fetchRaffleDetails(selectedRaffle);
    } catch (error: any) {
      toast({
        title: "Erro ao salvar resultado",
        description: error.message,
        variant: "destructive",
      });
    }

    setTimeout(() => {
      setIsDrawing(false);
      setDrawingPackageId(null);
      setShowWinnerAnimation(false);
    }, 5000);
  };

  // Admin: Redraw for a package
  const reDrawPackage = async (packageId: string) => {
    if (!isAdmin) return;

    // Clear the winner first
    try {
      await supabase
        .from("raffle_packages")
        .update({ 
          winner_user_id: null,
          drawn_at: null,
          pin_confirmed: false
        })
        .eq("id", packageId);

      await fetchRaffleDetails(selectedRaffle!);
      await executeDrawForPackage(packageId);
    } catch (error: any) {
      toast({
        title: "Erro ao refazer sorteio",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  // Admin: Confirm PIN for winner (assigns a PIN when needed)
  const confirmPIN = async (packageId: string) => {
    if (!isAdmin || !selectedRaffle) return;

    try {
      // Load package (we need winner + plan to assign a PIN)
      const { data: pkg, error: pkgError } = await supabase
        .from("raffle_packages")
        .select("id, raffle_id, shop_plan_id, winner_user_id, pin_awarded_id, pin_confirmed")
        .eq("id", packageId)
        .single();

      if (pkgError) throw pkgError;
      if (!pkg?.winner_user_id) {
        toast({
          title: "Sem vencedor",
          description: "Você precisa sortear um vencedor antes de confirmar o PIN.",
          variant: "destructive",
        });
        return;
      }

      // If no PIN was assigned yet, assign one now
      if (!pkg.pin_awarded_id) {
        const { data: pinData, error: pinError } = await supabase
          .from("cash_pins")
          .select("id")
          .eq("shop_plan_id", pkg.shop_plan_id)
          .eq("is_used", false)
          .limit(1)
          .single();

        if (pinError || !pinData) {
          toast({
            title: "Sem PIN disponível",
            description: "Não há PIN disponível para este pacote.",
            variant: "destructive",
          });
          return;
        }

        // Mark PIN as used and owned by the winner (so they can see it)
        const { error: pinUpdateError } = await supabase
          .from("cash_pins")
          .update({
            is_used: true,
            purchased_by: pkg.winner_user_id,
            purchased_at: new Date().toISOString(),
          })
          .eq("id", pinData.id);

        if (pinUpdateError) throw pinUpdateError;

        // Attach the PIN to the raffle package
        const { error: pkgPinAttachError } = await supabase
          .from("raffle_packages")
          .update({ pin_awarded_id: pinData.id })
          .eq("id", pkg.id);

        if (pkgPinAttachError) throw pkgPinAttachError;
      }

      // Confirm PIN (this triggers winner notification + shows in "Meus Prêmios")
      const { error: confirmError } = await supabase
        .from("raffle_packages")
        .update({ pin_confirmed: true })
        .eq("id", pkg.id);

      if (confirmError) throw confirmError;

      toast({ title: "PIN confirmado!", description: "O vencedor foi notificado." });
      await fetchRaffleDetails(selectedRaffle);
      if (showMyPrizes) await fetchMyPrizes();

      // Auto-finalize raffle when ALL packages have winner + confirmed pin
      const { data: allPkgs, error: allPkgsError } = await supabase
        .from("raffle_packages")
        .select("id, winner_user_id, pin_confirmed")
        .eq("raffle_id", selectedRaffle.id);

      if (allPkgsError) throw allPkgsError;

      const allDone = (allPkgs || []).every((p) => !!p.winner_user_id && p.pin_confirmed === true);
      if (allDone) {
        const { error: finishError } = await supabase
          .from("raffles")
          .update({ status: "completed", completed_at: new Date().toISOString() })
          .eq("id", selectedRaffle.id);

        if (finishError) throw finishError;
        toast({ title: "Sorteio finalizado!" });
        await fetchRaffles();
      }
    } catch (error: any) {
      toast({
        title: "Erro ao confirmar PIN",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  // Admin: Complete the raffle
  const completeRaffle = async () => {
    if (!isAdmin || !selectedRaffle) return;

    const undrawnPackages = rafflePackages.filter((p) => !p.winner_user_id);
    const unconfirmedPackages = rafflePackages.filter((p) => !p.pin_confirmed);

    if (undrawnPackages.length > 0) {
      toast({
        title: "Sorteios pendentes",
        description: `Ainda há ${undrawnPackages.length} prêmio(s) para sortear`,
        variant: "destructive",
      });
      return;
    }

    if (unconfirmedPackages.length > 0) {
      toast({
        title: "PINs pendentes",
        description: `Ainda há ${unconfirmedPackages.length} prêmio(s) aguardando confirmação do PIN`,
        variant: "destructive",
      });
      return;
    }

    try {
      const { error } = await supabase
        .from("raffles")
        .update({
          status: "completed",
          completed_at: new Date().toISOString(),
        })
        .eq("id", selectedRaffle.id);

      if (error) throw error;

      toast({ title: "Sorteio finalizado!" });
      await fetchRaffles();
    } catch (error: any) {
      toast({
        title: "Erro ao finalizar",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-background ${isEsports ? "pb-20" : ""}`}>
      {isEsports ? <EsportsNavigation /> : isCombatV2 ? <CombatV2Header /> : <Header />}
      
      <main className={`pt-24 pb-12 ${isEsports ? "px-4 md:pl-24" : ""}`}>
        <div className="container mx-auto px-4">
          {/* Page Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-3 mb-4">
              <Gift className="w-10 h-10 text-primary animate-bounce" />
              <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent font-orbitron">
                SORTEIOS
              </h1>
              <Gift className="w-10 h-10 text-primary animate-bounce" />
            </div>
            <p className="text-muted-foreground max-w-2xl mx-auto text-lg mb-6">
              Participe dos nossos sorteios ao vivo e concorra a prêmios exclusivos!
            </p>
            
            {/* My Prizes Button */}
            {user && (
              <Button 
                onClick={handleOpenMyPrizes}
                variant="outline"
                className="gap-2 border-yellow-500/50 text-yellow-600 hover:bg-yellow-500/10"
              >
                <Award className="w-5 h-5" />
                Meus Prêmios
              </Button>
            )}
          </div>

          {/* Admin: Tabs for Sorteios and Sala Premiada */}
          {isAdmin ? (
            <Tabs defaultValue="sorteios" className="w-full">
              <TabsList className="mb-6">
                <TabsTrigger value="sorteios" className="gap-2">
                  <Gift className="w-4 h-4" />
                  Sorteios
                </TabsTrigger>
                <TabsTrigger value="sala-premiada" className="gap-2">
                  <Trophy className="w-4 h-4" />
                  Sala Premiada
                </TabsTrigger>
              </TabsList>
              <TabsContent value="sorteios">

          {raffles.length === 0 ? (
            <Card className="max-w-lg mx-auto">
              <CardContent className="p-12 text-center">
                <Gift className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">Nenhum sorteio ativo</h3>
                <p className="text-muted-foreground">
                  Fique ligado para os próximos sorteios!
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Raffle List Sidebar */}
              <div className="lg:col-span-1 space-y-4">
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-primary" />
                  Sorteios
                </h2>
                {raffles.map((raffle) => (
                  <Card
                    key={raffle.id}
                    className={`cursor-pointer transition-all hover:shadow-lg ${
                      selectedRaffle?.id === raffle.id ? "ring-2 ring-primary" : ""
                    } ${raffle.status === "completed" || raffle.status === "finished" ? "opacity-70" : ""}`}
                    onClick={() => fetchRaffleDetails(raffle)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-semibold">{raffle.title}</h3>
                          {raffle.scheduled_at && (
                            <p className="text-xs text-muted-foreground">
                              {format(new Date(raffle.scheduled_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                            </p>
                          )}
                        </div>
                        <Badge variant={raffle.status === "active" ? "default" : "secondary"}>
                          {raffle.status === "active" ? "ATIVO" : "FINALIZADO"}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Main Raffle Area */}
              {selectedRaffle && (
              <div className="lg:col-span-2 space-y-6">
                  {/* Selected Raffle Header */}
                  <Card className="border-primary/30 bg-gradient-to-br from-background via-muted/20 to-background overflow-hidden">
                    {selectedRaffle.image_url && (
                      <div className="w-full">
                        <img
                          src={selectedRaffle.image_url}
                          alt={selectedRaffle.title}
                          className="w-full h-auto object-contain"
                        />
                      </div>
                    )}
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-2xl flex items-center gap-2">
                            <Gift className="w-6 h-6 text-primary" />
                            {selectedRaffle.title}
                          </CardTitle>
                          {selectedRaffle.description && (
                            <CardDescription className="mt-2">{selectedRaffle.description}</CardDescription>
                          )}
                        </div>
                        <Badge 
                          variant={selectedRaffle.status === "active" ? "default" : "secondary"}
                          className="text-lg px-4 py-1"
                        >
                          {selectedRaffle.status === "active" ? "AO VIVO" : "ENCERRADO"}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center gap-6 text-sm">
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-primary" />
                          <span>{participantCount} participantes</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Trophy className="w-4 h-4 text-yellow-500" />
                          <span>{rafflePackages.length} prêmios</span>
                        </div>
                      </div>

                      {/* Participate Button */}
                      {selectedRaffle.status === "active" && !isAdmin && (
                        <div className="mt-6">
                          {isParticipating ? (
                            <div className="bg-green-500/10 border border-green-500/30 p-4 rounded-lg flex items-center gap-3">
                              <CheckCircle2 className="w-6 h-6 text-green-500" />
                              <div>
                                <p className="font-semibold text-green-600">Você está participando!</p>
                                <p className="text-sm text-muted-foreground">Aguarde o sorteio ao vivo</p>
                              </div>
                            </div>
                          ) : (
                            <Button 
                              size="lg" 
                              className="w-full text-lg gap-2"
                              onClick={() => {
                                if (!user) {
                                  toast({
                                    title: "Faça login",
                                    description: "Você precisa estar logado para participar",
                                    variant: "destructive",
                                  });
                                  return;
                                }
                                setIsParticipateDialogOpen(true);
                              }}
                            >
                              <Sparkles className="w-5 h-5" />
                              PARTICIPAR DO SORTEIO
                            </Button>
                          )}
                        </div>
                      )}

                      {/* Admin Complete Button */}
                      {isAdmin && selectedRaffle.status === "active" && (
                        <div className="mt-6">
                          <Button 
                            variant="outline" 
                            onClick={completeRaffle}
                            className="gap-2"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            Finalizar Sorteio
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Drawing Animation Overlay */}
                  {isDrawing && (
                    <Card className="border-primary bg-gradient-to-br from-primary/10 via-background to-accent/10 overflow-hidden">
                      <CardContent className="p-12 text-center relative">
                        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-transparent to-accent/5 animate-pulse" />
                        <Sparkles className="w-12 h-12 text-primary mx-auto mb-4 animate-spin" />
                        <h2 className="text-3xl font-bold mb-6 text-primary font-orbitron">
                          SORTEANDO...
                        </h2>
                        <div className={`text-4xl md:text-6xl font-black py-6 transition-all duration-100 ${
                          showWinnerAnimation ? "text-green-500 animate-pulse scale-110" : "text-foreground"
                        }`}>
                          {currentDrawnName || "..."}
                        </div>
                        {showWinnerAnimation && (
                          <div className="mt-6 space-y-2 animate-fade-in">
                            <Trophy className="w-16 h-16 text-yellow-500 mx-auto animate-bounce" />
                            <p className="text-2xl font-bold text-green-500">VENCEDOR!</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )}

                  {/* Prizes / Packages */}
                  <div>
                    <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                      <Crown className="w-5 h-5 text-yellow-500" />
                      Prêmios
                    </h3>
                    <div className="space-y-4">
                      {rafflePackages.map((pkg, index) => (
                        <Card 
                          key={pkg.id} 
                          className={`transition-all ${
                            pkg.winner_user_id 
                              ? "border-green-500/30 bg-green-500/5" 
                              : drawingPackageId === pkg.id 
                                ? "border-primary ring-2 ring-primary animate-pulse" 
                                : ""
                          }`}
                        >
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
                                  #{index + 1}
                                </div>
                                <div>
                                  <h4 className="font-semibold text-lg">{pkg.shop_plan?.name}</h4>
                                  <p className="text-sm text-muted-foreground">
                                    {pkg.shop_plan?.cash_amount ? `${pkg.shop_plan.cash_amount} CASH` : ""}
                                    {pkg.shop_plan?.gp_amount ? ` • ${pkg.shop_plan.gp_amount} GP` : ""}
                                    {pkg.shop_plan?.crown_amount ? ` • ${pkg.shop_plan.crown_amount} Crown` : ""}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-3">
                                {pkg.winner_user_id ? (
                                  <div className="flex items-center gap-3">
                                    <div className="text-right">
                                      <p className="font-bold text-green-600">
                                        {pkg.winner_profile?.nick || "Vencedor"}
                                      </p>
                                      <p className="text-xs text-muted-foreground">
                                        {pkg.winner_profile?.discord_username}
                                      </p>
                                    </div>
                                    {pkg.pin_confirmed ? (
                                      <Badge className="bg-green-500 gap-1">
                                        <Check className="w-3 h-3" />
                                        PIN Liberado
                                      </Badge>
                                    ) : (
                                      <Badge variant="outline" className="gap-1">
                                        <Clock className="w-3 h-3" />
                                        Aguardando
                                      </Badge>
                                    )}
                                    
                                    {/* Admin Actions */}
                                    {isAdmin && selectedRaffle.status === "active" && (
                                      <div className="flex gap-2 ml-2">
                                        {!pkg.pin_confirmed && (
                                          <Button
                                            size="sm"
                                            variant="outline"
                                            className="gap-1 border-green-500 text-green-500 hover:bg-green-500/10"
                                            onClick={() => confirmPIN(pkg.id)}
                                          >
                                            <Check className="w-4 h-4" />
                                            Confirmar
                                          </Button>
                                        )}
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          className="gap-1"
                                          onClick={() => reDrawPackage(pkg.id)}
                                        >
                                          <RotateCcw className="w-4 h-4" />
                                          Refazer
                                        </Button>
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <>
                                    {isAdmin && selectedRaffle.status === "active" && (
                                      <Button
                                        onClick={() => executeDrawForPackage(pkg.id)}
                                        disabled={isDrawing}
                                        className="gap-2"
                                      >
                                        <Sparkles className="w-4 h-4" />
                                        Sortear
                                      </Button>
                                    )}
                                    {!isAdmin && (
                                      <Badge variant="outline">A sortear</Badge>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>

                  {/* Participants List */}
                  <div>
                    <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                      <Users className="w-5 h-5 text-primary" />
                      Participantes ({participantCount})
                    </h3>
                    <Card>
                      <CardContent className="p-4">
                        {participants.length === 0 ? (
                          <p className="text-center text-muted-foreground py-8">
                            Nenhum participante ainda
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {participants.map((p) => {
                              const isWinner = rafflePackages.some(pkg => pkg.winner_user_id === p.user_id);
                              return (
                                <div 
                                  key={p.id} 
                                  className={`p-3 rounded-lg border ${
                                    isWinner 
                                      ? "bg-green-500/10 border-green-500/30" 
                                      : "bg-muted/30 border-border/50"
                                  }`}
                                >
                                  <div className="flex items-center justify-between">
                                    <div>
                                      <p className="font-medium">{p.profile?.nick || "Jogador"}</p>
                                      <p className="text-xs text-muted-foreground">{p.discord_username}</p>
                                    </div>
                                    {isWinner && (
                                      <Trophy className="w-4 h-4 text-yellow-500" />
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                </div>
              )}
            </div>
          )}
              </TabsContent>
              <TabsContent value="sala-premiada">
                <AdminPrizeRoom />
              </TabsContent>
            </Tabs>
          ) : (
          <>
          {raffles.length === 0 ? (
            <Card className="max-w-lg mx-auto">
              <CardContent className="p-12 text-center">
                <Gift className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">Nenhum sorteio ativo</h3>
                <p className="text-muted-foreground">
                  Fique ligado para os próximos sorteios!
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Raffle List Sidebar */}
              <div className="lg:col-span-1 space-y-4">
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-primary" />
                  Sorteios
                </h2>
                {raffles.map((raffle) => (
                  <Card
                    key={raffle.id}
                    className={`cursor-pointer transition-all hover:shadow-lg ${
                      selectedRaffle?.id === raffle.id ? "ring-2 ring-primary" : ""
                    } ${raffle.status === "completed" || raffle.status === "finished" ? "opacity-70" : ""}`}
                    onClick={() => fetchRaffleDetails(raffle)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-semibold">{raffle.title}</h3>
                          {raffle.scheduled_at && (
                            <p className="text-xs text-muted-foreground">
                              {format(new Date(raffle.scheduled_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                            </p>
                          )}
                        </div>
                        <Badge variant={raffle.status === "active" ? "default" : "secondary"}>
                          {raffle.status === "active" ? "ATIVO" : "FINALIZADO"}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Main Raffle Area - non-admin only shows participate */}
              {selectedRaffle && (
                <div className="lg:col-span-2 space-y-6">
                  <Card className="border-primary/30 bg-gradient-to-br from-background via-muted/20 to-background overflow-hidden">
                    {selectedRaffle.image_url && (
                      <div className="w-full">
                        <img src={selectedRaffle.image_url} alt={selectedRaffle.title} className="w-full h-auto object-contain" />
                      </div>
                    )}
                    <CardHeader>
                      <CardTitle className="text-2xl flex items-center gap-2">
                        <Gift className="w-6 h-6 text-primary" />
                        {selectedRaffle.title}
                      </CardTitle>
                      {selectedRaffle.description && (
                        <CardDescription className="mt-2">{selectedRaffle.description}</CardDescription>
                      )}
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center gap-6 text-sm">
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-primary" />
                          <span>{participantCount} participantes</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Trophy className="w-4 h-4 text-yellow-500" />
                          <span>{rafflePackages.length} prêmios</span>
                        </div>
                      </div>
                      {selectedRaffle.status === "active" && (
                        <div className="mt-6">
                          {isParticipating ? (
                            <div className="bg-green-500/10 border border-green-500/30 p-4 rounded-lg flex items-center gap-3">
                              <CheckCircle2 className="w-6 h-6 text-green-500" />
                              <div>
                                <p className="font-semibold text-green-600">Você está participando!</p>
                                <p className="text-sm text-muted-foreground">Aguarde o sorteio ao vivo</p>
                              </div>
                            </div>
                          ) : (
                            <Button 
                              size="lg" 
                              className="w-full text-lg gap-2"
                              onClick={() => {
                                if (!user) {
                                  toast({ title: "Faça login", description: "Você precisa estar logado para participar", variant: "destructive" });
                                  return;
                                }
                                setIsParticipateDialogOpen(true);
                              }}
                            >
                              <Sparkles className="w-5 h-5" />
                              PARTICIPAR DO SORTEIO
                            </Button>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>
          )}
          </>
          )}
        </div>
      </main>

      {/* Participate Dialog */}
      <Dialog open={isParticipateDialogOpen} onOpenChange={setIsParticipateDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Gift className="w-5 h-5 text-primary" />
              Participar do Sorteio
            </DialogTitle>
            <DialogDescription>
              {selectedRaffle?.description || "Participe para concorrer aos prêmios!"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="bg-muted/50 p-3 rounded-lg text-sm">
              <p className="font-medium mb-1">Requisitos:</p>
              <ul className="text-muted-foreground space-y-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className={`w-4 h-4 ${userProfile?.nick ? "text-green-500" : "text-muted-foreground"}`} />
                  Nick do jogo cadastrado {userProfile?.nick ? `(${userProfile.nick})` : ""}
                </li>
                <li className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-yellow-500" />
                  Estar online no Discord no momento do sorteio
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <Label htmlFor="discord">Seu Discord *</Label>
              <Input
                id="discord"
                value={discordUsername}
                onChange={(e) => setDiscordUsername(e.target.value)}
                placeholder="usuario#1234 ou @usuario"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsParticipateDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleParticipate} disabled={submitting}>
              {submitting ? "Participando..." : "Confirmar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* My Prizes Dialog */}
      <Dialog open={showMyPrizes} onOpenChange={setShowMyPrizes}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Award className="w-6 h-6 text-yellow-500" />
              Meus Prêmios
            </DialogTitle>
            <DialogDescription>
              Histórico de todos os prêmios que você ganhou nos sorteios
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            {loadingPrizes ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : myPrizes.length === 0 ? (
              <div className="text-center py-12">
                <Gift className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Nenhum prêmio ainda</h3>
                <p className="text-muted-foreground">
                  Participe dos sorteios para concorrer a prêmios!
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {myPrizes.map((prize) => (
                  <Card 
                    key={prize.id} 
                    className="border-yellow-500/30 bg-gradient-to-br from-yellow-500/5 to-background"
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Trophy className="w-5 h-5 text-yellow-500" />
                            <h4 className="font-bold">{prize.raffleTitle}</h4>
                            <Badge variant="secondary" className="text-xs">
                              Prêmio #{prize.rafflePrizeIndex}
                            </Badge>
                          </div>
                          
                          <p className="font-semibold text-primary mb-1">{prize.planName}</p>
                          <p className="text-sm text-muted-foreground">
                            {prize.cashAmount > 0 && `${prize.cashAmount} CASH`}
                            {prize.gpAmount > 0 && ` • ${prize.gpAmount} GP`}
                            {prize.crownAmount > 0 && ` • ${prize.crownAmount} Crown`}
                          </p>
                          
                          {prize.drawnAt && (
                            <p className="text-xs text-muted-foreground mt-2">
                              Sorteado em {format(new Date(prize.drawnAt), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                            </p>
                          )}
                        </div>

                        <div className="text-right">
                          {prize.pinConfirmed && prize.pinCode ? (
                            <div className="space-y-2">
                              <Badge className="bg-green-500 gap-1">
                                <Check className="w-3 h-3" />
                                PIN Liberado
                              </Badge>
                              <div className="bg-muted/50 p-3 rounded-lg border border-border/50">
                                <p className="text-xs text-muted-foreground mb-1">
                                  {prize.currencyType || "CASH"}
                                </p>
                                <div className="flex items-center gap-2">
                                  <code className="font-mono text-lg font-bold text-primary">
                                    {prize.pinCode}
                                  </code>
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-8 w-8"
                                    onClick={() => copyPin(prize.pinCode!)}
                                  >
                                    <Copy className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <Badge variant="outline" className="gap-1">
                              <Clock className="w-3 h-3" />
                              Aguardando PIN
                            </Badge>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button onClick={() => setShowMyPrizes(false)}>
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {!isEsports && <Footer />}
    </div>
  );
};

export default Raffles;
