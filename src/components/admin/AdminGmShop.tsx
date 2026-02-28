import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Coins, Crown, Sword, ShieldAlert, Loader2, Check, User, Package, Copy, Gift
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
  const [showBonusChoice, setShowBonusChoice] = useState(false);
  const [pendingPlanForChoice, setPendingPlanForChoice] = useState<ShopPlan | null>(null);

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
    setPendingPlanForChoice(plan);
    setShowBonusChoice(true);
  };

  const handleBonusChoiceConfirm = (withBonus: boolean) => {
    setShowBonusChoice(false);
    if (!pendingPlanForChoice) return;
    setSelectedPlan({ ...pendingPlanForChoice, _testWithBonus: withBonus } as any);
    setSelectedWeapons([]);
    setShowNickVerification(true);
  };

  const onNickConfirmed = async () => {
    setShowNickVerification(false);
    setNickConfirmed(true);

    // Refresh nick
    if (user) {
      const { data } = await supabase
        .from("profiles")
        .select("nick, nick_confirmed")
        .eq("id", user.id)
        .maybeSingle();
      if (data?.nick) {
        setUserNick(data.nick);
        setNickConfirmed(data.nick_confirmed || false);
      }
    }

    if (!selectedPlan) return;

    if (selectedPlan.has_permanent_weapons) {
      setShowWeaponSelection(true);
      return;
    }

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
      // Call the backend edge function - same flow as the payment webhook
      const testWithBonus = (plan as any)._testWithBonus === true;
      const { data, error } = await supabase.functions.invoke("gm-test-purchase", {
        body: {
          shopPlanId: plan.id,
          selectedWeapons: plan.has_permanent_weapons ? weapons : null,
          testWithBonus,
        },
      });

      if (error) throw error;

      if (!data?.success) {
        throw new Error(data?.error || "Erro desconhecido");
      }

      // Show PINs
      if (data.assignedPins && data.assignedPins.length > 0 && showPinAfterPurchase) {
        setPurchasedPins(
          data.assignedPins.map((p: any) => ({ pin_code: p.pinCode, currency_type: p.currencyType }))
        );
        setPinDialog(true);
      }

      toast.success(data.message || "✅ Compra de teste realizada!");
      setSelectedWeapons([]);
      fetchPlans();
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

      <NickVerificationModal
        open={showNickVerification}
        onClose={onNickConfirmed}
        currentNick={userNick}
        userId={user?.id || ""}
      />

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

      {/* Bonus choice dialog */}
      <Dialog open={showBonusChoice} onOpenChange={setShowBonusChoice}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Gift className="w-5 h-5 text-yellow-500" />
              Tipo de Teste
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Como deseja testar a compra do plano <strong>{pendingPlanForChoice?.name}</strong>?
          </p>
          <div className="grid grid-cols-1 gap-3 pt-2">
            <Button
              onClick={() => handleBonusChoiceConfirm(true)}
              className="gap-2 bg-gradient-to-r from-primary to-yellow-500 hover:from-primary/90 hover:to-yellow-500/90"
            >
              <Gift className="w-4 h-4" />
              Compra com Bônus (1ª compra + 30k)
            </Button>
            <Button
              variant="outline"
              onClick={() => handleBonusChoiceConfirm(false)}
              className="gap-2"
            >
              <Package className="w-4 h-4" />
              Compra Normal (sem bônus)
            </Button>
          </div>
        </DialogContent>
      </Dialog>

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
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="font-bold text-sm">{plan.name}</h4>
        <Badge variant="outline" className="text-xs border-orange-500/50 text-orange-500">
          TESTE
        </Badge>
      </div>

      <div className="space-y-1">
        {plan.cash_amount > 0 && (
          <div className="flex items-center gap-1.5 text-xs">
            <Coins className="w-3.5 h-3.5 text-yellow-500" />
            <span>{plan.cash_amount.toLocaleString("pt-BR")} Cash</span>
          </div>
        )}
        {plan.crown_amount > 0 && (
          <div className="flex items-center gap-1.5 text-xs">
            <Crown className="w-3.5 h-3.5 text-purple-400" />
            <span>{plan.crown_amount.toLocaleString("pt-BR")} Crown</span>
          </div>
        )}
        {plan.gp_amount > 0 && (
          <div className="flex items-center gap-1.5 text-xs">
            <GpIcon className="w-3.5 h-3.5" />
            <span>{plan.gp_amount.toLocaleString("pt-BR")} GP</span>
          </div>
        )}
        {plan.has_permanent_weapons && (
          <div className="flex items-center gap-1.5 text-xs">
            <Sword className="w-3.5 h-3.5 text-red-400" />
            <span>{plan.weapon_count} Arma(s)</span>
          </div>
        )}
      </div>

      {plan.description && (
        <p className="text-xs text-muted-foreground">{plan.description}</p>
      )}

      <div className="flex items-center justify-between pt-2 border-t border-border/30">
        <span className="text-xs text-muted-foreground line-through">
          R$ {Number(plan.price).toFixed(2)}
        </span>
        <span className="text-sm font-bold text-green-500">GRÁTIS</span>
      </div>

      <Button
        className="w-full"
        size="sm"
        onClick={onTestPurchase}
        disabled={purchasing}
      >
        {purchasing ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin mr-1" />
            Processando...
          </>
        ) : (
          <>
            <Package className="w-4 h-4 mr-1" />
            Comprar (Teste)
          </>
        )}
      </Button>
    </div>
  </div>
);

export default AdminGmShop;
