import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Gift, Key, Copy, PartyPopper, Sparkles } from "lucide-react";
import { toast } from "@/hooks/use-toast";

const RegistrationBonusPopup = () => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [bonusData, setBonusData] = useState<{
    pin_code: string;
    cash_amount: number;
    gp_amount: number;
    crown_amount: number;
    welcome_message: string;
  } | null>(null);

  useEffect(() => {
    if (user) {
      checkForBonus();
    }
  }, [user]);

  const checkForBonus = async () => {
    if (!user) return;

    const shownKey = `bonus_shown_${user.id}`;
    if (localStorage.getItem(shownKey)) return;

    const { data: bonus } = await supabase
      .from("user_registration_bonus")
      .select("id, pin_id, claimed_at, is_blocked")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!bonus || !bonus.pin_id || bonus.is_blocked) return;

    const { data: pin } = await supabase
      .from("registration_bonus_pins")
      .select("pin_code, cash_amount, gp_amount, crown_amount")
      .eq("id", bonus.pin_id)
      .maybeSingle();

    if (!pin) return;

    const { data: settings } = await supabase
      .from("registration_bonus_settings")
      .select("welcome_message")
      .eq("id", "00000000-0000-0000-0000-000000000001")
      .maybeSingle();

    setBonusData({
      ...pin,
      welcome_message: settings?.welcome_message || "Parabéns! Você recebeu um bônus de boas-vindas!",
    });
    setIsOpen(true);
  };

  const handleClaim = () => {
    setClaimed(true);
  };

  const handleClose = () => {
    if (user) {
      localStorage.setItem(`bonus_shown_${user.id}`, "true");
    }
    setIsOpen(false);
  };

  const copyPin = async (pin: string) => {
    try {
      await navigator.clipboard.writeText(pin);
      toast({ title: "PIN copiado!" });
    } catch {
      toast({ title: "Erro ao copiar", variant: "destructive" });
    }
  };

  if (!bonusData) return null;

  const currencies = [
    { label: "CASH", amount: bonusData.cash_amount, color: "bg-green-500" },
    { label: "GP", amount: bonusData.gp_amount, color: "bg-blue-500" },
    { label: "CROWN", amount: bonusData.crown_amount, color: "bg-yellow-500" },
  ].filter(c => c.amount > 0);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-center gap-2 text-2xl text-center">
            <Gift className="w-8 h-8 text-primary animate-bounce" />
            <span className="bg-gradient-to-r from-primary to-yellow-500 bg-clip-text text-transparent">
              Bônus de Boas-Vindas!
            </span>
            <PartyPopper className="w-8 h-8 text-yellow-500 animate-bounce" />
          </DialogTitle>
          <DialogDescription className="text-center">
            {bonusData.welcome_message}
          </DialogDescription>
        </DialogHeader>

        <div className="py-6 space-y-4">
          {!claimed ? (
            <>
              <div className="flex justify-center">
                <Sparkles className="w-16 h-16 text-yellow-500 animate-pulse" />
              </div>

              <div className="p-4 bg-gradient-to-r from-primary/10 to-yellow-500/10 border border-primary/30 rounded-lg text-center">
                <Gift className="w-10 h-10 text-primary mx-auto mb-3 animate-bounce" />
                <p className="font-bold text-lg mb-2">Você ganhou um presente!</p>
                <div className="flex flex-wrap justify-center gap-2 mb-4">
                  {currencies.map(c => (
                    <Badge key={c.label} className={`${c.color} text-white`}>
                      {c.amount.toLocaleString()} {c.label}
                    </Badge>
                  ))}
                </div>
                <p className="text-sm text-muted-foreground mb-4">
                  Clique no botão abaixo para revelar seu PIN!
                </p>
              </div>

              <Button
                onClick={handleClaim}
                className="w-full gap-2 text-lg py-6 animate-pulse bg-gradient-to-r from-primary to-yellow-500 hover:from-primary/90 hover:to-yellow-500/90 font-bold shadow-lg shadow-primary/30"
                size="lg"
              >
                <Gift className="w-6 h-6" />
                🎁 Resgatar Prêmio 🎁
              </Button>
            </>
          ) : (
            <>
              <div className="flex justify-center">
                <PartyPopper className="w-16 h-16 text-yellow-500 animate-bounce" />
              </div>

              <div className="p-4 bg-gradient-to-r from-primary/10 to-yellow-500/10 border border-primary/30 rounded-lg animate-fade-in">
                <div className="flex items-center gap-2 mb-3">
                  <Gift className="w-5 h-5 text-primary" />
                  <span className="font-bold text-lg">Seu Presente de Registro</span>
                </div>

                <div className="flex flex-wrap gap-2 mb-3">
                  {currencies.map(c => (
                    <Badge key={c.label} className={`${c.color} text-white`}>
                      {c.amount.toLocaleString()} {c.label}
                    </Badge>
                  ))}
                </div>

                <div className="flex items-center justify-between p-3 bg-primary/10 border border-primary/30 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Key className="w-5 h-5 text-primary" />
                    <div>
                      <p className="text-xs text-muted-foreground">Seu PIN</p>
                      <p className="text-xl font-bold text-primary font-mono">{bonusData.pin_code}</p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyPin(bonusData.pin_code)}
                    className="gap-1"
                  >
                    <Copy className="w-4 h-4" />
                    Copiar
                  </Button>
                </div>
              </div>

              <p className="text-center text-sm text-muted-foreground">
                Use este PIN no jogo para resgatar seu bônus!
              </p>
            </>
          )}
        </div>

        {claimed && (
          <DialogFooter>
            <Button onClick={handleClose} className="w-full gap-2">
              <Gift className="w-4 h-4" />
              Entendido!
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default RegistrationBonusPopup;
