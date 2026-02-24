import { ShopPlansGridProps } from "../ShopLayoutTypes";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Coins, Crown, Sword, Gem, QrCode, AlertTriangle, Sparkles } from "lucide-react";
import { GpIcon } from "@/components/icons/GpIcon";
import { SponsorPlanCard } from "../SponsorPlanCard";
import { VipPlanCard } from "../VipPlanCard";

const LuxuryLayout = ({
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
      {/* Elegant Header */}
      <div className="text-center space-y-4">
        <div className="flex items-center justify-center gap-4">
          <div className="w-20 h-px bg-gradient-to-r from-transparent to-amber-400/60" />
          <Gem className="w-6 h-6 text-amber-400" />
          <div className="w-20 h-px bg-gradient-to-l from-transparent to-amber-400/60" />
        </div>
        <h2 className="text-2xl font-black font-orbitron tracking-[0.5em] text-amber-200 uppercase">
          Premium Collection
        </h2>
        <p className="text-sm text-amber-400/40 font-rajdhani tracking-widest uppercase">Exclusividade em cada pacote</p>
      </div>

      {/* Luxury Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {plans.map((plan, index) => {
          const stock = availablePins[plan.id] || 0;
          const isOut = stock === 0;
          const isBest = plan.id === bestValuePlanId;

          return (
            <div
              key={plan.id}
              className={`group relative ${isOut ? "opacity-40 grayscale pointer-events-none" : ""}`}
            >
              {/* Gold border glow for best */}
              {isBest && !isOut && (
                <div className="absolute -inset-[2px] bg-gradient-to-b from-amber-400/60 via-yellow-600/40 to-amber-400/60 rounded-3xl blur-sm" />
              )}

              <div className={`relative overflow-hidden rounded-3xl ${isBest ? "border-2 border-amber-400/50" : "border border-amber-900/20"} bg-gradient-to-b from-black/80 via-black/60 to-amber-950/20 backdrop-blur-xl transition-all duration-700 group-hover:-translate-y-3 group-hover:shadow-2xl group-hover:shadow-amber-500/10`}>
                {/* Metallic shimmer overlay */}
                <div className="absolute inset-0 pointer-events-none bg-gradient-to-br from-white/[0.04] via-transparent to-white/[0.02] group-hover:from-white/[0.08] transition-all duration-700" />

                {/* Top ornament */}
                <div className="flex justify-center pt-6 pb-2">
                  <div className="w-16 h-[1px] bg-gradient-to-r from-transparent via-amber-400/60 to-transparent" />
                </div>

                {isBest && (
                  <div className="flex justify-center mb-2">
                    <Badge className="bg-gradient-to-r from-amber-600 to-yellow-500 text-black border-0 font-orbitron text-[10px] tracking-wider gap-1 px-4 shadow-lg shadow-amber-500/20">
                      <Sparkles className="w-3 h-3" /> RECOMENDADO
                    </Badge>
                  </div>
                )}

                <div className="px-8 pb-8 pt-2 space-y-6">
                  {/* Name */}
                  <div className="text-center">
                    <h3 className="text-xl font-black font-orbitron tracking-wider text-amber-100 group-hover:text-amber-50 transition-colors">
                      {plan.name}
                    </h3>
                    {plan.description && (
                      <p className="text-xs text-amber-400/30 mt-2 font-rajdhani italic">{plan.description}</p>
                    )}
                  </div>

                  {/* Divider */}
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-px bg-gradient-to-r from-transparent to-amber-700/30" />
                    <Coins className="w-4 h-4 text-amber-500/50" />
                    <div className="flex-1 h-px bg-gradient-to-l from-transparent to-amber-700/30" />
                  </div>

                  {/* Currency */}
                  <div className="text-center space-y-3">
                    <div>
                      <span className="text-4xl font-black font-orbitron bg-gradient-to-b from-amber-200 via-yellow-400 to-amber-600 bg-clip-text text-transparent">
                        {plan.cash_amount.toLocaleString()}
                      </span>
                      <div className="text-[10px] text-amber-500/40 uppercase tracking-[0.3em] font-rajdhani mt-1">Cash Coins</div>
                    </div>

                    <div className="flex justify-center gap-4">
                      {plan.crown_amount > 0 && (
                        <span className="flex items-center gap-1 text-xs text-purple-300/70 font-rajdhani">
                          <Crown className="w-3 h-3" /> +{plan.crown_amount.toLocaleString()} Crown
                        </span>
                      )}
                      {plan.gp_amount > 0 && (
                        <span className="flex items-center gap-1 text-xs text-cyan-300/70 font-rajdhani">
                          <GpIcon className="w-3 h-3" /> +{plan.gp_amount.toLocaleString()} GP
                        </span>
                      )}
                    </div>
                  </div>

                  {plan.has_permanent_weapons && (
                    <div className="flex justify-center">
                      <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/5 border border-amber-500/20">
                        <Sword className="w-3.5 h-3.5 text-amber-400" />
                        <span className="text-xs text-amber-300 font-rajdhani">+{plan.weapon_count} Arma{plan.weapon_count > 1 ? "s" : ""} Permanente{plan.weapon_count > 1 ? "s" : ""}</span>
                      </div>
                    </div>
                  )}

                  {/* Price */}
                  <div className="text-center pt-2">
                    <div className="text-[10px] text-amber-500/30 uppercase tracking-[0.2em] font-rajdhani mb-1">Investimento</div>
                    <div className="text-3xl font-black font-orbitron text-white">
                      <span className="text-base text-amber-400/50">R$</span>
                      {Number(plan.price).toFixed(2).replace(".", ",")}
                    </div>
                  </div>

                  {/* CTA */}
                  <Button
                    className={`w-full gap-2 h-13 font-orbitron tracking-widest border-0 text-sm ${
                      isBest
                        ? "bg-gradient-to-r from-amber-600 via-yellow-500 to-amber-600 hover:from-amber-500 hover:to-yellow-400 text-black shadow-lg shadow-amber-500/20 font-black"
                        : "bg-amber-900/30 hover:bg-amber-800/40 text-amber-200 border border-amber-700/30"
                    }`}
                    onClick={() => onPurchase(plan)}
                    disabled={purchasing === plan.id || isOut}
                  >
                    <QrCode className="w-4 h-4" />
                    {isOut ? "INDISPONÍVEL" : "ADQUIRIR"}
                  </Button>

                  {isAdmin && !isOut && (
                    <Button variant="outline" size="sm" className="w-full gap-1 text-orange-400 border-orange-500/30 text-[10px] bg-transparent" onClick={() => onTestPurchase(plan)}>
                      <AlertTriangle className="w-3 h-3" /> Teste Admin
                    </Button>
                  )}

                  {isAdmin && (
                    <div className="flex items-center justify-center gap-2">
                      <div className={`w-1.5 h-1.5 rounded-full ${stock > 5 ? "bg-emerald-400" : stock > 0 ? "bg-amber-400" : "bg-red-400"}`} />
                      <span className="text-[10px] text-amber-500/30">{stock > 0 ? `${stock} disponíveis` : "Esgotado"}</span>
                    </div>
                  )}
                </div>

                {/* Bottom ornament */}
                <div className="flex justify-center pb-4">
                  <div className="w-12 h-[1px] bg-gradient-to-r from-transparent via-amber-400/40 to-transparent" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Sponsor & VIP */}
      {(sponsorPlan || vipPlan) && (
        <>
          <div className="flex items-center gap-6">
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-amber-400/20 to-transparent" />
            <div className="flex items-center gap-2 text-amber-400/30">
              <Gem className="w-4 h-4" />
              <span className="text-xs font-orbitron tracking-[0.4em] uppercase">Exclusividade</span>
              <Gem className="w-4 h-4" />
            </div>
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-amber-400/20 to-transparent" />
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

export default LuxuryLayout;
