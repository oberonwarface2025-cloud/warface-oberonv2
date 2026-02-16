import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, User, Check, ShieldAlert } from "lucide-react";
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
          <DialogTitle className="flex items-center gap-2 text-xl">
            <ShieldAlert className="w-6 h-6 text-destructive" />
            CONFIRME SEU NICK DO JOGO
          </DialogTitle>
          <DialogDescription className="text-base">
            O nick informado será usado para creditar o Cash na sua conta. Se estiver errado, <strong className="text-destructive">o crédito não cairá automaticamente</strong> e você terá que abrir um ticket no Discord para solicitar a correção.
          </DialogDescription>
        </DialogHeader>

        <Alert variant="destructive" className="border-destructive/50 bg-destructive/10">
          <AlertTriangle className="h-5 w-5" />
          <AlertDescription className="text-sm font-semibold">
            ⚠️ ATENÇÃO: Digite o nick EXATAMENTE como aparece no jogo! Se o nick estiver incorreto, o Cash não será creditado e você precisará aguardar atendimento abrindo um ticket no Discord informando o ocorrido.
          </AlertDescription>
        </Alert>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="nick" className="text-base font-bold flex items-center gap-2">
              <User className="w-4 h-4" />
              Seu Nick no Jogo (OBRIGATÓRIO)
            </Label>
            <Input
              id="nick"
              value={nick}
              onChange={(e) => setNick(e.target.value)}
              placeholder="Digite exatamente como aparece no jogo"
              className="text-center text-lg font-bold h-14 border-2 border-primary/50 focus:border-primary"
              maxLength={50}
            />
            <p className="text-xs text-muted-foreground text-center">
              Copie e cole diretamente do jogo para evitar erros
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button onClick={handleConfirm} disabled={loading || !nick.trim()} className="w-full gap-2 h-12 text-base font-bold">
            {loading ? (
              <>Salvando...</>
            ) : (
              <>
                <Check className="w-5 h-5" />
                Confirmar Nick e Comprar
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default NickVerificationModal;
