import { ShopPlansGridProps } from "../ShopLayoutTypes";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Coins, Crown, Sword, Star, ShoppingBag, Sparkles, QrCode, AlertTriangle } from "lucide-react";
import { GpIcon } from "@/components/icons/GpIcon";
import { SponsorPlanCard } from "../SponsorPlanCard";
import { VipPlanCard } from "../VipPlanCard";

const ShowcaseLayout = ({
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
      {/* Featured Plan (Best Value) - Full Width Hero */}
      {plans.length > 0 && (() => {
        const featured = plans.find(p => p.id === bestValuePlanId) || plans[0];
        const otherPlans = plans.filter(p => p.id !== featured.id);
        const featuredStock = availablePins[featured.id] || 0;

        return (
          <>
            {/* Section Header */}
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-primary/10 border border-primary/20">
                <ShoppingBag className="w-5 h-5 text-primary" />
                <h2 className="text-lg font-black font-orbitron tracking-wider">PACOTES DE CASH</h2>
              </div>
            </div>

            {/* Hero Featured Card */}
            <div className="relative group">
              <div className="absolute -inset-2 bg-gradient-to-r from-primary/40 via-yellow-500/30 to-primary/40 rounded-3xl blur-2xl opacity-50 group-hover:opacity-80 transition-all duration-700" />
              <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-card via-card to-primary/5 border-2 border-primary/30 group-hover:border-primary/60 transition-all">
                <div className="absolute top-0 left-0 right-0 bg-gradient-to-r from-primary via-primary to-primary/80 text-primary-foreground text-center py-3 font-black text-sm uppercase tracking-[0.2em] font-orbitron">
                  <div className="flex items-center justify-center gap-2">
                    <Star className="w-4 h-4 animate-pulse" />
                    ⭐ DESTAQUE - MELHOR CUSTO-BENEFÍCIO ⭐
                    <Star className="w-4 h-4 animate-pulse" />
                  </div>
                </div>
                <div className="pt-16 p-8 md:p-12 flex flex-col md:flex-row items-center gap-8">
                  {/* Left - Visual */}
                  <div className="flex-shrink-0 relative">
                    <div className="w-32 h-32 md:w-40 md:h-40 rounded-2xl bg-gradient-to-br from-yellow-400 via-amber-500 to-orange-600 flex items-center justify-center shadow-2xl shadow-amber-500/30 group-hover:scale-110 transition-transform duration-500">
                      <Coins className="w-16 h-16 md:w-20 md:h-20 text-white drop-shadow-lg" />
                    </div>
                    <Sparkles className="absolute -top-2 -right-2 w-8 h-8 text-yellow-400 animate-pulse" />
                  </div>
                  
                  {/* Center - Info */}
                  <div className="flex-1 text-center md:text-left space-y-4">
                    <h3 className="text-3xl md:text-4xl font-black font-orbitron">{featured.name}</h3>
                    {featured.description && (
                      <p className="text-muted-foreground font-rajdhani text-lg">{featured.description}</p>
                    )}
                    <div className="flex flex-wrap gap-3 justify-center md:justify-start">
                      <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30 px-4 py-2 text-base gap-2">
                        <Coins className="w-5 h-5" /> {featured.cash_amount.toLocaleString()} Cash
                      </Badge>
                      {featured.crown_amount > 0 && (
                        <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30 px-4 py-2 text-base gap-2">
                          <Crown className="w-5 h-5" /> +{featured.crown_amount.toLocaleString()} Crown
                        </Badge>
                      )}
                      {featured.gp_amount > 0 && (
                        <Badge className="bg-cyan-500/20 text-cyan-400 border-cyan-500/30 px-4 py-2 text-base gap-2">
                          <GpIcon className="w-5 h-5" /> +{featured.gp_amount.toLocaleString()} GP
                        </Badge>
                      )}
                      {featured.has_permanent_weapons && (
                        <Badge className="bg-orange-500/20 text-orange-400 border-orange-500/30 px-4 py-2 text-base gap-2">
                          <Sword className="w-5 h-5" /> +{featured.weapon_count} Arma{featured.weapon_count > 1 ? 's' : ''}
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Right - Price & CTA */}
                  <div className="flex-shrink-0 text-center space-y-4">
                    <div>
                      <div className="text-sm text-muted-foreground font-rajdhani">Por apenas</div>
                      <div className="text-5xl font-black font-orbitron text-primary">
                        R${Number(featured.price).toFixed(2).replace('.', ',')}
                      </div>
                    </div>
                    <Button
                      size="lg"
                      className="w-full gap-2 h-14 text-lg font-bold font-orbitron shadow-lg shadow-primary/30"
                      onClick={() => onPurchase(featured)}
                      disabled={purchasing === featured.id || featuredStock === 0}
                    >
                      <QrCode className="w-5 h-5" />
                      {featuredStock === 0 ? "Esgotado" : "COMPRAR AGORA"}
                    </Button>
                    {isAdmin && featuredStock > 0 && (
                      <Button variant="outline" size="sm" className="w-full gap-1 text-orange-400 border-orange-500/30" onClick={() => onTestPurchase(featured)}>
                        <AlertTriangle className="w-3 h-3" /> Teste Admin
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Other Plans - Horizontal Scroll Cards */}
            {otherPlans.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-center text-sm font-orbitron tracking-widest text-muted-foreground uppercase">Outros Pacotes</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {otherPlans.map((plan) => {
                    const stock = availablePins[plan.id] || 0;
                    const isOut = stock === 0;
                    return (
                      <div key={plan.id} className={`group relative rounded-2xl border border-border/50 bg-card overflow-hidden hover:border-primary/50 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/10 ${isOut ? 'opacity-50 grayscale pointer-events-none' : ''}`}>
                        {/* Top gradient bar */}
                        <div className="h-1.5 bg-gradient-to-r from-primary via-yellow-500 to-primary" />
                        <div className="p-5 space-y-4">
                          <div className="text-center">
                            <h4 className="text-lg font-black font-orbitron">{plan.name}</h4>
                          </div>
                          <div className="text-center py-3 px-2 rounded-xl bg-muted/30">
                            <div className="flex items-center justify-center gap-2 mb-1">
                              <Coins className="w-5 h-5 text-yellow-500" />
                              <span className="text-2xl font-black bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent font-orbitron">
                                {plan.cash_amount.toLocaleString()}
                              </span>
                            </div>
                            <div className="flex justify-center gap-3 mt-1">
                              {plan.crown_amount > 0 && (
                                <span className="text-xs text-purple-400 font-bold flex items-center gap-1">
                                  <Crown className="w-3 h-3" /> +{plan.crown_amount.toLocaleString()}
                                </span>
                              )}
                              {plan.gp_amount > 0 && (
                                <span className="text-xs text-cyan-400 font-bold flex items-center gap-1">
                                  <GpIcon className="w-3 h-3" /> +{plan.gp_amount.toLocaleString()}
                                </span>
                              )}
                            </div>
                          </div>
                          {plan.has_permanent_weapons && (
                            <div className="flex justify-center">
                              <Badge variant="outline" className="bg-orange-500/10 text-orange-400 border-orange-500/30 gap-1 text-xs">
                                <Sword className="w-3 h-3" /> +{plan.weapon_count} Arma{plan.weapon_count > 1 ? 's' : ''}
                              </Badge>
                            </div>
                          )}
                          <div className="text-center">
                            <span className="text-sm text-muted-foreground">R$</span>
                            <span className="text-2xl font-black font-orbitron text-foreground ml-1">
                              {Number(plan.price).toFixed(2).replace('.', ',')}
                            </span>
                          </div>
                          <Button className="w-full gap-2 font-rajdhani uppercase tracking-wider" onClick={() => onPurchase(plan)} disabled={purchasing === plan.id || isOut}>
                            <QrCode className="w-4 h-4" /> {isOut ? 'Esgotado' : 'Comprar'}
                          </Button>
                          {isAdmin && !isOut && (
                            <Button variant="outline" size="sm" className="w-full gap-1 text-orange-400 border-orange-500/30 text-[10px]" onClick={() => onTestPurchase(plan)}>
                              <AlertTriangle className="w-3 h-3" /> Teste Admin
                            </Button>
                          )}
                          {isAdmin && (
                            <div className="flex items-center justify-center gap-2">
                              <div className={`w-2 h-2 rounded-full ${stock > 5 ? "bg-green-500" : stock > 0 ? "bg-yellow-500" : "bg-red-500"}`} />
                              <span className="text-xs text-muted-foreground">{stock > 0 ? `${stock} em estoque` : "Sem estoque"}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        );
      })()}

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

export default ShowcaseLayout;
