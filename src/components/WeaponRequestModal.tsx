import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Sword, Send, Info } from "lucide-react";
import { toast } from "sonner";

interface WeaponRequestModalProps {
  open: boolean;
  onClose: () => void;
  playerNick: string;
  planName: string;
}

const WeaponRequestModal = ({ open, onClose, playerNick, planName }: WeaponRequestModalProps) => {
  const [weaponName, setWeaponName] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!weaponName.trim()) {
      toast.error("Digite o nome da arma desejada");
      return;
    }

    setLoading(true);
    try {
      // Send weapon request notification to Telegram
      const { error } = await supabase.functions.invoke("telegram-weapon-request", {
        body: {
          weaponName: weaponName.trim(),
          playerNick,
          planName,
          requestDate: new Date().toISOString()
        }
      });

      if (error) throw error;

      toast.success("Solicitação de arma enviada com sucesso!");
      setWeaponName("");
      onClose();
    } catch (error) {
      console.error("Error sending weapon request:", error);
      toast.error("Erro ao enviar solicitação. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setWeaponName("");
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sword className="w-5 h-5 text-primary" />
            Solicitar Arma Permanente
          </DialogTitle>
          <DialogDescription>
            Este pacote inclui uma arma permanente à sua escolha. Digite o nome exato da arma que deseja receber.
          </DialogDescription>
        </DialogHeader>

        <Alert className="border-primary/50 bg-primary/10">
          <Info className="h-4 w-4 text-primary" />
          <AlertDescription>
            <strong>Pacote:</strong> {planName}
            <br />
            <strong>Nick:</strong> {playerNick}
          </AlertDescription>
        </Alert>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="weapon">Nome da Arma Desejada</Label>
            <Input
              id="weapon"
              value={weaponName}
              onChange={(e) => setWeaponName(e.target.value)}
              placeholder="Ex: AK-47 Gold, M4A1 Custom, etc."
              className="text-center"
              maxLength={100}
            />
            <p className="text-xs text-muted-foreground text-center">
              Digite o nome completo da arma como aparece no jogo
            </p>
          </div>
        </div>

        <DialogFooter className="flex gap-2 sm:gap-0">
          <Button variant="outline" onClick={handleClose} disabled={loading}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={loading} className="gap-2">
            {loading ? (
              <>Enviando...</>
            ) : (
              <>
                <Send className="w-4 h-4" />
                Enviar Solicitação
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default WeaponRequestModal;
