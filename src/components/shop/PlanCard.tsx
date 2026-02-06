import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useTheme } from "@/contexts/ThemeContext";
import { 
  Coins, Crown, Star, QrCode, AlertTriangle, Sword, 
  Zap, Flame, Trophy, Diamond, Sparkles
} from "lucide-react";
import { GpIcon } from "@/components/icons/GpIcon";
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
  has_cashback?: boolean;
}

interface PlanCardProps {
  plan: ShopPlan;
  index: number;
  isBestValue: boolean;
  isOutOfStock: boolean;
  purchasing: boolean;
  isAdmin: boolean;
  onPurchase: () => void;
  onTestPurchase: () => void;
}

const PLAN_ICONS = [Coins, Crown, Crown, Trophy, Flame];
const PLAN_GRADIENTS = [
  { from: "from-amber-400", via: "via-yellow-500", to: "to-orange-500" },
  { from: "from-cyan-400", via: "via-blue-500", to: "to-indigo-500" },
  { from: "from-purple-400", via: "via-fuchsia-500", to: "to-pink-500" },
  { from: "from-emerald-400", via: "via-green-500", to: "to-teal-500" },
  { from: "from-red-400", via: "via-rose-500", to: "to-pink-500" },
];

export const PlanCard = ({
  plan,
  index,
  isBestValue,
  isOutOfStock,
  purchasing,
  isAdmin,
  onPurchase,
  onTestPurchase,
}: PlanCardProps) => {
  const { theme } = useTheme();
  const isCombat = theme === "combat";
  const isFuturista = theme === "futurista";

  const Icon = PLAN_ICONS[index % PLAN_ICONS.length];
  const gradient = PLAN_GRADIENTS[index % PLAN_GRADIENTS.length];

  return (
    <div
      className={`group relative transition-all duration-500 animate-fade-in ${
        isOutOfStock ? "opacity-50 grayscale pointer-events-none" : ""
      }`}
      style={{ animationDelay: `${index * 100}ms` }}
    >
      {/* Outer glow effect */}
      {!isOutOfStock && (
        <div 
          className={`absolute -inset-1 bg-gradient-to-r ${gradient.from} ${gradient.via} ${gradient.to} rounded-2xl opacity-0 group-hover:opacity-75 blur-xl transition-all duration-500`}
        />
      )}

      {/* Main Card */}
      <div
        className={`relative h-full overflow-hidden transition-all duration-500 group-hover:-translate-y-2 ${
          isCombat ? "rounded-lg" : "rounded-2xl"
        } ${
          isBestValue
            ? "ring-2 ring-primary ring-offset-2 ring-offset-background"
            : "ring-1 ring-border/50 group-hover:ring-primary/50"
        }`}
      >
        {/* Background layers */}
        <div className="absolute inset-0 bg-gradient-to-b from-card via-card to-background" />
        <div className={`absolute inset-0 bg-gradient-to-br ${gradient.from}/5 ${gradient.to}/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
        
        {/* Animated scan line for combat theme */}
        {isCombat && !isOutOfStock && (
          <div className="absolute inset-0 overflow-hidden opacity-0 group-hover:opacity-100 pointer-events-none">
            <div className="absolute w-full h-0.5 bg-gradient-to-r from-transparent via-primary to-transparent animate-[scan-down_2s_linear_infinite]" />
          </div>
        )}

        {/* Corner accents */}
        {!isOutOfStock && (
          <>
            <div className={`absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 ${isBestValue ? "border-primary" : "border-transparent group-hover:border-primary/50"} transition-colors duration-300 ${isCombat ? "" : "rounded-tl-2xl"}`} />
            <div className={`absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 ${isBestValue ? "border-primary" : "border-transparent group-hover:border-primary/50"} transition-colors duration-300 ${isCombat ? "" : "rounded-tr-2xl"}`} />
            <div className={`absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 ${isBestValue ? "border-primary" : "border-transparent group-hover:border-primary/50"} transition-colors duration-300 ${isCombat ? "" : "rounded-bl-2xl"}`} />
            <div className={`absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 ${isBestValue ? "border-primary" : "border-transparent group-hover:border-primary/50"} transition-colors duration-300 ${isCombat ? "" : "rounded-br-2xl"}`} />
          </>
        )}

        {/* Best Value Banner */}
        {isBestValue && !isOutOfStock && (
          <div className="absolute top-0 left-0 right-0 z-10">
            <div className={`bg-gradient-to-r from-primary via-primary to-primary/80 text-primary-foreground text-center py-2.5 font-bold text-xs uppercase tracking-widest font-rajdhani ${
              isFuturista ? "shadow-[0_4px_20px_hsl(var(--primary)/0.5)]" : ""
            }`}>
              <div className="flex items-center justify-center gap-2">
                <Diamond className="w-3.5 h-3.5 animate-pulse" />
                <span>Mais Vendido</span>
                <Diamond className="w-3.5 h-3.5 animate-pulse" />
              </div>
            </div>
          </div>
        )}

        {/* Out of Stock Banner */}
        {isOutOfStock && (
          <div className="absolute top-0 left-0 right-0 z-10 bg-destructive text-destructive-foreground text-center py-2.5 font-bold text-xs uppercase tracking-widest font-rajdhani">
            Esgotado
          </div>
        )}

        {/* Card Content */}
        <div className={`relative p-6 ${isBestValue || isOutOfStock ? "pt-14" : ""}`}>
          {/* Icon Header */}
          <div className="flex justify-center mb-5">
            <div className="relative">
              {/* Icon glow */}
              <div className={`absolute inset-0 bg-gradient-to-br ${gradient.from} ${gradient.to} rounded-2xl blur-lg opacity-50 group-hover:opacity-100 transition-opacity duration-300 scale-110`} />
              
              {/* Icon container */}
              <div className={`relative p-4 bg-gradient-to-br ${gradient.from} ${gradient.via} ${gradient.to} rounded-2xl shadow-lg transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3`}>
                <Icon className="w-8 h-8 text-white drop-shadow-lg" />
              </div>

              {/* Floating sparkles */}
              {!isOutOfStock && (
                <>
                  <Sparkles className="absolute -top-1 -right-1 w-4 h-4 text-yellow-400 opacity-0 group-hover:opacity-100 animate-pulse transition-opacity" />
                  <Zap className="absolute -bottom-1 -left-1 w-3 h-3 text-primary opacity-0 group-hover:opacity-100 transition-opacity delay-100" />
                </>
              )}
            </div>
          </div>

          {/* Plan Name */}
          <div className="text-center mb-4">
            <h3 className="text-xl font-black font-orbitron tracking-wide mb-1.5 group-hover:text-primary transition-colors duration-300">
              {plan.name}
            </h3>
            {plan.description && (
              <p className="text-sm text-muted-foreground line-clamp-2 font-rajdhani leading-relaxed">
                {plan.description}
              </p>
            )}
          </div>

          {/* Currency Display */}
          <div className="relative mb-5">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/5 to-transparent rounded-xl" />
            
            {/* Main Cash Display */}
            <div className="relative py-5 px-3 border border-border/30 rounded-xl bg-card/50 backdrop-blur-sm group-hover:border-primary/30 transition-colors">
              <div className="flex items-center justify-center gap-3">
                <div className="relative">
                  <Coins className="w-8 h-8 text-yellow-500 drop-shadow-[0_0_8px_rgba(234,179,8,0.5)]" />
                  <div className="absolute inset-0 animate-ping opacity-30">
                    <Coins className="w-8 h-8 text-yellow-500" />
                  </div>
                </div>
                <div className="text-center">
                  <span className="text-3xl font-black bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500 bg-clip-text text-transparent font-orbitron tracking-wider">
                    {plan.cash_amount.toLocaleString()}
                  </span>
                  <div className="text-[10px] text-muted-foreground uppercase tracking-[0.2em] font-rajdhani">
                    WarCash
                  </div>
                </div>
              </div>

              {/* Crown & GP Row */}
              {(plan.crown_amount > 0 || plan.gp_amount > 0) && (
                <div className="flex justify-center gap-6 mt-3 pt-3 border-t border-border/30">
                  {plan.crown_amount > 0 && (
                    <div className="flex items-center gap-1.5">
                      <Crown className="w-4 h-4 text-purple-400" />
                      <span className="text-sm font-bold text-purple-400 font-rajdhani">
                        +{plan.crown_amount.toLocaleString()}
                      </span>
                    </div>
                  )}
                  {plan.gp_amount > 0 && (
                    <div className="flex items-center gap-1.5">
                      <GpIcon className="w-4 h-4" />
                      <span className="text-sm font-bold text-cyan-400 font-rajdhani">
                        +{plan.gp_amount.toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Weapons Badge */}
          {plan.has_permanent_weapons && (
            <div className="flex justify-center mb-3">
              <Badge 
                variant="outline" 
                className="bg-orange-500/10 text-orange-400 border-orange-500/30 gap-1.5 py-1.5 px-3 font-rajdhani text-sm group-hover:bg-orange-500/20 group-hover:border-orange-500/50 transition-colors"
              >
                <Sword className="w-3.5 h-3.5" />
                +{plan.weapon_count} Arma{plan.weapon_count > 1 ? 's' : ''} Permanente{plan.weapon_count > 1 ? 's' : ''}
              </Badge>
            </div>
          )}

          {/* Cashback Badge */}
          {plan.has_cashback && (
            <div className="flex justify-center mb-5">
              <Badge 
                className="bg-green-500/20 text-green-400 border-green-500/30 gap-1.5 py-1.5 px-3 font-rajdhani text-sm group-hover:bg-green-500/30 group-hover:border-green-500/50 transition-colors animate-pulse"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Cashback 2x a cada 5 compras!
              </Badge>
            </div>
          )}

          {/* Price Section */}
          <div className={`text-center mb-5 py-4 rounded-xl ${
            isCombat 
              ? "bg-background/80 border border-primary/20" 
              : "bg-muted/30"
          }`}>
            <div className="text-xs text-muted-foreground mb-1 font-rajdhani uppercase tracking-wider">
              Por apenas
            </div>
            <div className="flex items-baseline justify-center gap-1">
              <span className="text-lg text-muted-foreground font-rajdhani">R$</span>
              <span className={`text-4xl font-black font-orbitron tracking-tight ${
                isFuturista || isCombat ? "text-primary" : "text-foreground"
              }`}>
                {Number(plan.price).toFixed(2).replace('.', ',')}
              </span>
            </div>
          </div>

          {/* Purchase Button */}
          <Button
            className={`w-full gap-2 h-12 text-sm font-bold transition-all duration-300 font-rajdhani uppercase tracking-wider ${
              isBestValue && !isOutOfStock
                ? isFuturista
                  ? "bg-primary hover:bg-primary/90 shadow-[0_0_20px_hsl(var(--primary)/0.4)] hover:shadow-[0_0_30px_hsl(var(--primary)/0.6)]"
                  : isCombat
                    ? "bg-primary hover:bg-primary/90 shadow-[0_0_25px_hsl(var(--primary)/0.5)] hover:shadow-[0_0_35px_hsl(var(--primary)/0.7)]"
                    : "bg-primary hover:bg-primary/90 shadow-lg"
                : "hover:bg-primary hover:text-primary-foreground"
            }`}
            variant={isBestValue && !isOutOfStock ? "default" : "outline"}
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
                <QrCode className="w-5 h-5" />
                Comprar com PIX
              </>
            )}
          </Button>

          {/* Admin Test Button */}
          {isAdmin && !isOutOfStock && (
            <Button
              className="w-full gap-2 h-9 mt-2 bg-orange-500/20 hover:bg-orange-500/30 text-orange-400 border border-orange-500/30 text-xs"
              variant="outline"
              onClick={onTestPurchase}
              disabled={purchasing}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Teste Admin
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
