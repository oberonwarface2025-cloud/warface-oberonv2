import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useTheme } from "@/contexts/ThemeContext";
import { 
  Crown, AlertTriangle, Sword, 
  Shield, Users, Gift, Zap, Trophy
} from "lucide-react";

interface ShopPlan {
  id: string;
  name: string;
  cash_amount: number;
  crown_amount: number;
  gp_amount: number;
  price: number;
  activation_price?: number | null;
  description: string | null;
  is_active: boolean;
  order_index: number;
  has_permanent_weapons: boolean;
  weapon_count: number;
  temp_weapon_count?: number;
  renewal_weapon_count?: number;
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
  const isCombat = theme === "combat" || theme === "combat-v2";


  return (
    <div className="col-span-full max-w-2xl mx-auto">
      <div
        className={`group relative transition-all duration-500 animate-fade-in ${
          isOutOfStock ? "opacity-50 grayscale pointer-events-none" : ""
        }`}
      >
        {/* Outer glow effect */}
        {!isOutOfStock && (
          <div 
            className="absolute -inset-1 bg-gradient-to-r from-amber-400 via-yellow-500 to-orange-500 rounded-2xl opacity-40 group-hover:opacity-70 blur-xl transition-all duration-500"
          />
        )}

        {/* Main Card */}
        <div
          className={`relative overflow-hidden transition-all duration-500 ${
            isCombat ? "rounded-lg" : "rounded-2xl"
          } ring-2 ring-amber-500/50 group-hover:ring-amber-400 bg-gradient-to-br from-amber-950/90 via-card to-orange-950/50`}
        >
          {/* PATROCINADOR Banner */}
          <div className="bg-gradient-to-r from-amber-500 via-yellow-500 to-orange-500 text-black text-center py-2 font-black text-xs uppercase tracking-[0.2em] font-orbitron">
            <div className="flex items-center justify-center gap-2">
              <Crown className="w-4 h-4" />
              <span>⭐ PATROCINADOR VIP ⭐</span>
              <Crown className="w-4 h-4" />
            </div>
          </div>

          {/* Card Content */}
          <div className="p-5 space-y-4">
            {/* Header: Icon + Title */}
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-gradient-to-br from-amber-400 via-yellow-500 to-orange-500 rounded-xl shadow-lg">
                <Shield className="w-6 h-6 text-black" />
              </div>
              <div>
                <h3 className="text-xl font-black font-orbitron text-amber-400">
                  {plan.name}
                </h3>
                <p className="text-amber-200/60 text-xs font-rajdhani">
                  Assinatura Mensal VIP
                </p>
              </div>
            </div>

            {/* Pricing - Two values */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {plan.activation_price && plan.activation_price > 0 && (
                <div className="bg-gradient-to-br from-amber-500/20 to-orange-500/10 rounded-xl p-3 border border-amber-500/30">
                  <div className="text-[10px] text-amber-300/70 uppercase tracking-wider font-rajdhani mb-1">
                    Ativação (1ª compra)
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-xs text-amber-300 font-rajdhani">R$</span>
                    <span className="text-xl sm:text-2xl font-black font-orbitron text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-yellow-300">
                      {Number(plan.activation_price).toFixed(0)}
                    </span>
                  </div>
                </div>
              )}
              <div className="bg-gradient-to-br from-green-500/20 to-emerald-500/10 rounded-xl p-3 border border-green-500/30">
                <div className="text-[10px] text-green-300/70 uppercase tracking-wider font-rajdhani mb-1">
                  Mensalidade
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-xs text-green-300 font-rajdhani">R$</span>
                  <span className="text-xl sm:text-2xl font-black font-orbitron text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-300">
                    {Number(plan.price).toFixed(0)}
                  </span>
                  <span className="text-green-300/60 text-xs font-rajdhani">/mês</span>
                </div>
              </div>
            </div>

            {/* Currency Rewards - Compact */}
            <div className="flex flex-wrap gap-2">
              {plan.cash_amount > 0 && (
                <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30 gap-1.5 px-3 py-1">
                  <Zap className="w-3.5 h-3.5" />
                  {plan.cash_amount.toLocaleString()} Cash
                </Badge>
              )}
              {plan.crown_amount > 0 && (
                <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30 gap-1.5 px-3 py-1">
                  <Crown className="w-3.5 h-3.5" />
                  {plan.crown_amount.toLocaleString()} Crown
                </Badge>
              )}
              {plan.gp_amount > 0 && (
                <Badge className="bg-cyan-500/20 text-cyan-300 border-cyan-500/30 gap-1.5 px-3 py-1">
                  <Trophy className="w-3.5 h-3.5" />
                  {plan.gp_amount.toLocaleString()} GP
                </Badge>
              )}
              {plan.has_permanent_weapons && plan.weapon_count > 0 && (
                <Badge className="bg-orange-500/20 text-orange-300 border-orange-500/30 gap-1.5 px-3 py-1">
                  <Sword className="w-3.5 h-3.5" />
                  +{plan.weapon_count} Permanente{plan.weapon_count > 1 ? 's' : ''}
                </Badge>
              )}
              {plan.has_permanent_weapons && (plan.temp_weapon_count || 0) > 0 && (
                <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-500/30 gap-1.5 px-3 py-1">
                  <Sword className="w-3.5 h-3.5" />
                  +{plan.temp_weapon_count} Temporária{(plan.temp_weapon_count || 0) > 1 ? 's' : ''}
                </Badge>
              )}
              {plan.has_permanent_weapons && (plan.renewal_weapon_count || 0) > 0 && (
                <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 gap-1.5 px-3 py-1">
                  <Sword className="w-3.5 h-3.5" />
                  +{plan.renewal_weapon_count}/mês Renovação
                </Badge>
              )}
            </div>

            {/* Benefits - Show description as formatted text */}
            {plan.description && (
              <div className="bg-black/20 rounded-xl p-3 border border-amber-500/10">
                <div className="flex items-center gap-2 mb-2">
                  <Gift className="w-4 h-4 text-amber-400" />
                  <span className="text-sm font-bold font-orbitron text-amber-300">Benefícios</span>
                </div>
                <div className="max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
                  <pre className="whitespace-pre-wrap text-amber-100/80 font-rajdhani text-xs leading-relaxed font-sans">
                    {plan.description}
                  </pre>
                </div>
              </div>
            )}

            {/* VIP Notice */}
            <div className="flex items-center gap-2 text-amber-200/60 text-xs font-rajdhani">
              <Users className="w-4 h-4" />
              <span>Acesse /vip para gerenciar sua assinatura</span>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <Button
                className="flex-1 gap-2 h-11 text-sm font-bold bg-gradient-to-r from-amber-500 via-yellow-500 to-orange-500 hover:from-amber-400 hover:via-yellow-400 hover:to-orange-400 text-black font-orbitron uppercase tracking-wide shadow-[0_0_20px_rgba(245,158,11,0.3)] hover:shadow-[0_0_30px_rgba(245,158,11,0.5)] transition-all duration-300"
                onClick={onPurchase}
                disabled={purchasing || isOutOfStock}
              >
                {purchasing ? (
                  <>
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    Processando...
                  </>
                ) : isOutOfStock ? (
                  "Indisponível"
                ) : (
                  <>
                    <Crown className="w-4 h-4" />
                    Tornar-se Patrocinador
                  </>
                )}
              </Button>

              {isAdmin && !isOutOfStock && (
                <Button
                  className="gap-2 h-11 bg-orange-500/20 hover:bg-orange-500/30 text-orange-400 border border-orange-500/30"
                  variant="outline"
                  onClick={onTestPurchase}
                  disabled={purchasing}
                >
                  <AlertTriangle className="w-4 h-4" />
                  Teste
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
