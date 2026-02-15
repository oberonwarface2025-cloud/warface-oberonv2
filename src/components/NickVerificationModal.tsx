import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, User, Check } from "lucide-react";
import { toast } from "sonner";

interface NickVerificationModalProps {
  open: boolean;
  onClose: () => void;
  currentNick: string | null;
  userId: string;
}

const NickVerificationModal = ({ open, onClose, currentNick, userId }: NickVerificationModalProps) => {
  const [nick, setNick] = useState(currentNick || "");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setNick(currentNick || "");
  }, [currentNick]);

  const handleConfirm = async () => {
    if (!nick.trim()) {
      toast.error("Digite seu nick do jogo");
      return;
    }

    if (nick.trim().length < 3) {
      toast.error("O nick deve ter no mínimo 3 caracteres");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ 
          nick: nick.trim(),
          nick_confirmed: true,
          updated_at: new Date().toISOString()
        })
        .eq("id", userId);

      if (error) throw error;

      toast.success("Nick confirmado com sucesso!");
      onClose();
    } catch (error) {
      console.error("Error updating nick:", error);
      toast.error("Erro ao atualizar nick");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md" onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="w-5 h-5 text-primary" />
            Confirme seu Nick do Jogo
          </DialogTitle>
          <DialogDescription>
            Para prosseguir com a compra, confirme que seu nick cadastrado é <strong>exatamente igual</strong> ao seu nick no jogo. Caso contrário, o crédito não será realizado.
          </DialogDescription>
        </DialogHeader>

        <Alert variant="destructive" className="border-yellow-500/50 bg-yellow-500/10">
          <AlertTriangle className="h-4 w-4 text-yellow-500" />
          <AlertDescription className="text-yellow-200">
            <strong>Atenção:</strong> Se o nick estiver diferente do jogo, o Cash não poderá ser creditado!
          </AlertDescription>
        </Alert>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="nick">Seu Nick no Jogo</Label>
            <Input
              id="nick"
              value={nick}
              onChange={(e) => setNick(e.target.value)}
              placeholder="Digite exatamente como aparece no jogo"
              className="text-center text-lg font-medium"
              maxLength={50}
            />
            <p className="text-xs text-muted-foreground text-center">
              Copie e cole diretamente do jogo para evitar erros
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button onClick={handleConfirm} disabled={loading} className="w-full gap-2">
            {loading ? (
              <>Salvando...</>
            ) : (
              <>
                <Check className="w-4 h-4" />
                Confirmar Nick
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default NickVerificationModal;
