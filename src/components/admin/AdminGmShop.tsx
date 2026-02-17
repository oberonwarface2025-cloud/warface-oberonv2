import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Coins, Crown, Sword, ShieldAlert, Loader2, Check, User, Package, Copy
} from "lucide-react";
import { GpIcon } from "@/components/icons/GpIcon";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import NickVerificationModal from "@/components/NickVerificationModal";
import WeaponCatalogModal from "@/components/WeaponCatalogModal";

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
  plan_type?: string;
  auto_activate?: boolean;
}

interface SelectedWeapon {
  id: string;
  name: string;
  category: string;
}

const AdminGmShop = () => {
  const { user } = useAuth();
  const [plans, setPlans] = useState<ShopPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState<string | null>(null);
  const [userNick, setUserNick] = useState<string | null>(null);
  const [nickConfirmed, setNickConfirmed] = useState(false);
  const [showNickVerification, setShowNickVerification] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<ShopPlan | null>(null);
  const [showWeaponSelection, setShowWeaponSelection] = useState(false);
  const [selectedWeapons, setSelectedWeapons] = useState<SelectedWeapon[]>([]);
  const [pinDialog, setPinDialog] = useState(false);
  const [purchasedPins, setPurchasedPins] = useState<{ pin_code: string; currency_type: string }[]>([]);
  const [showPinAfterPurchase, setShowPinAfterPurchase] = useState(true);

  useEffect(() => {
    fetchPlans();
    fetchShowPinSetting();
    if (user) fetchUserProfile();
  }, [user]);

  const fetchPlans = async () => {
    try {
      const { data, error } = await supabase
        .from("shop_plans")
        .select("*")
        .eq("is_active", true)
        .order("order_index", { ascending: true });
      if (error) throw error;
      setPlans(data || []);
    } catch (error) {
      console.error("Error fetching plans:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchShowPinSetting = async () => {
    try {
      const { data } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "show_pin_after_purchase")
        .maybeSingle();
      if (data) setShowPinAfterPurchase(data.value === "true");
    } catch (error) {
      console.error("Error fetching show pin setting:", error);
    }
  };

  const fetchUserProfile = async () => {
    if (!user) return;
    try {
      const { data } = await supabase
        .from("profiles")
        .select("nick, nick_confirmed")
        .eq("id", user.id)
        .maybeSingle();
      if (data) {
        setUserNick(data.nick);
        setNickConfirmed(data.nick_confirmed || false);
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
    }
  };

  const handleTestPurchase = (plan: ShopPlan) => {
    setSelectedPlan(plan);
    setSelectedWeapons([]);
    setShowNickVerification(true);
  };

  const onNickConfirmed = async () => {
    setShowNickVerification(false);
    setNickConfirmed(true);

    // Fetch fresh nick before proceeding
    let freshNick = userNick;
    if (user) {
      const { data } = await supabase
        .from("profiles")
        .select("nick, nick_confirmed")
        .eq("id", user.id)
        .maybeSingle();
      if (data?.nick) {
        freshNick = data.nick;
        setUserNick(data.nick);
        setNickConfirmed(data.nick_confirmed || false);
      }
    }

    if (!selectedPlan) return;

    if (selectedPlan.has_permanent_weapons) {
      setShowWeaponSelection(true);
      return;
    }

    executeTestPurchase(selectedPlan, [], freshNick);
  };

  const handleWeaponsSelected = (weapons: SelectedWeapon[]) => {
    setSelectedWeapons(weapons);
    setShowWeaponSelection(false);
    if (selectedPlan) {
      executeTestPurchase(selectedPlan, weapons, userNick);
    }
  };

  const executeTestPurchase = async (plan: ShopPlan, weapons: SelectedWeapon[], nick: string | null) => {
    if (!user) return;
    if (!nick) {
      toast.error("Nick não encontrado. Confirme seu nick antes de comprar.");
      return;
    }
    setPurchasing(plan.id);

    try {
      // 1. Create test purchase
      const { data: purchase, error: purchaseError } = await supabase
        .from("purchases")
        .insert({
          user_id: user.id,
          shop_plan_id: plan.id,
          payment_status: "approved",
          is_test: true,
          payment_id: `GM_TEST_${Date.now()}`,
          price_paid: 0,
        })
        .select()
        .single();

      if (purchaseError) throw purchaseError;

      // 2. Assign PINs (same logic as webhook)
      const isWeaponOnlyPlan =
        plan.plan_type?.startsWith("weapon_") ||
        (plan.has_permanent_weapons && plan.cash_amount === 0 && plan.crown_amount === 0 && plan.gp_amount === 0);

      const assignedPinsDetails: { pinCode: string; currencyType: string }[] = [];

      if (!isWeaponOnlyPlan) {
        const currenciesToAssign: string[] = [];
        if (plan.cash_amount > 0) currenciesToAssign.push("CASH");
        if (plan.crown_amount > 0) currenciesToAssign.push("CROWN");
        if (plan.gp_amount > 0) currenciesToAssign.push("GP");

        for (const currencyType of currenciesToAssign) {
          const { data: availablePins, error: pinError } = await supabase
            .from("cash_pins")
            .select("*")
            .eq("shop_plan_id", plan.id)
            .eq("currency_type", currencyType)
            .eq("is_used", false)
            .limit(1);

          if (pinError || !availablePins || availablePins.length === 0) {
            console.error(`No ${currencyType} PINs available for plan ${plan.id}`);
            toast.error(`Sem PINs de ${currencyType} disponíveis para este plano!`);
            continue;
          }

          const selectedPin = availablePins[0];

          // Mark PIN as used
          const { error: updatePinError } = await supabase
            .from("cash_pins")
            .update({
              is_used: true,
              purchased_by: user.id,
              purchased_at: new Date().toISOString(),
            })
            .eq("id", selectedPin.id);

          if (updatePinError) {
            console.error(`Error updating ${currencyType} PIN:`, updatePinError);
            continue;
          }

          // Link PIN to purchase
          await supabase.from("purchase_pins").insert({
            purchase_id: purchase.id,
            cash_pin_id: selectedPin.id,
          });

          assignedPinsDetails.push({ pinCode: selectedPin.pin_code, currencyType });
        }

        // Update purchase with first PIN reference
        if (assignedPinsDetails.length > 0) {
          const { data: firstLink } = await supabase
            .from("purchase_pins")
            .select("cash_pin_id")
            .eq("purchase_id", purchase.id)
            .limit(1)
            .single();

          if (firstLink) {
            await supabase
              .from("purchases")
              .update({ cash_pin_id: firstLink.cash_pin_id })
              .eq("id", purchase.id);
          }
        }
      }

      // 3. If sponsor plan, create sponsor subscription
      if (plan.plan_type === "sponsor") {
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 30);
        await supabase.from("sponsor_subscriptions").insert({
          user_id: user.id,
          shop_plan_id: plan.id,
          purchase_id: purchase.id,
          status: "active",
          started_at: new Date().toISOString(),
          expires_at: expiresAt.toISOString(),
          weapons_selected: weapons.length > 0 ? (weapons as any) : null,
          weapons_claimed: weapons.length > 0,
        });
      }

      // 4. If plan has weapons, create weapon request
      let weaponRequestId: string | null = null;
      if (plan.has_permanent_weapons && weapons.length > 0) {
        const { data: weaponRequest } = await supabase
          .from("weapon_requests")
          .insert([{
            user_id: user.id,
            purchase_id: purchase.id,
            shop_plan_id: plan.id,
            weapon_count: plan.weapon_count,
            weapons_selected: weapons as any,
            status: "pending",
          }])
          .select()
          .single();
        weaponRequestId = weaponRequest?.id || null;
      }

      // 5. Send Telegram notification (same as webhook)
      if (plan.has_permanent_weapons && weapons.length > 0) {
        await supabase.functions.invoke("telegram-weapon-request", {
          body: {
            playerNick: nick,
            planName: plan.name,
            planPrice: 0,
            cashAmount: plan.cash_amount,
            crownAmount: plan.crown_amount,
            gpAmount: plan.gp_amount,
            weapons,
            requestDate: new Date().toISOString(),
            isTest: true,
            weaponRequestId,
            isSponsor: plan.plan_type === "sponsor",
          },
        });
      } else {
        await supabase.functions.invoke("telegram-notify", {
          body: {
            planName: plan.name,
            price: 0,
            playerNick: nick,
            paymentMethod: "teste_gm",
            purchaseDate: new Date().toISOString(),
            cashAmount: plan.cash_amount,
            crownAmount: plan.crown_amount,
            gpAmount: plan.gp_amount,
            hasWeapons: plan.has_permanent_weapons,
            weaponCount: plan.weapon_count,
            isTest: true,
            isSponsor: plan.plan_type === "sponsor",
            assignedPins: assignedPinsDetails.length > 0 ? assignedPinsDetails : null,
          },
        });
      }

      // 6. Auto-activate PINs - ALWAYS activate when there are PINs assigned
      if (assignedPinsDetails.length > 0) {
        console.log("Activating PINs for GM test purchase...", { nick, pins: assignedPinsDetails });
        try {
          const { data: activateData, error: activateError } = await supabase.functions.invoke("activate-pin", {
            body: {
              playerNick: nick,
              pinCodes: assignedPinsDetails.map((p) => ({
                pinCode: p.pinCode,
                currencyType: p.currencyType,
              })),
            },
          });
          console.log("Activate-pin response:", activateData, activateError);
          if (activateError) {
            console.error("Activate-pin error:", activateError);
            toast.warning("PINs atribuídos, mas erro na ativação: " + String(activateError));
          } else {
            toast.success("PINs ativados automaticamente no servidor!");
          }
        } catch (activateError) {
          console.error("Auto-activation error:", activateError);
          toast.warning("PINs atribuídos, mas erro na ativação automática");
        }
      }

      // 7. Show PINs to admin
      if (assignedPinsDetails.length > 0 && showPinAfterPurchase) {
        setPurchasedPins(
          assignedPinsDetails.map((p) => ({ pin_code: p.pinCode, currency_type: p.currencyType }))
        );
        setPinDialog(true);
      }

      toast.success("✅ Compra de teste realizada! Fluxo completo executado.");
      setSelectedWeapons([]);
      fetchPlans(); // Refresh available pins count
    } catch (error: any) {
      console.error("Error creating test purchase:", error);
      toast.error(error.message || "Erro ao criar compra de teste");
    } finally {
      setPurchasing(null);
    }
  };

  const copyPin = async (pin: string) => {
    try {
      await navigator.clipboard.writeText(pin);
      toast.success("PIN copiado!");
    } catch {
      toast.error("Erro ao copiar");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const cashPlans = plans.filter((p) => p.plan_type !== "sponsor");
  const sponsorPlans = plans.filter((p) => p.plan_type === "sponsor");

  return (
    <div className="space-y-6">
      <Alert className="border-orange-500/50 bg-orange-500/10">
        <ShieldAlert className="h-5 w-5 text-orange-500" />
        <AlertDescription className="text-sm">
          <strong>Loja exclusiva para GMs.</strong> Aqui você simula compras sem pagar. O fluxo é 
          idêntico ao real: PINs são atribuídos, o comando de ativação é enviado ao servidor e o 
          Cash é creditado normalmente na conta.
        </AlertDescription>
      </Alert>

      {userNick && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-muted/50 border border-border/50">
          <User className="w-4 h-4 text-primary" />
          <span className="text-sm text-muted-foreground">Nick atual:</span>
          <span className="text-sm font-bold">{userNick}</span>
          {nickConfirmed && <Check className="w-4 h-4 text-green-500" />}
        </div>
      )}

      {/* Cash Plans */}
      {cashPlans.length > 0 && (
        <div>
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <Coins className="w-5 h-5 text-yellow-500" />
            Planos de Cash
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {cashPlans.map((plan) => (
              <GmPlanCard
                key={plan.id}
                plan={plan}
                purchasing={purchasing === plan.id}
                onTestPurchase={() => handleTestPurchase(plan)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Sponsor Plans */}
      {sponsorPlans.length > 0 && (
        <div>
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <Crown className="w-5 h-5 text-purple-400" />
            Planos Patrocinador
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {sponsorPlans.map((plan) => (
              <GmPlanCard
                key={plan.id}
                plan={plan}
                purchasing={purchasing === plan.id}
                onTestPurchase={() => handleTestPurchase(plan)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Nick Verification Modal */}
      <NickVerificationModal
        open={showNickVerification}
        onClose={onNickConfirmed}
        currentNick={userNick}
        userId={user?.id || ""}
      />

      {/* Weapon Catalog Modal */}
      {selectedPlan && (
        <WeaponCatalogModal
          open={showWeaponSelection}
          onClose={() => setShowWeaponSelection(false)}
          onWeaponsSelected={handleWeaponsSelected}
          weaponCount={selectedPlan.weapon_count}
          planName={selectedPlan.name}
          playerNick={userNick || ""}
          mode="selection"
        />
      )}

      {/* PIN Dialog */}
      <Dialog open={pinDialog} onOpenChange={setPinDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Check className="w-5 h-5 text-green-500" />
              PINs Atribuídos (Teste GM)
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {purchasedPins.map((pin, i) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border border-border/50">
                <div>
                  <span className="text-xs text-muted-foreground">{pin.currency_type}</span>
                  <p className="font-mono font-bold text-sm">{pin.pin_code}</p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => copyPin(pin.pin_code)}>
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Simple card for GM shop
const GmPlanCard = ({
  plan,
  purchasing,
  onTestPurchase,
}: {
  plan: ShopPlan;
  purchasing: boolean;
  onTestPurchase: () => void;
}) => (
  <div className="relative rounded-xl border border-border/50 bg-card p-4 hover:border-primary/50 transition-colors">
    <div className="text-center mb-3">
      <h4 className="font-bold text-sm">{plan.name}</h4>
      {plan.description && (
        <p className="text-xs text-muted-foreground mt-1">{plan.description}</p>
      )}
    </div>

    <div className="space-y-2 mb-4">
      <div className="flex items-center justify-center gap-2">
        <Coins className="w-4 h-4 text-yellow-500" />
        <span className="text-lg font-black text-yellow-500">
          {plan.cash_amount.toLocaleString()}
        </span>
        <span className="text-xs text-muted-foreground">Cash</span>
      </div>

      {(plan.crown_amount > 0 || plan.gp_amount > 0) && (
        <div className="flex justify-center gap-3">
          {plan.crown_amount > 0 && (
            <div className="flex items-center gap-1">
              <Crown className="w-3.5 h-3.5 text-purple-400" />
              <span className="text-xs font-bold text-purple-400">+{plan.crown_amount}</span>
            </div>
          )}
          {plan.gp_amount > 0 && (
            <div className="flex items-center gap-1">
              <GpIcon className="w-3.5 h-3.5" />
              <span className="text-xs font-bold text-cyan-400">+{plan.gp_amount}</span>
            </div>
          )}
        </div>
      )}

      {plan.has_permanent_weapons && (
        <div className="flex justify-center">
          <Badge variant="outline" className="bg-orange-500/10 text-orange-400 border-orange-500/30 gap-1 text-xs">
            <Sword className="w-3 h-3" />
            +{plan.weapon_count} Arma{plan.weapon_count > 1 ? "s" : ""}
          </Badge>
        </div>
      )}
    </div>

    <div className="text-center mb-3 text-xs text-muted-foreground">
      Valor real: <span className="font-bold text-foreground">R$ {Number(plan.price).toFixed(2).replace(".", ",")}</span>
      <span className="ml-2 text-green-500 font-bold">GRÁTIS</span>
    </div>

    <Button
      className="w-full gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-bold"
      onClick={onTestPurchase}
      disabled={purchasing}
    >
      {purchasing ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin" />
          Processando...
        </>
      ) : (
        <>
          <Package className="w-4 h-4" />
          Compra Teste (Grátis)
        </>
      )}
    </Button>

    {plan.auto_activate && (
      <p className="text-[10px] text-center text-green-500 mt-1">⚡ Ativação automática</p>
    )}
  </div>
);

export default AdminGmShop;
