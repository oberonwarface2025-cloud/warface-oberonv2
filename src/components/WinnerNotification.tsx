import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Trophy, Gift, Key, Copy, PartyPopper, Sparkles } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface WinningPackage {
  id: string;
  pin_confirmed: boolean;
  shop_plan_id: string;
  shop_plan?: {
    name: string;
    cash_amount: number;
    gp_amount: number;
    crown_amount: number;
  };
  cash_pin?: {
    pin_code: string;
    currency_type: string;
  };
}

const WinnerNotification = () => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [winningPackages, setWinningPackages] = useState<WinningPackage[]>([]);

  useEffect(() => {
    if (user) {
      checkForWins();
    }
  }, [user]);

  // Real-time subscription for PIN confirmation
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('winner-notifications-realtime')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'raffle_packages',
          filter: `winner_user_id=eq.${user.id}`
        },
        (payload: any) => {
          console.log("Raffle package update for winner:", payload);
          // When pin_confirmed changes to true, show notification immediately
          if (payload.new.pin_confirmed === true) {
            fetchAndShowWin(payload.new.id);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const fetchAndShowWin = async (packageId: string) => {
    if (!user) return;

    try {
      const { data: pkg } = await supabase
        .from("raffle_packages")
        .select("id, pin_confirmed, shop_plan_id, pin_awarded_id")
        .eq("id", packageId)
        .single();

      if (!pkg) return;

      // Check if already shown
      const shownWins = JSON.parse(localStorage.getItem("shownWinPackages") || "[]");
      if (shownWins.includes(pkg.id)) return;

      // Fetch plan details
      const { data: planData } = await supabase
        .from("shop_plans")
        .select("id, name, cash_amount, gp_amount, crown_amount")
        .eq("id", pkg.shop_plan_id)
        .single();

      // Fetch PIN if awarded
      let pinData = null;
      if (pkg.pin_awarded_id) {
        const { data } = await supabase
          .from("cash_pins")
          .select("id, pin_code, currency_type")
          .eq("id", pkg.pin_awarded_id)
          .single();
        pinData = data;
      }

      const enrichedPackage = {
        ...pkg,
        shop_plan: planData,
        cash_pin: pinData
      };

      setWinningPackages([enrichedPackage]);
      setIsOpen(true);

      // Play sound effect
      try {
        const audio = new Audio("data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2teleAI");
        audio.volume = 0.3;
        audio.play().catch(() => {});
      } catch {}
    } catch (error) {
      console.error("Error fetching win:", error);
    }
  };

  const checkForWins = async () => {
    if (!user) return;

    // Check for confirmed wins that haven't been shown yet
    const shownWins = JSON.parse(localStorage.getItem("shownWinPackages") || "[]");

    const { data: packages } = await supabase
      .from("raffle_packages")
      .select("id, pin_confirmed, shop_plan_id, pin_awarded_id")
      .eq("winner_user_id", user.id)
      .eq("pin_confirmed", true);

    if (!packages || packages.length === 0) return;

    // Filter out already shown
    const newWins = packages.filter(p => !shownWins.includes(p.id));
    
    if (newWins.length === 0) return;

    // Fetch plan and pin details
    const planIds = newWins.map(p => p.shop_plan_id);
    const pinIds = newWins.map(p => p.pin_awarded_id).filter(Boolean);

    const [plansResult, pinsResult] = await Promise.all([
      supabase.from("shop_plans").select("id, name, cash_amount, gp_amount, crown_amount").in("id", planIds),
      pinIds.length > 0 ? supabase.from("cash_pins").select("id, pin_code, currency_type").in("id", pinIds) : { data: [] }
    ]);

    const enrichedPackages = newWins.map(pkg => ({
      ...pkg,
      shop_plan: plansResult.data?.find(p => p.id === pkg.shop_plan_id),
      cash_pin: pinsResult.data?.find((p: any) => p.id === pkg.pin_awarded_id)
    }));

    setWinningPackages(enrichedPackages);
    setIsOpen(true);
  };

  const handleClose = () => {
    // Mark these wins as shown
    const shownWins = JSON.parse(localStorage.getItem("shownWinPackages") || "[]");
    const newShown = [...shownWins, ...winningPackages.map(p => p.id)];
    localStorage.setItem("shownWinPackages", JSON.stringify(newShown));
    
    setIsOpen(false);
    setWinningPackages([]);
  };

  const copyPin = async (pin: string) => {
    try {
      await navigator.clipboard.writeText(pin);
      toast({ title: "PIN copiado!" });
    } catch (error) {
      toast({ title: "Erro ao copiar", variant: "destructive" });
    }
  };

  if (winningPackages.length === 0) return null;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-center gap-2 text-2xl text-center">
            <Trophy className="w-8 h-8 text-yellow-500 animate-bounce" />
            <span className="bg-gradient-to-r from-yellow-500 to-primary bg-clip-text text-transparent">
              Parabéns! Você Ganhou!
            </span>
            <PartyPopper className="w-8 h-8 text-primary animate-bounce" />
          </DialogTitle>
          <DialogDescription className="text-center">
            Seu prêmio foi confirmado!
          </DialogDescription>
        </DialogHeader>

        <div className="py-6 space-y-4">
          <div className="flex justify-center">
            <Sparkles className="w-16 h-16 text-yellow-500 animate-pulse" />
          </div>

          <p className="text-center text-muted-foreground">
            Você foi sorteado e seu prêmio foi liberado!
          </p>

          {winningPackages.map((pkg) => (
            <div
              key={pkg.id}
              className="p-4 bg-gradient-to-r from-yellow-500/10 to-green-500/10 border border-green-500/30 rounded-lg"
            >
              <div className="flex items-center gap-2 mb-3">
                <Gift className="w-5 h-5 text-primary" />
                <span className="font-bold text-lg">{pkg.shop_plan?.name}</span>
              </div>
              
              <div className="text-sm text-muted-foreground mb-3">
                {pkg.shop_plan?.cash_amount && pkg.shop_plan.cash_amount > 0 && `${pkg.shop_plan.cash_amount} CASH `}
                {pkg.shop_plan?.gp_amount && pkg.shop_plan.gp_amount > 0 && `${pkg.shop_plan.gp_amount} GP `}
                {pkg.shop_plan?.crown_amount && pkg.shop_plan.crown_amount > 0 && `${pkg.shop_plan.crown_amount} Crown`}
              </div>

              {pkg.cash_pin && (
                <div className="flex items-center justify-between p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Key className="w-5 h-5 text-green-500" />
                    <div>
                      <Badge className="mb-1 bg-green-500">{pkg.cash_pin.currency_type}</Badge>
                      <p className="text-xl font-bold text-green-500">{pkg.cash_pin.pin_code}</p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyPin(pkg.cash_pin!.pin_code)}
                    className="gap-1"
                  >
                    <Copy className="w-4 h-4" />
                    Copiar
                  </Button>
                </div>
              )}
            </div>
          ))}

          <p className="text-center text-sm text-muted-foreground">
            Seu PIN também ficará disponível na página "Minhas Compras"
          </p>
        </div>

        <DialogFooter>
          <Button onClick={handleClose} className="w-full gap-2">
            <Trophy className="w-4 h-4" />
            Entendido!
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default WinnerNotification;
