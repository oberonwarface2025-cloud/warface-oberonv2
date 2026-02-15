import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, User, Check, Loader2, XCircle, CheckCircle } from "lucide-react";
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
  const [validating, setValidating] = useState(false);
  const [validationResult, setValidationResult] = useState<{ valid: boolean; message?: string } | null>(null);

  useEffect(() => {
    setNick(currentNick || "");
    setValidationResult(null);
  }, [currentNick, open]);

  const validateNickOnServer = async (nickToValidate: string) => {
    if (nickToValidate.trim().length < 3) {
      setValidationResult(null);
      return;
    }

    setValidating(true);
    setValidationResult(null);

    try {
      const { data, error } = await supabase.functions.invoke("validate-player-nick", {
        body: { nick: nickToValidate.trim() },
      });

      if (error) {
        console.error("Validation error:", error);
        // On error, allow (don't block)
        setValidationResult({ valid: true, message: "Não foi possível verificar no servidor" });
        return;
      }

      setValidationResult({
        valid: data.valid,
        message: data.valid ? "Jogador encontrado no servidor ✓" : data.error || "Jogador não encontrado no servidor",
      });
    } catch (err) {
      console.error("Validation error:", err);
      setValidationResult({ valid: true, message: "Não foi possível verificar no servidor" });
    } finally {
      setValidating(false);
    }
  };

  const handleConfirm = async () => {
    if (!nick.trim()) {
      toast.error("Digite seu nick do jogo");
      return;
    }

    if (nick.trim().length < 3) {
      toast.error("O nick deve ter no mínimo 3 caracteres");
      return;
    }

    // If not validated yet, validate first
    if (!validationResult) {
      await validateNickOnServer(nick);
      return;
    }

    // If validation failed, block
    if (!validationResult.valid) {
      toast.error("Nick não encontrado no servidor. Verifique e tente novamente.");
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

  const handleNickChange = (value: string) => {
    setNick(value);
    setValidationResult(null);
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
              onChange={(e) => handleNickChange(e.target.value)}
              placeholder="Digite exatamente como aparece no jogo"
              className="text-center text-lg font-medium"
              maxLength={50}
            />
            <p className="text-xs text-muted-foreground text-center">
              Copie e cole diretamente do jogo para evitar erros
            </p>
          </div>

          {/* Validation result feedback */}
          {validating && (
            <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" />
              Verificando nick no servidor...
            </div>
          )}

          {validationResult && !validating && (
            <Alert variant={validationResult.valid ? "default" : "destructive"} className={validationResult.valid ? "border-green-500/50 bg-green-500/10" : ""}>
              {validationResult.valid ? (
                <CheckCircle className="h-4 w-4 text-green-500" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              <AlertDescription className={validationResult.valid ? "text-green-300" : ""}>
                {validationResult.message}
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter className="flex flex-col gap-2 sm:flex-col">
          {!validationResult || !validationResult.valid ? (
            <Button
              onClick={() => validateNickOnServer(nick)}
              disabled={validating || nick.trim().length < 3}
              className="w-full gap-2"
              variant="outline"
            >
              {validating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Verificando...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  Verificar Nick no Servidor
                </>
              )}
            </Button>
          ) : null}
          
          <Button
            onClick={handleConfirm}
            disabled={loading || validating || !validationResult?.valid}
            className="w-full gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Salvando...
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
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
