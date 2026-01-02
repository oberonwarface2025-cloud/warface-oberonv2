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
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

const TERMS_VERSION = "1.0";

export const TermsNotice = () => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    checkTermsAcceptance();
  }, [user]);

  const checkTermsAcceptance = async () => {
    if (!user) {
      // Check localStorage for non-logged users
      const localAccepted = localStorage.getItem("terms_accepted_version");
      if (localAccepted === TERMS_VERSION) {
        setOpen(false);
      } else {
        setOpen(true);
      }
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("terms_accepted_at, terms_version")
        .eq("id", user.id)
        .single();

      if (error) throw error;

      if (data?.terms_version === TERMS_VERSION) {
        setOpen(false);
      } else {
        setOpen(true);
      }
    } catch (error) {
      console.error("Error checking terms:", error);
      setOpen(true);
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async () => {
    if (user) {
      try {
        await supabase
          .from("profiles")
          .update({
            terms_accepted_at: new Date().toISOString(),
            terms_version: TERMS_VERSION,
          })
          .eq("id", user.id);
      } catch (error) {
        console.error("Error saving terms acceptance:", error);
      }
    } else {
      localStorage.setItem("terms_accepted_version", TERMS_VERSION);
    }

    setOpen(false);

    // Notify other components (e.g., raffle popup) that Terms are accepted
    window.dispatchEvent(new Event("termsAccepted"));
  };

  const handleViewTerms = () => {
    setOpen(false);
    navigate("/eula");
  };

  if (loading) return null;

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent 
        className="sm:max-w-md border-primary/30 bg-background/95 backdrop-blur-sm transition-all duration-500 ease-out" 
        onPointerDownOutside={(e) => e.preventDefault()}
      >
        <DialogHeader className="text-center">
          <div 
            className="flex justify-center mb-4 opacity-0 translate-y-2"
            style={{ 
              animation: "fadeSlideIn 0.5s ease-out 0.1s forwards"
            }}
          >
            <div className="p-3 rounded-full bg-primary/20 border border-primary/30 transition-transform duration-300 hover:scale-110">
              <Shield className="h-8 w-8 text-primary" />
            </div>
          </div>
          <DialogTitle 
            className="text-xl font-bold opacity-0 translate-y-2"
            style={{ animation: "fadeSlideIn 0.5s ease-out 0.2s forwards" }}
          >
            Aviso de Termos
          </DialogTitle>
          <DialogDescription 
            className="text-muted-foreground pt-2 opacity-0 translate-y-2"
            style={{ animation: "fadeSlideIn 0.5s ease-out 0.3s forwards" }}
          >
            Ao continuar navegando em nosso site, você concorda com nossos{" "}
            <span className="text-primary font-medium">Termos de Uso</span> e{" "}
            <span className="text-primary font-medium">Regras do Servidor</span>.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter 
          className="flex flex-col sm:flex-row gap-2 mt-4 opacity-0 translate-y-2"
          style={{ animation: "fadeSlideIn 0.5s ease-out 0.4s forwards" }}
        >
          <Button
            variant="outline"
            onClick={handleViewTerms}
            className="flex-1 transition-all duration-300 hover:scale-105 active:scale-95"
          >
            Ver Termos
          </Button>
          <Button
            onClick={handleAccept}
            className="flex-1 bg-primary hover:bg-primary/90 transition-all duration-300 hover:scale-105 active:scale-95"
          >
            Aceito e Concordo
          </Button>
        </DialogFooter>
      </DialogContent>
      <style>{`
        @keyframes fadeSlideIn {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </Dialog>
  );
};
