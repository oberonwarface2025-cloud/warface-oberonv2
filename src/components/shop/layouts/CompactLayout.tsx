import { ShopPlansGridProps } from "../ShopLayoutTypes";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Coins, Crown, Sword, QrCode, AlertTriangle, Star, ShoppingBag } from "lucide-react";
import { GpIcon } from "@/components/icons/GpIcon";
import { SponsorPlanCard } from "../SponsorPlanCard";
import { VipPlanCard } from "../VipPlanCard";

const CompactLayout = ({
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
      {plans.length > 0 && (
        <>
          <div className="text-center">
            <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-primary/10 border border-primary/20">
              <ShoppingBag className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-black font-orbitron tracking-wider">PACOTES DE CASH</h2>
            </div>
          </div>

          {/* Compact Table/List Style */}
          <div className="max-w-4xl mx-auto space-y-2">
            {/* Header */}
            <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-3 text-xs font-orbitron text-muted-foreground uppercase tracking-wider border-b border-border/50">
              <div className="col-span-3">Pacote</div>
              <div className="col-span-3 text-center">Moedas</div>
              <div className="col-span-2 text-center">Extras</div>
              <div className="col-span-2 text-center">Preço</div>
              <div className="col-span-2 text-center">Ação</div>
            </div>

            {plans.map((plan) => {
              const stock = availablePins[plan.id] || 0;
              const isOut = stock === 0;
              const isBest = plan.id === bestValuePlanId;

              return (
                <div
                  key={plan.id}
                  className={`relative group grid grid-cols-1 md:grid-cols-12 gap-4 items-center px-6 py-4 rounded-xl border transition-all duration-200 ${
                    isOut ? 'opacity-40 grayscale' :
                    isBest ? 'border-primary/50 bg-primary/5 hover:bg-primary/10' :
                    'border-border/30 bg-card/50 hover:border-primary/30 hover:bg-card'
                  }`}
                >
                  {isBest && (
                    <div className="absolute -top-2 left-4 px-3 py-0.5 bg-primary text-primary-foreground text-[10px] font-bold rounded-full uppercase tracking-wider">
                      Mais Vendido
                    </div>
                  )}

                  {/* Name */}
                  <div className="md:col-span-3">
                    <h4 className="font-black font-orbitron text-sm">{plan.name}</h4>
                    {plan.description && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{plan.description}</p>}
                  </div>

                  {/* Cash */}
                  <div className="md:col-span-3 flex items-center justify-center gap-2">
                    <Coins className="w-5 h-5 text-yellow-500" />
                    <span className="text-xl font-black bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent font-orbitron">
                      {plan.cash_amount.toLocaleString()}
                    </span>
                  </div>

                  {/* Extras */}
                  <div className="md:col-span-2 flex flex-wrap gap-1 justify-center">
                    {plan.crown_amount > 0 && (
                      <Badge variant="outline" className="text-purple-400 border-purple-500/30 text-[10px] px-2 py-0.5 gap-1">
                        <Crown className="w-2.5 h-2.5" /> {plan.crown_amount.toLocaleString()}
                      </Badge>
                    )}
                    {plan.gp_amount > 0 && (
                      <Badge variant="outline" className="text-cyan-400 border-cyan-500/30 text-[10px] px-2 py-0.5 gap-1">
                        <GpIcon className="w-2.5 h-2.5" /> {plan.gp_amount.toLocaleString()}
                      </Badge>
                    )}
                    {plan.has_permanent_weapons && (
                      <Badge variant="outline" className="text-orange-400 border-orange-500/30 text-[10px] px-2 py-0.5 gap-1">
                        <Sword className="w-2.5 h-2.5" /> +{plan.weapon_count}
                      </Badge>
                    )}
                  </div>

                  {/* Price */}
                  <div className="md:col-span-2 text-center">
                    <span className="text-2xl font-black font-orbitron text-foreground">
                      R${Number(plan.price).toFixed(2).replace('.', ',')}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="md:col-span-2 flex flex-col gap-1.5">
                    <Button
                      size="sm"
                      className="w-full gap-1.5 font-rajdhani uppercase tracking-wider"
                      onClick={() => onPurchase(plan)}
                      disabled={purchasing === plan.id || isOut}
                    >
                      <QrCode className="w-3.5 h-3.5" /> {isOut ? 'Esgotado' : 'Comprar'}
                    </Button>
                    {isAdmin && !isOut && (
                      <Button variant="ghost" size="sm" className="w-full gap-1 text-orange-400 text-[10px] h-7" onClick={() => onTestPurchase(plan)}>
                        <AlertTriangle className="w-3 h-3" /> Teste
                      </Button>
                    )}
                    {isAdmin && (
                      <div className="flex items-center justify-center gap-1">
                        <div className={`w-1.5 h-1.5 rounded-full ${stock > 5 ? "bg-green-500" : stock > 0 ? "bg-yellow-500" : "bg-red-500"}`} />
                        <span className="text-[10px] text-muted-foreground">{stock}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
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

export default CompactLayout;
