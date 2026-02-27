import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { Gift, Users, Trophy, Clock, CheckCircle2, Calendar } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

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
  shop_plan?: {
    name: string;
    cash_amount: number;
    gp_amount: number;
    crown_amount: number;
  };
}

interface Winner {
  packageName: string;
  nick: string;
  email: string;
}

const RaffleSection = () => {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const [raffles, setRaffles] = useState<Raffle[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRaffle, setSelectedRaffle] = useState<Raffle | null>(null);
  const [rafflePackages, setRafflePackages] = useState<RafflePackage[]>([]);
  const [participantCount, setParticipantCount] = useState(0);
  const [isParticipating, setIsParticipating] = useState(false);
  const [isParticipateDialogOpen, setIsParticipateDialogOpen] = useState(false);
  const [isWinnersDialogOpen, setIsWinnersDialogOpen] = useState(false);
  const [discordUsername, setDiscordUsername] = useState("");
  const [winners, setWinners] = useState<Winner[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [userProfile, setUserProfile] = useState<{ nick: string | null; discord_username: string | null } | null>(null);

  useEffect(() => {
    fetchRaffles();
    if (user) {
      fetchUserProfile();
    }
  }, [user]);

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

  const fetchRaffles = async () => {
    try {
      const { data, error } = await supabase
        .from("raffles")
        .select("*")
        .in("status", ["active", "completed", "finished"])
        .order("created_at", { ascending: false });

      if (error) throw error;
      setRaffles(data || []);
    } catch (error: any) {
      console.error("Error fetching raffles:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectRaffle = async (raffle: Raffle) => {
    setSelectedRaffle(raffle);

    try {
      // Fetch packages
      const { data: packagesData } = await supabase
        .from("raffle_packages")
        .select("id, shop_plan_id, winner_user_id")
        .eq("raffle_id", raffle.id);

      if (packagesData && packagesData.length > 0) {
        const planIds = packagesData.map((p) => p.shop_plan_id);
        const { data: plansData } = await supabase
          .from("shop_plans")
          .select("id, name, cash_amount, gp_amount, crown_amount")
          .in("id", planIds);

        const packagesWithPlans = packagesData.map((pkg) => ({
          ...pkg,
          shop_plan: plansData?.find((p) => p.id === pkg.shop_plan_id),
        }));

        setRafflePackages(packagesWithPlans);
      }

      // Fetch participant count
      const { count } = await supabase
        .from("raffle_participants")
        .select("*", { count: "exact", head: true })
        .eq("raffle_id", raffle.id);

      setParticipantCount(count || 0);

      // Check if user is participating
      if (user) {
        const { data: participationData } = await supabase
          .from("raffle_participants")
          .select("id")
          .eq("raffle_id", raffle.id)
          .eq("user_id", user.id)
          .maybeSingle();

        setIsParticipating(!!participationData);
      }

      if (raffle.status === "completed" || raffle.status === "finished") {
        await fetchWinners(raffle.id);
      }
    } catch (error) {
      console.error("Error fetching raffle details:", error);
    }
  };

  const fetchWinners = async (raffleId: string) => {
    try {
      const { data: packagesData } = await supabase
        .from("raffle_packages")
        .select("shop_plan_id, winner_user_id")
        .eq("raffle_id", raffleId)
        .not("winner_user_id", "is", null);

      if (!packagesData || packagesData.length === 0) {
        setWinners([]);
        return;
      }

      // Fetch plan names
      const planIds = packagesData.map((p) => p.shop_plan_id);
      const { data: plansData } = await supabase
        .from("shop_plans")
        .select("id, name")
        .in("id", planIds);

      // Fetch winner profiles
      const winnerIds = packagesData.map((p) => p.winner_user_id).filter(Boolean);
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("id, nick, email")
        .in("id", winnerIds);

      const winnersResult: Winner[] = packagesData.map((pkg) => {
        const plan = plansData?.find((p) => p.id === pkg.shop_plan_id);
        const profile = profilesData?.find((p) => p.id === pkg.winner_user_id);
        return {
          packageName: plan?.name || "Pacote",
          nick: profile?.nick || "Jogador",
          email: profile?.email || "",
        };
      });

      setWinners(winnersResult);
    } catch (error) {
      console.error("Error fetching winners:", error);
    }
  };

  const handleParticipate = async () => {
    if (!user) {
      toast({
        title: t("raffle.login_required"),
        description: t("raffle.login_desc"),
        variant: "destructive",
      });
      return;
    }

    // Check if user is banned from raffles (blocked type)
    const { data: banData } = await supabase
      .from("raffle_bans")
      .select("ban_type")
      .eq("user_id", user.id)
      .maybeSingle();

    if (banData?.ban_type === "blocked") {
      toast({
        title: "Participação bloqueada",
        description: "Você está impedido de participar dos sorteios",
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
      // Update profile with discord username if changed
      if (discordUsername !== userProfile?.discord_username) {
        await supabase
          .from("profiles")
          .update({ discord_username: discordUsername })
          .eq("id", user.id);
      }

      // Add participation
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
        setParticipantCount((prev) => prev + 1);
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

  const openWinnersDialog = async (raffle: Raffle) => {
    setSelectedRaffle(raffle);
    await fetchWinners(raffle.id);
    setIsWinnersDialogOpen(true);
  };

  if (loading) {
    return null;
  }

  if (raffles.length === 0) {
    return null;
  }

  return (
    <section id="sorteios" className="py-20 bg-gradient-to-b from-background to-muted/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold mb-4 bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            {t("raffle.title")}
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            {t("raffle.desc")}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {raffles.map((raffle) => (
            <Card
              key={raffle.id}
              className={`relative overflow-hidden transition-all hover:shadow-lg ${
                raffle.status === "completed" || raffle.status === "finished" ? "opacity-80" : ""
              }`}
            >
              {raffle.image_url && (
                <div className="w-full h-48 overflow-hidden">
                  <img
                    src={raffle.image_url}
                    alt={raffle.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              
              {raffle.status === "active" && (
                <div className="absolute top-0 right-0 bg-green-500 text-white px-3 py-1 text-xs font-semibold">
                  {t("raffle.active")}
                </div>
              )}
              {(raffle.status === "completed" || raffle.status === "finished") && (
                <div className="absolute top-0 right-0 bg-blue-500 text-white px-3 py-1 text-xs font-semibold">
                  {t("raffle.ended")}
                </div>
              )}

              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Gift className="w-5 h-5 text-primary" />
                  {raffle.title}
                </CardTitle>
                {raffle.description && (
                  <CardDescription>{raffle.description}</CardDescription>
                )}
              </CardHeader>

              <CardContent className="space-y-4">
                {raffle.scheduled_at && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="w-4 h-4" />
                    {t("raffle.scheduled")} {format(new Date(raffle.scheduled_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                  </div>
                )}

                {raffle.status === "active" ? (
                  <Button
                    className="w-full gap-2"
                    onClick={() => {
                      handleSelectRaffle(raffle);
                      if (user) {
                        setIsParticipateDialogOpen(true);
                      } else {
                        toast({
                          title: "Faça login para participar",
                          description: "Você precisa estar logado para participar do sorteio",
                        });
                      }
                    }}
                  >
                    <Users className="w-4 h-4" />
                    {t("raffle.participate")}
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    className="w-full gap-2"
                    onClick={() => openWinnersDialog(raffle)}
                  >
                    <Trophy className="w-4 h-4" />
                    {t("raffle.see_winners")}
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Participate Dialog */}
      <Dialog open={isParticipateDialogOpen} onOpenChange={setIsParticipateDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Gift className="w-5 h-5 text-primary" />
              {selectedRaffle?.title}
            </DialogTitle>
            <DialogDescription>
              {selectedRaffle?.description || "Participe deste sorteio para concorrer aos prêmios!"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Packages */}
            <div>
              <h4 className="font-semibold mb-2">{t("raffle.prizes")}</h4>
              <div className="space-y-2">
                {rafflePackages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className="flex items-center justify-between p-2 bg-muted/50 rounded-lg"
                  >
                    <span className="font-medium">{pkg.shop_plan?.name}</span>
                    <div className="text-xs text-muted-foreground">
                      {pkg.shop_plan?.cash_amount > 0 && `${pkg.shop_plan.cash_amount} CASH `}
                      {pkg.shop_plan?.gp_amount > 0 && `${pkg.shop_plan.gp_amount} GP `}
                      {pkg.shop_plan?.crown_amount > 0 && `${pkg.shop_plan.crown_amount} Crown`}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Users className="w-4 h-4" />
              {participantCount} {participantCount !== 1 ? t("raffle.participants_plural") : t("raffle.participants")}
            </div>

            {isParticipating ? (
              <div className="bg-green-500/10 border border-green-500/30 p-4 rounded-lg text-center">
                <CheckCircle2 className="w-8 h-8 text-green-500 mx-auto mb-2" />
                <p className="font-semibold text-green-600">{t("raffle.already_participating")}</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {t("raffle.stay_online")}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-muted/50 p-3 rounded-lg text-sm">
                  <p className="font-medium mb-1">{t("raffle.requirements")}</p>
                  <ul className="text-muted-foreground space-y-1">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className={`w-4 h-4 ${userProfile?.nick ? "text-green-500" : "text-muted-foreground"}`} />
                      {t("raffle.nick_required")} {userProfile?.nick ? `(${userProfile.nick})` : ""}
                    </li>
                    <li className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-yellow-500" />
                      {t("raffle.discord_online")}
                    </li>
                  </ul>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="discord">{t("raffle.your_discord")}</Label>
                  <Input
                    id="discord"
                    value={discordUsername}
                    onChange={(e) => setDiscordUsername(e.target.value)}
                    placeholder="usuario#1234 ou @usuario"
                  />
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsParticipateDialogOpen(false)}>
              Fechar
            </Button>
            {!isParticipating && (
              <Button onClick={handleParticipate} disabled={submitting}>
                {submitting ? t("raffle.submitting") : t("raffle.confirm")}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Winners Dialog */}
      <Dialog open={isWinnersDialogOpen} onOpenChange={setIsWinnersDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-green-600">
              <Trophy className="w-5 h-5" />
              {t("raffle.winner")} - {selectedRaffle?.title}
            </DialogTitle>
          </DialogHeader>

          <div className="py-4">
            {winners.length === 0 ? (
              <p className="text-center text-muted-foreground">
                Nenhum vencedor registrado
              </p>
            ) : (
              <div className="space-y-3">
                {winners.map((winner, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-4 bg-gradient-to-r from-yellow-500/10 to-green-500/10 border border-green-500/30 rounded-lg"
                  >
                    <div>
                      <p className="font-bold text-lg">{winner.nick}</p>
                      <p className="text-sm text-muted-foreground">{winner.email}</p>
                    </div>
                    <Badge className="bg-green-500">{winner.packageName}</Badge>
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button onClick={() => setIsWinnersDialogOpen(false)}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default RaffleSection;