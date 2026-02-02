import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useTheme } from "@/contexts/ThemeContext";
import { 
  Crown, Star, QrCode, AlertTriangle, Sword, 
  Sparkles, Shield, Users, Gift, Zap, Trophy,
  Calendar, Infinity
} from "lucide-react";

interface ShopPlan {
  id: string;
  name: string;
  cash_amount: number;
  crown_amount: number;
  gp_amount: number;
  price: number;
  description: string | null;
  is_active: boolean;
  order_index: number;
  has_permanent_weapons: boolean;
  weapon_count: number;
  plan_type?: string;
}

interface SponsorPlanCardProps {
  plan: ShopPlan;
  isOutOfStock: boolean;
  purchasing: boolean;
  isAdmin: boolean;
  onPurchase: () => void;
  onTestPurchase: () => void;
}

export const SponsorPlanCard = ({
  plan,
  isOutOfStock,
  purchasing,
  isAdmin,
  onPurchase,
  onTestPurchase,
}: SponsorPlanCardProps) => {
  const { theme } = useTheme();
  const isCombat = theme === "combat";
  const isFuturista = theme === "futurista";

  // Parse description for benefits
  const benefits = plan.description?.split('\n').filter(line => line.trim()) || [];

  return (
    <div className="col-span-full">
      <div
        className={`group relative transition-all duration-500 animate-fade-in ${
          isOutOfStock ? "opacity-50 grayscale pointer-events-none" : ""
        }`}
      >
        {/* Outer glow effect - Premium gold gradient */}
        {!isOutOfStock && (
          <div 
            className="absolute -inset-2 bg-gradient-to-r from-amber-400 via-yellow-500 to-orange-500 rounded-3xl opacity-50 group-hover:opacity-100 blur-2xl transition-all duration-500 animate-pulse"
          />
        )}

        {/* Main Card */}
        <div
          className={`relative overflow-hidden transition-all duration-500 ${
            isCombat ? "rounded-lg" : "rounded-3xl"
          } ring-2 ring-amber-500/50 group-hover:ring-amber-400`}
        >
          {/* Background with premium gradient */}
          <div className="absolute inset-0 bg-gradient-to-br from-amber-950/90 via-card to-orange-950/50" />
          <div className="absolute inset-0 bg-[url('/placeholder.svg')] opacity-5" />
          
          {/* Animated particles */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            {[...Array(8)].map((_, i) => (
              <Sparkles 
                key={i}
                className="absolute text-amber-400/30 animate-pulse"
                style={{
                  top: `${Math.random() * 100}%`,
                  left: `${Math.random() * 100}%`,
                  animationDelay: `${i * 0.3}s`,
                  width: `${12 + Math.random() * 8}px`
                }}
              />
            ))}
          </div>

          {/* PATROCINADOR Banner */}
          <div className="absolute top-0 left-0 right-0 z-10">
            <div className="bg-gradient-to-r from-amber-500 via-yellow-500 to-orange-500 text-black text-center py-3 font-black text-sm uppercase tracking-[0.3em] font-orbitron shadow-[0_4px_30px_rgba(245,158,11,0.5)]">
              <div className="flex items-center justify-center gap-3">
                <Crown className="w-5 h-5" />
                <span>⭐ PATROCINADOR VIP ⭐</span>
                <Crown className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Card Content - Two Column Layout */}
          <div className="relative pt-16 p-8">
            <div className="grid md:grid-cols-2 gap-8">
              {/* Left Column - Main Info */}
              <div className="space-y-6">
                {/* Icon & Title */}
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl blur-lg opacity-75" />
                    <div className="relative p-4 bg-gradient-to-br from-amber-400 via-yellow-500 to-orange-500 rounded-2xl shadow-2xl">
                      <Shield className="w-10 h-10 text-black" />
                    </div>
                  </div>
                  <div>
                    <h3 className="text-3xl font-black font-orbitron text-amber-400 tracking-wide">
                      {plan.name}
                    </h3>
                    <p className="text-amber-200/70 font-rajdhani flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      Assinatura Mensal
                    </p>
                  </div>
                </div>

                {/* Price Section */}
                <div className="bg-black/30 rounded-2xl p-6 border border-amber-500/20">
                  <div className="text-xs text-amber-300/70 mb-1 font-rajdhani uppercase tracking-wider">
                    Mensalidade
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl text-amber-300 font-rajdhani">R$</span>
                    <span className="text-5xl font-black font-orbitron text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-yellow-300">
                      {Number(plan.price).toFixed(2).replace('.', ',')}
                    </span>
                    <span className="text-amber-300/70 font-rajdhani">/mês</span>
                  </div>
                  <div className="flex items-center gap-2 mt-2 text-amber-200/60 text-sm font-rajdhani">
                    <Infinity className="w-4 h-4" />
                    Renovação automática mensal
                  </div>
                </div>

                {/* Currency Rewards */}
                <div className="grid grid-cols-3 gap-3">
                  {plan.cash_amount > 0 && (
                    <div className="bg-amber-500/10 rounded-xl p-3 border border-amber-500/20 text-center">
                      <div className="text-2xl font-black text-amber-400 font-orbitron">
                        {plan.cash_amount.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-amber-300/70 uppercase tracking-wider font-rajdhani">
                        Cash/mês
                      </div>
                    </div>
                  )}
                  {plan.crown_amount > 0 && (
                    <div className="bg-purple-500/10 rounded-xl p-3 border border-purple-500/20 text-center">
                      <div className="text-2xl font-black text-purple-400 font-orbitron">
                        {plan.crown_amount.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-purple-300/70 uppercase tracking-wider font-rajdhani">
                        Crown/mês
                      </div>
                    </div>
                  )}
                  {plan.gp_amount > 0 && (
                    <div className="bg-cyan-500/10 rounded-xl p-3 border border-cyan-500/20 text-center">
                      <div className="text-2xl font-black text-cyan-400 font-orbitron">
                        {plan.gp_amount.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-cyan-300/70 uppercase tracking-wider font-rajdhani">
                        GP/mês
                      </div>
                    </div>
                  )}
                </div>

                {/* Weapons Badge */}
                {plan.has_permanent_weapons && (
                  <Badge 
                    className="w-full justify-center bg-orange-500/20 text-orange-300 border-orange-500/30 gap-2 py-3 px-4 font-rajdhani text-base"
                  >
                    <Sword className="w-5 h-5" />
                    +{plan.weapon_count} Arma{plan.weapon_count > 1 ? 's' : ''} Permanente{plan.weapon_count > 1 ? 's' : ''} por Mês
                  </Badge>
                )}
              </div>

              {/* Right Column - Benefits */}
              <div className="space-y-4">
                <h4 className="text-lg font-bold font-orbitron text-amber-300 flex items-center gap-2">
                  <Gift className="w-5 h-5" />
                  Benefícios Exclusivos
                </h4>
                
                <div className="space-y-2 max-h-[280px] overflow-y-auto pr-2 custom-scrollbar">
                  {benefits.length > 0 ? benefits.map((benefit, idx) => (
                    <div 
                      key={idx}
                      className="flex items-start gap-3 bg-black/20 rounded-lg p-3 border border-amber-500/10 group/item hover:border-amber-500/30 transition-colors"
                    >
                      <Star className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
                      <span className="text-amber-100/90 font-rajdhani text-sm leading-relaxed">
                        {benefit.replace(/^[-•*]\s*/, '')}
                      </span>
                    </div>
                  )) : (
                    <>
                      <div className="flex items-start gap-3 bg-black/20 rounded-lg p-3 border border-amber-500/10">
                        <Star className="w-4 h-4 text-amber-400 mt-0.5" />
                        <span className="text-amber-100/90 font-rajdhani text-sm">Acesso à área VIP exclusiva</span>
                      </div>
                      <div className="flex items-start gap-3 bg-black/20 rounded-lg p-3 border border-amber-500/10">
                        <Star className="w-4 h-4 text-amber-400 mt-0.5" />
                        <span className="text-amber-100/90 font-rajdhani text-sm">PINs liberados todo mês automaticamente</span>
                      </div>
                      <div className="flex items-start gap-3 bg-black/20 rounded-lg p-3 border border-amber-500/10">
                        <Star className="w-4 h-4 text-amber-400 mt-0.5" />
                        <span className="text-amber-100/90 font-rajdhani text-sm">Prioridade no suporte</span>
                      </div>
                    </>
                  )}
                </div>

                {/* VIP Access Notice */}
                <div className="bg-gradient-to-r from-amber-500/20 to-orange-500/20 rounded-xl p-4 border border-amber-500/30">
                  <div className="flex items-center gap-3">
                    <Users className="w-6 h-6 text-amber-400" />
                    <div>
                      <p className="text-amber-200 font-rajdhani font-bold">Área VIP Exclusiva</p>
                      <p className="text-amber-300/60 text-xs font-rajdhani">
                        Acesse /vip para gerenciar sua assinatura
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-8 flex flex-col sm:flex-row gap-4">
              <Button
                className="flex-1 gap-3 h-14 text-lg font-bold bg-gradient-to-r from-amber-500 via-yellow-500 to-orange-500 hover:from-amber-400 hover:via-yellow-400 hover:to-orange-400 text-black font-orbitron uppercase tracking-wider shadow-[0_0_30px_rgba(245,158,11,0.4)] hover:shadow-[0_0_50px_rgba(245,158,11,0.6)] transition-all duration-300"
                onClick={onPurchase}
                disabled={purchasing || isOutOfStock}
              >
                {purchasing ? (
                  <>
                    <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    Processando...
                  </>
                ) : isOutOfStock ? (
                  "Indisponível"
                ) : (
                  <>
                    <Crown className="w-6 h-6" />
                    Tornar-se Patrocinador
                  </>
                )}
              </Button>

              {isAdmin && !isOutOfStock && (
                <Button
                  className="gap-2 h-14 bg-orange-500/20 hover:bg-orange-500/30 text-orange-400 border border-orange-500/30"
                  variant="outline"
                  onClick={onTestPurchase}
                  disabled={purchasing}
                >
                  <AlertTriangle className="w-5 h-5" />
                  Teste Admin
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
