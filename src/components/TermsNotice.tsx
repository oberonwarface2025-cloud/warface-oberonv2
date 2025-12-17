import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Shield } from "lucide-react";

const TERMS_ACCEPTED_KEY = "warface_terms_accepted";

export const TermsNotice = () => {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const accepted = localStorage.getItem(TERMS_ACCEPTED_KEY);
    if (!accepted) {
      setOpen(true);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem(TERMS_ACCEPTED_KEY, "true");
    setOpen(false);
  };

  const handleViewTerms = () => {
    localStorage.setItem(TERMS_ACCEPTED_KEY, "true");
    setOpen(false);
    navigate("/eula");
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md border-primary/30 bg-background/95 backdrop-blur-sm" onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="p-3 rounded-full bg-primary/20 border border-primary/30">
              <Shield className="h-8 w-8 text-primary" />
            </div>
          </div>
          <DialogTitle className="text-xl font-bold">Aviso de Termos</DialogTitle>
          <DialogDescription className="text-muted-foreground pt-2">
            Ao continuar navegando em nosso site, você concorda com nossos{" "}
            <span className="text-primary font-medium">Termos de Uso</span> e{" "}
            <span className="text-primary font-medium">Regras do Servidor</span>.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex flex-col sm:flex-row gap-2 mt-4">
          <Button
            variant="outline"
            onClick={handleViewTerms}
            className="flex-1"
          >
            Ver Termos
          </Button>
          <Button
            onClick={handleAccept}
            className="flex-1 bg-primary hover:bg-primary/90"
          >
            Aceito e Concordo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
