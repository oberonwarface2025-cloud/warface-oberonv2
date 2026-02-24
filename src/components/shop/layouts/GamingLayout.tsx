import { ShopPlansGridProps } from "../ShopLayoutTypes";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Coins, Crown, Sword, QrCode, AlertTriangle, Star, Zap, Trophy, Flame, ShoppingBag } from "lucide-react";
import { GpIcon } from "@/components/icons/GpIcon";
import { SponsorPlanCard } from "../SponsorPlanCard";
import { VipPlanCard } from "../VipPlanCard";

const TIER_CONFIG = [
  { tier: "BRONZE", color: "from-amber-700 to-amber-900", border: "border-amber-700/50", text: "text-amber-600", icon: Coins, glow: "shadow-amber-900/30" },
  { tier: "PRATA", color: "from-slate-400 to-slate-600", border: "border-slate-400/50", text: "text-slate-400", icon: Trophy, glow: "shadow-slate-500/30" },
  { tier: "OURO", color: "from-yellow-400 to-amber-500", border: "border-yellow-400/50", text: "text-yellow-400", icon: Star, glow: "shadow-yellow-500/30" },
  { tier: "DIAMANTE", color: "from-cyan-400 to-blue-500", border: "border-cyan-400/50", text: "text-cyan-400", icon: Zap, glow: "shadow-cyan-500/30" },
  { tier: "LENDÁRIO", color: "from-red-500 to-orange-500", border: "border-red-500/50", text: "text-red-400", icon: Flame, glow: "shadow-red-500/30" },
];

const GamingLayout = ({
  plans,
  sponsorPlan,
  vipPlan,
  bestValuePlanId,
  availablePins,
  purchasing,
  isAdmin,
  onPurchase,
  onTestPurchase,
}: ShopPlansGridProps) => {
  return (
    <div className="space-y-12">
      {plans.length > 0 && (
        <>
          <div className="text-center space-y-3">
            <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-primary/10 border border-primary/20">
              <ShoppingBag className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-black font-orbitron tracking-wider">BATTLE PASS</h2>
            </div>
            <p className="text-sm text-muted-foreground font-rajdhani">Escolha seu tier e desbloqueie recompensas</p>
          </div>

          {/* Progress Track Visual */}
          <div className="relative max-w-6xl mx-auto">
            {/* Connection Line */}
            <div className="hidden lg:block absolute top-1/2 left-0 right-0 h-1 bg-gradient-to-r from-amber-700 via-yellow-400 via-cyan-400 to-red-500 opacity-20 rounded-full -translate-y-1/2 z-0" />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6 relative z-10">
              {plans.map((plan, index) => {
                const config = TIER_CONFIG[index % TIER_CONFIG.length];
                const stock = availablePins[plan.id] || 0;
                const isOut = stock === 0;
                const isBest = plan.id === bestValuePlanId;
                const TierIcon = config.icon;

                return (
                  <div
                    key={plan.id}
                    className={`group relative transition-all duration-500 hover:-translate-y-3 ${isOut ? 'opacity-40 grayscale' : ''}`}
                  >
                    {/* Tier Level Badge */}
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20">
                      <div className={`px-4 py-1 rounded-full bg-gradient-to-r ${config.color} text-white text-[10px] font-black font-orbitron tracking-widest uppercase shadow-lg ${config.glow}`}>
                        {config.tier}
                      </div>
                    </div>

                    {isBest && (
                      <div className="absolute -top-6 -right-2 z-20">
                        <div className="px-2 py-1 bg-primary text-primary-foreground text-[9px] font-bold rounded-md animate-bounce">
                          TOP
                        </div>
                      </div>
                    )}

                    {/* Card */}
                    <div className={`relative overflow-hidden rounded-2xl border-2 ${config.border} bg-card transition-all duration-300 group-hover:shadow-2xl ${config.glow}`}>
                      {/* Top Gradient */}
                      <div className={`h-2 bg-gradient-to-r ${config.color}`} />

                      {/* Decorative corner elements */}
                      <div className="absolute top-3 right-3 opacity-10 group-hover:opacity-25 transition-opacity">
                        <TierIcon className="w-20 h-20" />
                      </div>

                      <div className="relative p-5 pt-6 space-y-4">
                        {/* Icon */}
                        <div className="flex justify-center">
                          <div className={`p-3 rounded-xl bg-gradient-to-br ${config.color} shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                            <TierIcon className="w-7 h-7 text-white" />
                          </div>
                        </div>

                        {/* Name */}
                        <div className="text-center">
                          <h3 className="font-black font-orbitron text-base">{plan.name}</h3>
                        </div>

                        {/* Rewards */}
                        <div className="space-y-2 p-3 rounded-xl bg-black/20 border border-border/20">
                          <div className="flex items-center gap-2">
                            <Coins className="w-4 h-4 text-yellow-500 flex-shrink-0" />
                            <span className="text-lg font-black text-yellow-400 font-orbitron">{plan.cash_amount.toLocaleString()}</span>
                            <span className="text-[10px] text-muted-foreground">CASH</span>
                          </div>
                          {plan.crown_amount > 0 && (
                            <div className="flex items-center gap-2">
                              <Crown className="w-3.5 h-3.5 text-purple-400 flex-shrink-0" />
                              <span className="text-sm font-bold text-purple-400">+{plan.crown_amount.toLocaleString()}</span>
                            </div>
                          )}
                          {plan.gp_amount > 0 && (
                            <div className="flex items-center gap-2">
                              <GpIcon className="w-3.5 h-3.5 flex-shrink-0" />
                              <span className="text-sm font-bold text-cyan-400">+{plan.gp_amount.toLocaleString()}</span>
                            </div>
                          )}
                          {plan.has_permanent_weapons && (
                            <div className="flex items-center gap-2">
                              <Sword className="w-3.5 h-3.5 text-orange-400 flex-shrink-0" />
                              <span className="text-sm font-bold text-orange-400">+{plan.weapon_count} Arma{plan.weapon_count > 1 ? 's' : ''}</span>
                            </div>
                          )}
                        </div>

                        {/* Price */}
                        <div className="text-center py-2">
                          <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-rajdhani">Desbloquear</span>
                          <div className="flex items-baseline justify-center gap-0.5">
                            <span className="text-sm text-muted-foreground">R$</span>
                            <span className={`text-2xl font-black font-orbitron ${config.text}`}>
                              {Number(plan.price).toFixed(2).replace('.', ',')}
                            </span>
                          </div>
                        </div>

                        {/* CTA */}
                        <Button
                          className={`w-full gap-2 font-orbitron uppercase tracking-wider bg-gradient-to-r ${config.color} hover:opacity-90 text-white border-0`}
                          onClick={() => onPurchase(plan)}
                          disabled={purchasing === plan.id || isOut}
                        >
                          <QrCode className="w-4 h-4" /> {isOut ? 'BLOQUEADO' : 'DESBLOQUEAR'}
                        </Button>
                        {isAdmin && !isOut && (
                          <Button variant="outline" size="sm" className="w-full gap-1 text-orange-400 border-orange-500/30 text-[10px]" onClick={() => onTestPurchase(plan)}>
                            <AlertTriangle className="w-3 h-3" /> Teste
                          </Button>
                        )}
                        {isAdmin && (
                          <div className="flex items-center justify-center gap-1 mt-1">
                            <div className={`w-1.5 h-1.5 rounded-full ${stock > 5 ? "bg-green-500" : stock > 0 ? "bg-yellow-500" : "bg-red-500"}`} />
                            <span className="text-[10px] text-muted-foreground">{stock > 0 ? `${stock}` : "0"}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Sponsor & VIP */}
      {(sponsorPlan || vipPlan) && (
        <>
          <div className="flex items-center gap-4">
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-amber-500/30 to-transparent" />
            <span className="text-xs font-orbitron tracking-widest uppercase text-amber-500/50 flex items-center gap-2">
              <Star className="w-4 h-4" /> Exclusivo <Star className="w-4 h-4" />
            </span>
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-amber-500/30 to-transparent" />
          </div>
          <div className={`grid gap-6 ${sponsorPlan && vipPlan ? 'grid-cols-1 lg:grid-cols-2 max-w-5xl' : 'max-w-2xl'} mx-auto`}>
            {vipPlan && (
              <VipPlanCard plan={vipPlan} isOutOfStock={false} purchasing={purchasing === vipPlan.id} isAdmin={isAdmin} onPurchase={() => onPurchase(vipPlan)} onTestPurchase={() => onTestPurchase(vipPlan)} />
            )}
            {sponsorPlan && (
              <SponsorPlanCard plan={sponsorPlan} isOutOfStock={false} purchasing={purchasing === sponsorPlan.id} isAdmin={isAdmin} onPurchase={() => onPurchase(sponsorPlan)} onTestPurchase={() => onTestPurchase(sponsorPlan)} />
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default GamingLayout;
