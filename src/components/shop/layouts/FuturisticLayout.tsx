import { ShopPlansGridProps } from "../ShopLayoutTypes";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Coins, Crown, Sword, Hexagon, QrCode, AlertTriangle, Sparkles, Zap } from "lucide-react";
import { GpIcon } from "@/components/icons/GpIcon";
import { SponsorPlanCard } from "../SponsorPlanCard";
import { VipPlanCard } from "../VipPlanCard";

const FuturisticLayout = ({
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
      {/* Header */}
      <div className="text-center space-y-3">
        <div className="relative inline-block">
          <div className="absolute -inset-4 bg-gradient-to-r from-blue-500/20 via-indigo-500/20 to-violet-500/20 rounded-full blur-2xl" />
          <div className="relative flex items-center gap-3 px-8 py-3">
            <Hexagon className="w-5 h-5 text-blue-400" />
            <h2 className="text-xl font-black font-orbitron tracking-[0.3em] bg-gradient-to-r from-blue-300 via-indigo-300 to-violet-300 bg-clip-text text-transparent uppercase">
              Quantum Store
            </h2>
            <Hexagon className="w-5 h-5 text-violet-400" />
          </div>
        </div>
      </div>

      {/* Futuristic hex grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {plans.map((plan, index) => {
          const stock = availablePins[plan.id] || 0;
          const isOut = stock === 0;
          const isBest = plan.id === bestValuePlanId;

          return (
            <div
              key={plan.id}
              className={`group relative ${isOut ? "opacity-40 grayscale pointer-events-none" : ""}`}
            >
              {/* Holographic border effect */}
              {!isOut && (
                <div className={`absolute -inset-[1px] rounded-2xl bg-gradient-to-br ${
                  isBest 
                    ? "from-blue-500/60 via-violet-500/40 to-blue-500/60 opacity-100" 
                    : "from-blue-500/20 via-transparent to-violet-500/20 opacity-0 group-hover:opacity-100"
                } transition-opacity duration-500`} />
              )}

              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-indigo-950/80 backdrop-blur-2xl transition-all duration-500 group-hover:-translate-y-2">
                {/* Holographic shimmer */}
                <div className="absolute inset-0 pointer-events-none overflow-hidden">
                  <div className="absolute -inset-full bg-gradient-to-r from-transparent via-white/[0.03] to-transparent rotate-12 translate-x-full group-hover:translate-x-[-100%] transition-transform duration-[1500ms]" />
                </div>

                {/* Corner brackets */}
                <div className="absolute top-0 left-0 w-6 h-6 border-t border-l border-blue-500/50 rounded-tl-lg" />
                <div className="absolute top-0 right-0 w-6 h-6 border-t border-r border-violet-500/50 rounded-tr-lg" />
                <div className="absolute bottom-0 left-0 w-6 h-6 border-b border-l border-violet-500/50 rounded-bl-lg" />
                <div className="absolute bottom-0 right-0 w-6 h-6 border-b border-r border-blue-500/50 rounded-br-lg" />

                {isBest && (
                  <div className="bg-gradient-to-r from-blue-600 via-indigo-500 to-violet-600 text-white text-center py-2 font-orbitron text-[10px] tracking-[0.3em] uppercase">
                    <div className="flex items-center justify-center gap-2">
                      <Zap className="w-3 h-3" /> Quantum Best <Zap className="w-3 h-3" />
                    </div>
                  </div>
                )}

                <div className={`p-7 space-y-5 ${isBest ? "" : "pt-8"}`}>
                  {/* Name */}
                  <div className="text-center">
                    <h3 className="text-xl font-black font-orbitron tracking-wider bg-gradient-to-r from-blue-200 to-violet-200 bg-clip-text text-transparent">
                      {plan.name}
                    </h3>
                    {plan.description && (
                      <p className="text-xs text-blue-300/30 mt-1 font-rajdhani">{plan.description}</p>
                    )}
                  </div>

                  {/* Holographic data display */}
                  <div className="relative p-5 rounded-xl bg-gradient-to-br from-blue-500/5 to-violet-500/5 border border-blue-500/10 group-hover:border-blue-500/25 transition-colors">
                    {/* Scan line effect */}
                    <div className="absolute inset-0 overflow-hidden rounded-xl pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="absolute w-full h-[1px] bg-gradient-to-r from-transparent via-blue-400/30 to-transparent animate-[scan-down_3s_linear_infinite]" />
                    </div>

                    <div className="flex items-center justify-center gap-3 mb-3">
                      <Coins className="w-7 h-7 text-amber-400 drop-shadow-[0_0_15px_rgba(251,191,36,0.4)]" />
                      <span className="text-4xl font-black font-orbitron bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-400 bg-clip-text text-transparent">
                        {plan.cash_amount.toLocaleString()}
                      </span>
                    </div>

                    <div className="flex justify-center gap-4">
                      {plan.crown_amount > 0 && (
                        <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20">
                          <Crown className="w-3 h-3 text-purple-400" />
                          <span className="text-xs text-purple-300 font-bold">+{plan.crown_amount.toLocaleString()}</span>
                        </div>
                      )}
                      {plan.gp_amount > 0 && (
                        <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20">
                          <GpIcon className="w-3 h-3" />
                          <span className="text-xs text-cyan-300 font-bold">+{plan.gp_amount.toLocaleString()}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {plan.has_permanent_weapons && (
                    <div className="flex justify-center">
                      <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-orange-500/5 border border-orange-500/20">
                        <Sword className="w-3.5 h-3.5 text-orange-400" />
                        <span className="text-xs text-orange-300 font-rajdhani font-bold">+{plan.weapon_count} Arma{plan.weapon_count > 1 ? "s" : ""}</span>
                      </div>
                    </div>
                  )}

                  {/* Price */}
                  <div className="text-center py-3">
                    <div className="text-[10px] text-blue-400/30 uppercase tracking-[0.3em] font-rajdhani mb-1">Valor</div>
                    <div className="text-3xl font-black font-orbitron text-white">
                      <span className="text-sm text-blue-400/50">R$</span>
                      {Number(plan.price).toFixed(2).replace(".", ",")}
                    </div>
                  </div>

                  {/* CTA */}
                  <Button
                    className={`w-full gap-2 h-12 font-orbitron tracking-widest ${
                      isBest
                        ? "bg-gradient-to-r from-blue-600 via-indigo-500 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white shadow-lg shadow-indigo-500/30"
                        : "bg-blue-950/50 hover:bg-blue-900/50 text-blue-200 border border-blue-500/20 hover:border-blue-500/40"
                    }`}
                    onClick={() => onPurchase(plan)}
                    disabled={purchasing === plan.id || isOut}
                  >
                    <QrCode className="w-4 h-4" />
                    {isOut ? "OFFLINE" : "INICIAR"}
                  </Button>

                  {isAdmin && !isOut && (
                    <Button variant="outline" size="sm" className="w-full gap-1 text-orange-400 border-orange-500/30 text-[10px] bg-transparent" onClick={() => onTestPurchase(plan)}>
                      <AlertTriangle className="w-3 h-3" /> Teste Admin
                    </Button>
                  )}

                  {isAdmin && (
                    <div className="flex items-center justify-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${stock > 5 ? "bg-blue-400" : stock > 0 ? "bg-amber-400" : "bg-red-400"}`} />
                      <span className="text-[10px] text-blue-400/30">{stock > 0 ? `${stock} unidades` : "Sem estoque"}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Sponsor & VIP */}
      {(sponsorPlan || vipPlan) && (
        <>
          <div className="flex items-center gap-4">
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-indigo-500/30 to-transparent" />
            <span className="text-xs font-orbitron tracking-widest uppercase text-indigo-400/40 flex items-center gap-2">
              <Sparkles className="w-4 h-4" /> Premium <Sparkles className="w-4 h-4" />
            </span>
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-indigo-500/30 to-transparent" />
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

export default FuturisticLayout;
