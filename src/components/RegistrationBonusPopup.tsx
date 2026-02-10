import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Gift, ExternalLink, PartyPopper, Sparkles } from "lucide-react";

const RegistrationBonusPopup = () => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [discordLink, setDiscordLink] = useState("");
  const [welcomeMessage, setWelcomeMessage] = useState("");

  useEffect(() => {
    if (user) {
      checkForBonus();
    }
  }, [user]);

  const checkForBonus = async () => {
    if (!user) return;

    const shownKey = `bonus_shown_${user.id}`;
    if (localStorage.getItem(shownKey)) return;

    // Check if system is enabled and get settings
    const { data: settings } = await supabase
      .from("registration_bonus_settings")
      .select("is_enabled, welcome_message, discord_link, enabled_at")
      .eq("id", "00000000-0000-0000-0000-000000000001")
      .maybeSingle();

    if (!settings?.is_enabled || !settings?.discord_link) return;

    // Only show for accounts created AFTER the system was enabled
    if (settings.enabled_at && user.created_at) {
      const userCreatedAt = new Date(user.created_at);
      const enabledAt = new Date(settings.enabled_at);
      if (userCreatedAt < enabledAt) return;
    }

    setDiscordLink(settings.discord_link);
    setWelcomeMessage(settings.welcome_message || "Parabéns! Resgate sua recompensa no Discord!");
    setIsOpen(true);
  };

  const handleRedirect = () => {
    if (user) {
      localStorage.setItem(`bonus_shown_${user.id}`, "true");
    }
    window.open(discordLink, "_blank");
    setIsOpen(false);
  };

  const handleClose = () => {
    if (user) {
      localStorage.setItem(`bonus_shown_${user.id}`, "true");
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
              Recompensa de Boas-Vindas!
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
            <p className="font-bold text-lg mb-2">🎁 Resgate sua recompensa no Discord!</p>
            <p className="text-sm text-muted-foreground mb-4">
              Clique no botão abaixo para ser redirecionado ao nosso Discord e solicitar sua recompensa.
            </p>
          </div>

          <Button
            onClick={handleRedirect}
            className="w-full gap-2 text-lg py-6 animate-pulse bg-gradient-to-r from-primary to-yellow-500 hover:from-primary/90 hover:to-yellow-500/90 font-bold shadow-lg shadow-primary/30"
            size="lg"
          >
            <ExternalLink className="w-6 h-6" />
            Resgatar no Discord
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default RegistrationBonusPopup;
