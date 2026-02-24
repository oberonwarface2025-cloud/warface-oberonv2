import { ShopPlansGridProps } from "../ShopLayoutTypes";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Coins, Crown, Sword, Shield, Crosshair, QrCode, AlertTriangle, Target } from "lucide-react";
import { GpIcon } from "@/components/icons/GpIcon";
import { SponsorPlanCard } from "../SponsorPlanCard";
import { VipPlanCard } from "../VipPlanCard";

const MilitaryLayout = ({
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
  const ranks = ["RECRUTA", "SOLDADO", "SARGENTO", "TENENTE", "CAPITÃO", "MAJOR", "CORONEL", "GENERAL"];

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-3 px-6 py-3 bg-olive-900/50 border-2 border-dashed border-green-800/60 rounded-none">
          <Shield className="w-5 h-5 text-green-500" />
          <h2 className="text-lg font-black font-orbitron tracking-[0.4em] text-green-400 uppercase">Arsenal de Cash</h2>
          <Shield className="w-5 h-5 text-green-500" />
        </div>
      </div>

      {/* Military grid */}
      <div className="space-y-4">
        {plans.map((plan, index) => {
          const stock = availablePins[plan.id] || 0;
          const isOut = stock === 0;
          const isBest = plan.id === bestValuePlanId;
          const rank = ranks[index % ranks.length];

          return (
            <div
              key={plan.id}
              className={`group relative ${isOut ? "opacity-40 grayscale pointer-events-none" : ""}`}
            >
              <div className={`relative overflow-hidden border-l-4 ${isBest ? "border-l-yellow-500 bg-yellow-500/5" : "border-l-green-700 bg-card/80"} backdrop-blur-sm border border-green-900/30 hover:border-green-700/50 transition-all duration-300 hover:bg-card`}>
                {/* Tactical overlay */}
                <div className="absolute inset-0 pointer-events-none opacity-[0.02] bg-[repeating-linear-gradient(45deg,transparent,transparent_10px,rgba(34,197,94,0.1)_10px,rgba(34,197,94,0.1)_11px)]" />

                <div className="relative flex items-center gap-4 md:gap-8 p-4 md:p-6">
                  {/* Rank badge */}
                  <div className="hidden md:flex flex-col items-center gap-1 min-w-[80px]">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${isBest ? "bg-yellow-500/20 border-2 border-yellow-500/50" : "bg-green-900/30 border-2 border-green-700/40"}`}>
                      <Target className={`w-6 h-6 ${isBest ? "text-yellow-400" : "text-green-500"}`} />
                    </div>
                    <span className={`text-[9px] font-orbitron tracking-widest ${isBest ? "text-yellow-400" : "text-green-600"}`}>{rank}</span>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-lg font-black font-orbitron truncate">{plan.name}</h3>
                      {isBest && (
                        <Badge className="bg-yellow-500 text-black border-0 text-[10px] shrink-0">
                          ★ DESTAQUE
                        </Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="flex items-center gap-1 text-yellow-400 font-bold font-rajdhani">
                        <Coins className="w-4 h-4" /> {plan.cash_amount.toLocaleString()} Cash
                      </span>
                      {plan.crown_amount > 0 && (
                        <span className="flex items-center gap-1 text-purple-400 text-sm font-bold font-rajdhani">
                          <Crown className="w-3.5 h-3.5" /> +{plan.crown_amount.toLocaleString()}
                        </span>
                      )}
                      {plan.gp_amount > 0 && (
                        <span className="flex items-center gap-1 text-cyan-400 text-sm font-bold font-rajdhani">
                          <GpIcon className="w-3.5 h-3.5" /> +{plan.gp_amount.toLocaleString()}
                        </span>
                      )}
                      {plan.has_permanent_weapons && (
                        <Badge variant="outline" className="bg-orange-500/10 text-orange-400 border-orange-500/30 gap-1 text-xs">
                          <Sword className="w-3 h-3" /> +{plan.weapon_count} Arma{plan.weapon_count > 1 ? "s" : ""}
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Price + CTA */}
                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-rajdhani">Preço</div>
                      <div className="text-2xl font-black font-orbitron">
                        <span className="text-sm text-muted-foreground">R$</span>
                        {Number(plan.price).toFixed(2).replace(".", ",")}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <Button
                        className={`gap-2 font-orbitron tracking-wider ${isBest ? "bg-yellow-500 hover:bg-yellow-400 text-black" : ""}`}
                        onClick={() => onPurchase(plan)}
                        disabled={purchasing === plan.id || isOut}
                      >
                        <Crosshair className="w-4 h-4" />
                        {isOut ? "ESGOTADO" : "ADQUIRIR"}
                      </Button>
                      {isAdmin && !isOut && (
                        <Button variant="outline" size="sm" className="gap-1 text-orange-400 border-orange-500/30 text-[10px]" onClick={() => onTestPurchase(plan)}>
                          <AlertTriangle className="w-3 h-3" /> Teste
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

                {isAdmin && (
                  <div className="absolute top-2 right-2 flex items-center gap-1">
                    <div className={`w-2 h-2 rounded-full ${stock > 5 ? "bg-green-500" : stock > 0 ? "bg-yellow-500" : "bg-red-500"}`} />
                    <span className="text-[9px] text-muted-foreground">{stock}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Sponsor & VIP */}
      {(sponsorPlan || vipPlan) && (
        <>
          <div className="flex items-center gap-4">
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-green-700/30 to-transparent" />
            <span className="text-xs font-orbitron tracking-widest uppercase text-green-600/50 flex items-center gap-2">
              <Shield className="w-4 h-4" /> Operação Especial <Shield className="w-4 h-4" />
            </span>
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-green-700/30 to-transparent" />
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

export default MilitaryLayout;
