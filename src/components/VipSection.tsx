import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Crown, Shield, Clock, Coins, Zap, CreditCard, Sword, Star } from "lucide-react";
import { differenceInDays, differenceInHours, format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface SponsorSubscription {
  id: string;
  status: string;
  started_at: string;
  expires_at: string;
  weapons_claimed: boolean;
  shop_plans?: {
    name: string;
    price: number;
    cash_amount: number;
    crown_amount: number;
    gp_amount: number;
    has_permanent_weapons: boolean;
    weapon_count: number;
  };
}

const VipSection = () => {
  const [subscription, setSubscription] = useState<SponsorSubscription | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchSubscription = async () => {
      if (!user) {
        setLoading(false);
        return;
      }
      try {
        const { data } = await supabase
          .from("sponsor_subscriptions")
          .select(`
            id, status, started_at, expires_at, weapons_claimed,
            shop_plans (name, price, cash_amount, crown_amount, gp_amount, has_permanent_weapons, weapon_count)
          `)
          .eq("user_id", user.id)
          .eq("status", "active")
          .gt("expires_at", new Date().toISOString())
          .maybeSingle();

        setSubscription(data as SponsorSubscription | null);
      } catch (error) {
        console.error("Error fetching VIP status:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchSubscription();
  }, [user]);

  if (loading) return null;

  const daysRemaining = subscription
    ? Math.max(0, differenceInDays(new Date(subscription.expires_at), new Date()))
    : 0;
  const hoursRemaining = subscription
    ? Math.max(0, differenceInHours(new Date(subscription.expires_at), new Date()) % 24)
    : 0;
  const progressPercent = subscription
    ? ((30 - daysRemaining) / 30) * 100
    : 0;
  const isExpiringSoon = daysRemaining <= 7;

  // Not a sponsor - show CTA
  if (!subscription) {
    return (
      <section id="vip" className="py-16 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-amber-500/5 via-transparent to-transparent pointer-events-none" />
        <div className="container mx-auto px-4 relative">
          <div className="text-center mb-8">
            <Badge className="mb-4 bg-amber-500/20 text-amber-400 border-amber-500/30">
              <Crown className="w-3 h-3 mr-1" />
              EXCLUSIVO
            </Badge>
            <h2 className="text-3xl md:text-4xl font-black font-orbitron text-amber-400 mb-2">
              TORNE-SE VIP
            </h2>
            <p className="text-muted-foreground font-rajdhani max-w-lg mx-auto">
              Seja um patrocinador e desbloqueie benefícios exclusivos todos os meses
            </p>
          </div>

          <div className="max-w-3xl mx-auto grid sm:grid-cols-3 gap-4 mb-8">
            <div className="bg-card/80 backdrop-blur border border-amber-500/20 rounded-xl p-5 text-center hover:border-amber-500/40 transition-all duration-300 hover:-translate-y-1">
              <Coins className="w-8 h-8 text-amber-400 mx-auto mb-3" />
              <h3 className="font-bold font-rajdhani text-amber-300">PINs Mensais</h3>
              <p className="text-xs text-muted-foreground mt-1">Cash, Crown e GP todo mês</p>
            </div>
            <div className="bg-card/80 backdrop-blur border border-purple-500/20 rounded-xl p-5 text-center hover:border-purple-500/40 transition-all duration-300 hover:-translate-y-1">
              <Sword className="w-8 h-8 text-purple-400 mx-auto mb-3" />
              <h3 className="font-bold font-rajdhani text-purple-300">Armas Permanentes</h3>
              <p className="text-xs text-muted-foreground mt-1">Escolha suas armas exclusivas</p>
            </div>
            <div className="bg-card/80 backdrop-blur border border-cyan-500/20 rounded-xl p-5 text-center hover:border-cyan-500/40 transition-all duration-300 hover:-translate-y-1">
              <Star className="w-8 h-8 text-cyan-400 mx-auto mb-3" />
              <h3 className="font-bold font-rajdhani text-cyan-300">Status VIP</h3>
              <p className="text-xs text-muted-foreground mt-1">Destaque na comunidade</p>
            </div>
          </div>

          <div className="text-center">
            <Button
              onClick={() => navigate("/shop")}
              className="gap-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-orbitron text-lg px-8 py-6 hover:scale-105 transition-transform"
            >
              <Crown className="w-5 h-5" />
              Ver Plano Patrocinador
            </Button>
          </div>
        </div>
      </section>
    );
  }

  // Active sponsor - show status panel
  return (
    <section id="vip" className="py-16 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-amber-500/5 via-transparent to-transparent pointer-events-none" />
      <div className="container mx-auto px-4 relative">
        <div className="text-center mb-8">
          <Badge className="mb-4 bg-amber-500/20 text-amber-400 border-amber-500/30">
            <Crown className="w-3 h-3 mr-1" />
            PATROCINADOR ATIVO
          </Badge>
          <h2 className="text-3xl md:text-4xl font-black font-orbitron text-amber-400 mb-2">
            SUA ÁREA VIP
          </h2>
        </div>

        <div className="max-w-2xl mx-auto bg-card/80 backdrop-blur border border-amber-500/20 rounded-2xl overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-amber-500 via-yellow-500 to-orange-500" />
          <div className="p-6 space-y-5">
            {/* Plan Name & Status */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-amber-500/20 rounded-xl">
                  <Shield className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <h3 className="font-bold font-orbitron text-amber-300">
                    {subscription.shop_plans?.name || "Patrocinador"}
                  </h3>
                  <Badge className="bg-green-500/20 text-green-400 border-green-500/30 text-xs">
                    Ativo
                  </Badge>
                </div>
              </div>
              <Button
                size="sm"
                onClick={() => navigate("/vip")}
                className="gap-1 bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 border border-amber-500/30"
                variant="outline"
              >
                <Crown className="w-4 h-4" />
                Painel VIP
              </Button>
            </div>

            {/* Time Remaining */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground font-rajdhani flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Tempo Restante
                </span>
                <span className={`font-bold font-orbitron ${isExpiringSoon ? "text-red-400" : "text-amber-400"}`}>
                  {daysRemaining}d {hoursRemaining}h
                </span>
              </div>
              <Progress value={100 - progressPercent} className="h-2.5 bg-amber-950/50" />
              <div className="flex justify-between text-xs text-muted-foreground font-rajdhani">
                <span>{format(new Date(subscription.started_at), "dd/MM/yyyy", { locale: ptBR })}</span>
                <span>{format(new Date(subscription.expires_at), "dd/MM/yyyy", { locale: ptBR })}</span>
              </div>
            </div>

            {/* Benefits Summary */}
            <div className="grid grid-cols-3 gap-3">
              {subscription.shop_plans?.cash_amount && subscription.shop_plans.cash_amount > 0 && (
                <div className="bg-amber-500/10 rounded-lg p-3 text-center border border-amber-500/15">
                  <Coins className="w-5 h-5 text-amber-400 mx-auto mb-1" />
                  <div className="text-lg font-black text-amber-400 font-orbitron">
                    {subscription.shop_plans.cash_amount.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-amber-300/70 font-rajdhani">Cash/mês</div>
                </div>
              )}
              {subscription.shop_plans?.crown_amount && subscription.shop_plans.crown_amount > 0 && (
                <div className="bg-purple-500/10 rounded-lg p-3 text-center border border-purple-500/15">
                  <Crown className="w-5 h-5 text-purple-400 mx-auto mb-1" />
                  <div className="text-lg font-black text-purple-400 font-orbitron">
                    {subscription.shop_plans.crown_amount.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-purple-300/70 font-rajdhani">Crown/mês</div>
                </div>
              )}
              {subscription.shop_plans?.gp_amount && subscription.shop_plans.gp_amount > 0 && (
                <div className="bg-cyan-500/10 rounded-lg p-3 text-center border border-cyan-500/15">
                  <Zap className="w-5 h-5 text-cyan-400 mx-auto mb-1" />
                  <div className="text-lg font-black text-cyan-400 font-orbitron">
                    {subscription.shop_plans.gp_amount.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-cyan-300/70 font-rajdhani">GP/mês</div>
                </div>
              )}
            </div>

            {/* Renew CTA if expiring soon */}
            {isExpiringSoon && (
              <Button
                onClick={() => navigate("/vip")}
                className="w-full gap-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-orbitron animate-pulse"
              >
                <CreditCard className="w-4 h-4" />
                Renovar Agora - Expira em {daysRemaining}d
              </Button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default VipSection;
