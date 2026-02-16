import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Coins, Crown, Sword, ShieldAlert, Loader2, Check, User, Sparkles, Package
} from "lucide-react";
import { GpIcon } from "@/components/icons/GpIcon";
import { toast } from "sonner";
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

  useEffect(() => {
    fetchPlans();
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

  const fetchUserProfile = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("nick, nick_confirmed")
        .eq("id", user.id)
        .maybeSingle();
      if (!error && data) {
        setUserNick(data.nick);
        setNickConfirmed(data.nick_confirmed || false);
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
    }
  };

  const handleTestPurchase = (plan: ShopPlan) => {
    // Always ask for nick confirmation first
    setSelectedPlan(plan);
    setSelectedWeapons([]);
    setShowNickVerification(true);
  };

  const onNickConfirmed = () => {
    setShowNickVerification(false);
    setNickConfirmed(true);
    fetchUserProfile();

    if (!selectedPlan) return;

    // If plan has permanent weapons, show weapon selection
    if (selectedPlan.has_permanent_weapons) {
      setShowWeaponSelection(true);
      return;
    }

    // Otherwise execute test purchase directly
    executeTestPurchase(selectedPlan, []);
  };

  const handleWeaponsSelected = (weapons: SelectedWeapon[]) => {
    setSelectedWeapons(weapons);
    setShowWeaponSelection(false);
    if (selectedPlan) {
      executeTestPurchase(selectedPlan, weapons);
    }
  };

  const executeTestPurchase = async (plan: ShopPlan, weapons: SelectedWeapon[]) => {
    if (!user) return;
    setPurchasing(plan.id);

    try {
      // Create test purchase (approved immediately, no payment)
      const { data: purchase, error: purchaseError } = await supabase
        .from("purchases")
        .insert({
          user_id: user.id,
          shop_plan_id: plan.id,
          payment_status: "approved",
          is_test: true,
          payment_id: `GM_TEST_${Date.now()}`
        })
        .select()
        .single();

      if (purchaseError) throw purchaseError;

      // If sponsor plan, create sponsor subscription
      if (plan.plan_type === "sponsor") {
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 30);
        const { error: subError } = await supabase
          .from("sponsor_subscriptions")
          .insert({
            user_id: user.id,
            shop_plan_id: plan.id,
            purchase_id: purchase.id,
            status: "active",
            started_at: new Date().toISOString(),
            expires_at: expiresAt.toISOString(),
            weapons_selected: weapons.length > 0 ? (weapons as any) : null,
            weapons_claimed: weapons.length > 0,
          });
        if (subError) console.error("Error creating sponsor subscription:", subError);
      }

      // If plan has weapons, create weapon request + telegram notify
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

        await supabase.functions.invoke("telegram-weapon-request", {
          body: {
            playerNick: userNick || user.email,
            planName: plan.name,
            planPrice: Number(plan.price),
            cashAmount: plan.cash_amount,
            crownAmount: plan.crown_amount,
            gpAmount: plan.gp_amount,
            weapons,
            requestDate: new Date().toISOString(),
            isTest: true,
            weaponRequestId: weaponRequest?.id,
            isSponsor: plan.plan_type === "sponsor",
          },
        });
      } else {
        // Send telegram notification for cash plan
        await supabase.functions.invoke("telegram-notify", {
          body: {
            planName: plan.name,
            price: Number(plan.price),
            playerNick: userNick || "Não informado",
            paymentMethod: "teste_gm",
            purchaseDate: new Date().toISOString(),
            cashAmount: plan.cash_amount,
            crownAmount: plan.crown_amount,
            gpAmount: plan.gp_amount,
            hasWeapons: plan.has_permanent_weapons,
            weaponCount: plan.weapon_count,
            isTest: true,
            isSponsor: plan.plan_type === "sponsor",
          },
        });
      }

      toast.success("✅ Compra de teste realizada! O Cash será creditado normalmente.");
      setSelectedWeapons([]);
    } catch (error: any) {
      console.error("Error creating test purchase:", error);
      toast.error(error.message || "Erro ao criar compra de teste");
    } finally {
      setPurchasing(null);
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
        <ShieldAlert className="h-5 w-5 text-orange-400" />
        <AlertDescription className="text-sm">
          <strong>Loja exclusiva para GMs.</strong> Aqui você pode simular compras sem precisar pagar.
          O fluxo é idêntico ao da loja real: digite o nick e receba o Cash normalmente para testar.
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
  <div className="relative rounded-xl border border-border/50 bg-card p-4 hover:border-orange-500/50 transition-colors">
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
    </div>

    <Button
      className="w-full gap-2 bg-orange-500 hover:bg-orange-600 text-white font-bold"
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
  </div>
);

export default AdminGmShop;

