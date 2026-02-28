import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Gift, PartyPopper, Sparkles, ShoppingCart } from "lucide-react";
import { useNavigate } from "react-router-dom";

const RegistrationBonusPopup = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [welcomeMessage, setWelcomeMessage] = useState("");

  useEffect(() => {
    if (user) {
      checkForBonus();
    }
  }, [user]);

  const checkForBonus = async () => {
    if (!user) return;

    const shownKey = `first_purchase_bonus_shown_${user.id}`;
    if (localStorage.getItem(shownKey)) return;

    // Check if system is enabled
    const { data: settings } = await supabase
      .from("registration_bonus_settings")
      .select("is_enabled, welcome_message, enabled_at")
      .eq("id", "00000000-0000-0000-0000-000000000001")
      .maybeSingle();

    if (!settings?.is_enabled) return;

    // Only show for accounts created AFTER the system was enabled
    if (settings.enabled_at && user.created_at) {
      const userCreatedAt = new Date(user.created_at);
      const enabledAt = new Date(settings.enabled_at);
      if (userCreatedAt < enabledAt) return;
    }

    // Check if user already has approved purchases (not eligible)
    const { count } = await supabase
      .from("purchases")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("payment_status", "approved");

    if (count && count > 0) {
      localStorage.setItem(shownKey, "true");
      return;
    }

    setWelcomeMessage(settings.welcome_message || "Faça sua primeira compra e ganhe um bônus de 30k!");
    setIsOpen(true);
  };

  const handleGoToShop = () => {
    if (user) {
      localStorage.setItem(`first_purchase_bonus_shown_${user.id}`, "true");
    }
    setIsOpen(false);
    navigate("/shop");
  };

  const handleClose = () => {
    if (user) {
      localStorage.setItem(`first_purchase_bonus_shown_${user.id}`, "true");
    }
    setIsOpen(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) handleClose(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-center gap-2 text-2xl text-center">
            <Gift className="w-8 h-8 text-primary animate-bounce" />
            <span className="bg-gradient-to-r from-primary to-yellow-500 bg-clip-text text-transparent">
              Bônus de Primeira Compra!
            </span>
            <PartyPopper className="w-8 h-8 text-yellow-500 animate-bounce" />
          </DialogTitle>
          <DialogDescription className="text-center">
            {welcomeMessage}
          </DialogDescription>
        </DialogHeader>

        <div className="py-6 space-y-4">
          <div className="flex justify-center">
            <Sparkles className="w-16 h-16 text-yellow-500 animate-pulse" />
          </div>

          <div className="p-4 bg-gradient-to-r from-primary/10 to-yellow-500/10 border border-primary/30 rounded-lg text-center">
            <Gift className="w-10 h-10 text-primary mx-auto mb-3 animate-bounce" />
            <p className="font-bold text-lg mb-2">🎁 Ganhe 30k de bônus na primeira compra!</p>
            <p className="text-sm text-muted-foreground mb-2">
              Ao realizar sua primeira compra, você receberá automaticamente um PIN de bônus adicional creditado na sua conta.
            </p>
            <p className="text-xs text-muted-foreground">
              ⚠️ O bônus é válido apenas 1 vez por nick do jogo.
            </p>
          </div>

          <Button
            onClick={handleGoToShop}
            className="w-full gap-2 text-lg py-6 animate-pulse bg-gradient-to-r from-primary to-yellow-500 hover:from-primary/90 hover:to-yellow-500/90 font-bold shadow-lg shadow-primary/30"
            size="lg"
          >
            <ShoppingCart className="w-6 h-6" />
            Ir para a Loja
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default RegistrationBonusPopup;
