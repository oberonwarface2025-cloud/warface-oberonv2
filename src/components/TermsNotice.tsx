import { useState } from "react";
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

export const TermsNotice = () => {
  const [open, setOpen] = useState(true);
  const navigate = useNavigate();

  const handleAccept = () => {
    setOpen(false);
  };

  const handleViewTerms = () => {
    setOpen(false);
    navigate("/eula");
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent 
        className="sm:max-w-md border-primary/30 bg-background/95 backdrop-blur-sm animate-scale-in" 
        onPointerDownOutside={(e) => e.preventDefault()}
      >
        <DialogHeader className="text-center">
          <div className="flex justify-center mb-4 animate-fade-in" style={{ animationDelay: "0.1s" }}>
            <div className="p-3 rounded-full bg-primary/20 border border-primary/30">
              <Shield className="h-8 w-8 text-primary" />
            </div>
          </div>
          <DialogTitle className="text-xl font-bold animate-fade-in" style={{ animationDelay: "0.2s" }}>
            Aviso de Termos
          </DialogTitle>
          <DialogDescription className="text-muted-foreground pt-2 animate-fade-in" style={{ animationDelay: "0.3s" }}>
            Ao continuar navegando em nosso site, você concorda com nossos{" "}
            <span className="text-primary font-medium">Termos de Uso</span> e{" "}
            <span className="text-primary font-medium">Regras do Servidor</span>.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex flex-col sm:flex-row gap-2 mt-4 animate-fade-in" style={{ animationDelay: "0.4s" }}>
          <Button
            variant="outline"
            onClick={handleViewTerms}
            className="flex-1 hover-scale"
          >
            Ver Termos
          </Button>
          <Button
            onClick={handleAccept}
            className="flex-1 bg-primary hover:bg-primary/90 hover-scale"
          >
            Aceito e Concordo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
