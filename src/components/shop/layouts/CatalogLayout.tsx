import { ShopPlansGridProps } from "../ShopLayoutTypes";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Coins, Crown, Sword, QrCode, AlertTriangle, Star, ShoppingBag, ChevronRight } from "lucide-react";
import { GpIcon } from "@/components/icons/GpIcon";
import { SponsorPlanCard } from "../SponsorPlanCard";
import { VipPlanCard } from "../VipPlanCard";

const CatalogLayout = ({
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
  // Split plans: first 2 as featured carousel, rest as catalog
  const featuredPlans = plans.slice(0, 2);
  const catalogPlans = plans.slice(2);

  return (
    <div className="space-y-12">
      {plans.length > 0 && (
        <>
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-primary/10 border border-primary/20">
              <ShoppingBag className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-black font-orbitron tracking-wider">VITRINE DE CASH</h2>
            </div>
          </div>

          {/* Featured Carousel - Side by Side */}
          {featuredPlans.length > 0 && (
            <div className={`grid grid-cols-1 ${featuredPlans.length > 1 ? 'md:grid-cols-2' : ''} gap-6 max-w-5xl mx-auto`}>
              {featuredPlans.map((plan) => {
                const stock = availablePins[plan.id] || 0;
                const isOut = stock === 0;
                const isBest = plan.id === bestValuePlanId;

                return (
                  <div key={plan.id} className={`relative group overflow-hidden rounded-2xl border-2 transition-all duration-500 hover:-translate-y-1 ${
                    isBest ? 'border-primary shadow-2xl shadow-primary/20' : 'border-border/50 hover:border-primary/40'
                  } ${isOut ? 'opacity-50 grayscale' : ''}`}>
                    {/* Background Image Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-black/30" />
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                    {isBest && (
                      <div className="absolute top-4 right-4 z-10">
                        <Badge className="bg-primary text-primary-foreground gap-1 px-3 py-1 font-orbitron text-[10px] uppercase tracking-widest">
                          <Star className="w-3 h-3" /> Destaque
                        </Badge>
                      </div>
                    )}

                    <div className="relative p-8 space-y-6 min-h-[320px] flex flex-col justify-end">
                      {/* Name & Description */}
                      <div>
                        <h3 className="text-2xl md:text-3xl font-black font-orbitron text-white mb-2">{plan.name}</h3>
                        {plan.description && <p className="text-white/60 font-rajdhani">{plan.description}</p>}
                      </div>

                      {/* Currencies */}
                      <div className="flex flex-wrap gap-3">
                        <div className="flex items-center gap-2 bg-yellow-500/20 backdrop-blur-sm px-4 py-2 rounded-lg border border-yellow-500/30">
                          <Coins className="w-5 h-5 text-yellow-400" />
                          <span className="text-xl font-black text-yellow-400 font-orbitron">{plan.cash_amount.toLocaleString()}</span>
                        </div>
                        {plan.crown_amount > 0 && (
                          <div className="flex items-center gap-1 bg-purple-500/20 backdrop-blur-sm px-3 py-2 rounded-lg border border-purple-500/30">
                            <Crown className="w-4 h-4 text-purple-400" />
                            <span className="text-sm font-bold text-purple-400">+{plan.crown_amount.toLocaleString()}</span>
                          </div>
                        )}
                        {plan.gp_amount > 0 && (
                          <div className="flex items-center gap-1 bg-cyan-500/20 backdrop-blur-sm px-3 py-2 rounded-lg border border-cyan-500/30">
                            <GpIcon className="w-4 h-4" />
                            <span className="text-sm font-bold text-cyan-400">+{plan.gp_amount.toLocaleString()}</span>
                          </div>
                        )}
                        {plan.has_permanent_weapons && (
                          <div className="flex items-center gap-1 bg-orange-500/20 backdrop-blur-sm px-3 py-2 rounded-lg border border-orange-500/30">
                            <Sword className="w-4 h-4 text-orange-400" />
                            <span className="text-sm font-bold text-orange-400">+{plan.weapon_count}</span>
                          </div>
                        )}
                      </div>

                      {/* Price & CTA */}
                      <div className="flex items-end justify-between">
                        <div>
                          <span className="text-sm text-white/50 font-rajdhani">Por apenas</span>
                          <div className="text-3xl font-black font-orbitron text-white">
                            R${Number(plan.price).toFixed(2).replace('.', ',')}
                          </div>
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <Button size="lg" className="gap-2 font-orbitron uppercase tracking-wider" onClick={() => onPurchase(plan)} disabled={purchasing === plan.id || isOut}>
                            <QrCode className="w-4 h-4" /> {isOut ? 'Esgotado' : 'Comprar'}
                            <ChevronRight className="w-4 h-4" />
                          </Button>
                          {isAdmin && !isOut && (
                            <Button variant="outline" size="sm" className="gap-1 text-orange-400 border-orange-500/30 text-[10px]" onClick={() => onTestPurchase(plan)}>
                              <AlertTriangle className="w-3 h-3" /> Teste
                            </Button>
                          )}
                        </div>
                      </div>

                      {isAdmin && (
                        <div className="flex items-center gap-1">
                          <div className={`w-2 h-2 rounded-full ${stock > 5 ? "bg-green-500" : stock > 0 ? "bg-yellow-500" : "bg-red-500"}`} />
                          <span className="text-[10px] text-white/50">{stock > 0 ? `${stock} em estoque` : "Sem estoque"}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Catalog Grid */}
          {catalogPlans.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-center text-sm font-orbitron tracking-widest text-muted-foreground uppercase">Catálogo Completo</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl mx-auto">
                {catalogPlans.map((plan) => {
                  const stock = availablePins[plan.id] || 0;
                  const isOut = stock === 0;
                  return (
                    <div key={plan.id} className={`group flex items-center gap-4 p-4 rounded-xl border border-border/30 bg-card/50 hover:border-primary/40 transition-all ${isOut ? 'opacity-40 grayscale' : ''}`}>
                      <div className="flex-shrink-0 w-14 h-14 rounded-xl bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center">
                        <Coins className="w-7 h-7 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold font-orbitron text-sm truncate">{plan.name}</h4>
                        <span className="text-lg font-black text-yellow-400 font-orbitron">{plan.cash_amount.toLocaleString()}</span>
                        <span className="text-xs text-muted-foreground ml-2">R${Number(plan.price).toFixed(2)}</span>
                      </div>
                      <div className="flex flex-col gap-1">
                        <Button size="sm" className="gap-1" onClick={() => onPurchase(plan)} disabled={purchasing === plan.id || isOut}>
                          <QrCode className="w-3 h-3" /> {isOut ? '—' : 'Comprar'}
                        </Button>
                        {isAdmin && !isOut && (
                          <Button variant="ghost" size="sm" className="text-orange-400 text-[10px] h-6" onClick={() => onTestPurchase(plan)}>Teste</Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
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

export default CatalogLayout;
