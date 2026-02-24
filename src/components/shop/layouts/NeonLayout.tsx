import { ShopPlansGridProps } from "../ShopLayoutTypes";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Coins, Crown, Sword, Star, Sparkles, QrCode, AlertTriangle, Zap } from "lucide-react";
import { GpIcon } from "@/components/icons/GpIcon";
import { SponsorPlanCard } from "../SponsorPlanCard";
import { VipPlanCard } from "../VipPlanCard";

const NeonLayout = ({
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
    <div className="space-y-10">
      {/* Header */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-3 px-6 py-3 rounded-full bg-cyan-500/10 border border-cyan-500/30 shadow-[0_0_30px_rgba(6,182,212,0.15)]">
          <Zap className="w-5 h-5 text-cyan-400 animate-pulse" />
          <h2 className="text-lg font-black font-orbitron tracking-[0.3em] text-cyan-300 uppercase">Pacotes de Cash</h2>
          <Zap className="w-5 h-5 text-cyan-400 animate-pulse" />
        </div>
      </div>

      {/* Neon Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {plans.map((plan, index) => {
          const stock = availablePins[plan.id] || 0;
          const isOut = stock === 0;
          const isBest = plan.id === bestValuePlanId;
          const colors = [
            { border: "border-cyan-500/40", glow: "shadow-cyan-500/20", text: "text-cyan-400", bg: "from-cyan-500/10" },
            { border: "border-fuchsia-500/40", glow: "shadow-fuchsia-500/20", text: "text-fuchsia-400", bg: "from-fuchsia-500/10" },
            { border: "border-emerald-500/40", glow: "shadow-emerald-500/20", text: "text-emerald-400", bg: "from-emerald-500/10" },
            { border: "border-violet-500/40", glow: "shadow-violet-500/20", text: "text-violet-400", bg: "from-violet-500/10" },
          ];
          const c = colors[index % colors.length];

          return (
            <div
              key={plan.id}
              className={`group relative ${isOut ? "opacity-40 grayscale pointer-events-none" : ""}`}
            >
              {/* Neon glow backdrop */}
              {isBest && !isOut && (
                <div className={`absolute -inset-1 bg-gradient-to-r from-cyan-500/30 via-fuchsia-500/30 to-cyan-500/30 rounded-2xl blur-xl opacity-60 group-hover:opacity-100 transition-all animate-pulse`} />
              )}

              <div className={`relative overflow-hidden rounded-2xl border ${c.border} bg-black/60 backdrop-blur-xl group-hover:shadow-2xl ${c.glow} transition-all duration-500 group-hover:-translate-y-2`}>
                {/* Top neon line */}
                <div className="h-[2px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent" />

                {/* Glitch scanlines */}
                <div className="absolute inset-0 pointer-events-none opacity-[0.03] bg-[repeating-linear-gradient(0deg,transparent,transparent_2px,rgba(255,255,255,0.1)_2px,rgba(255,255,255,0.1)_4px)]" />

                {/* Best value tag */}
                {isBest && (
                  <div className="absolute top-3 right-3 z-10">
                    <Badge className="bg-gradient-to-r from-cyan-500 to-fuchsia-500 text-white border-0 gap-1 shadow-lg shadow-cyan-500/30 animate-pulse">
                      <Star className="w-3 h-3" /> TOP
                    </Badge>
                  </div>
                )}

                <div className="p-6 space-y-5">
                  {/* Name with neon effect */}
                  <div className="text-center">
                    <h3 className={`text-xl font-black font-orbitron tracking-wider ${c.text} drop-shadow-[0_0_10px_currentColor]`}>
                      {plan.name}
                    </h3>
                    {plan.description && (
                      <p className="text-xs text-white/40 mt-1 font-rajdhani">{plan.description}</p>
                    )}
                  </div>

                  {/* Cash amount - holographic style */}
                  <div className={`relative p-4 rounded-xl bg-gradient-to-br ${c.bg} to-transparent border border-white/5`}>
                    <div className="flex items-center justify-center gap-2">
                      <Coins className="w-7 h-7 text-yellow-400 drop-shadow-[0_0_12px_rgba(250,204,21,0.6)]" />
                      <span className="text-3xl font-black font-orbitron bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-300 bg-clip-text text-transparent drop-shadow-[0_0_20px_rgba(250,204,21,0.4)]">
                        {plan.cash_amount.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-center gap-4 mt-2">
                      {plan.crown_amount > 0 && (
                        <span className="text-xs text-purple-400 font-bold flex items-center gap-1 drop-shadow-[0_0_8px_rgba(168,85,247,0.5)]">
                          <Crown className="w-3.5 h-3.5" /> +{plan.crown_amount.toLocaleString()}
                        </span>
                      )}
                      {plan.gp_amount > 0 && (
                        <span className="text-xs text-cyan-400 font-bold flex items-center gap-1 drop-shadow-[0_0_8px_rgba(6,182,212,0.5)]">
                          <GpIcon className="w-3.5 h-3.5" /> +{plan.gp_amount.toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>

                  {plan.has_permanent_weapons && (
                    <div className="flex justify-center">
                      <Badge className="bg-orange-500/20 text-orange-400 border border-orange-500/30 gap-1 shadow-[0_0_10px_rgba(249,115,22,0.2)]">
                        <Sword className="w-3 h-3" /> +{plan.weapon_count} Arma{plan.weapon_count > 1 ? "s" : ""}
                      </Badge>
                    </div>
                  )}

                  {/* Price */}
                  <div className="text-center py-3 rounded-xl border border-white/5 bg-white/[0.02]">
                    <div className="text-[10px] text-white/30 uppercase tracking-[0.2em] font-rajdhani">Investimento</div>
                    <div className="text-3xl font-black font-orbitron text-white mt-1">
                      <span className="text-sm text-white/50">R$</span>
                      {Number(plan.price).toFixed(2).replace(".", ",")}
                    </div>
                  </div>

                  {/* CTA */}
                  <Button
                    className={`w-full gap-2 h-12 font-bold font-orbitron tracking-wider border-0 ${
                      isBest
                        ? "bg-gradient-to-r from-cyan-500 via-fuchsia-500 to-cyan-500 hover:from-cyan-400 hover:to-fuchsia-400 shadow-lg shadow-cyan-500/30 text-white"
                        : "bg-white/10 hover:bg-white/20 text-white border border-white/10"
                    }`}
                    onClick={() => onPurchase(plan)}
                    disabled={purchasing === plan.id || isOut}
                  >
                    <QrCode className="w-4 h-4" />
                    {isOut ? "ESGOTADO" : "COMPRAR"}
                  </Button>

                  {isAdmin && !isOut && (
                    <Button variant="outline" size="sm" className="w-full gap-1 text-orange-400 border-orange-500/30 text-[10px] bg-transparent" onClick={() => onTestPurchase(plan)}>
                      <AlertTriangle className="w-3 h-3" /> Teste Admin
                    </Button>
                  )}

                  {isAdmin && (
                    <div className="flex items-center justify-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${stock > 5 ? "bg-green-400 shadow-[0_0_6px_rgba(74,222,128,0.6)]" : stock > 0 ? "bg-yellow-400" : "bg-red-400"}`} />
                      <span className="text-[10px] text-white/30">{stock > 0 ? `${stock} em estoque` : "Sem estoque"}</span>
                    </div>
                  )}
                </div>

                {/* Bottom neon line */}
                <div className="h-[2px] bg-gradient-to-r from-transparent via-fuchsia-400 to-transparent" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Sponsor & VIP */}
      {(sponsorPlan || vipPlan) && (
        <>
          <div className="flex items-center gap-4">
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-cyan-500/30 to-transparent" />
            <span className="text-xs font-orbitron tracking-widest uppercase text-cyan-400/50 flex items-center gap-2">
              <Sparkles className="w-4 h-4" /> Exclusivo <Sparkles className="w-4 h-4" />
            </span>
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-cyan-500/30 to-transparent" />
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

export default NeonLayout;
