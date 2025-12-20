import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Package, Key, Copy, Clock, CheckCircle, XCircle, AlertCircle } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { toast } from "sonner";

interface Purchase {
  id: string;
  shop_plan_id: string;
  payment_status: string;
  created_at: string;
  cash_pin_id: string | null;
  shop_plans: {
    name: string;
    cash_amount: number;
    price: number;
  };
  cash_pins: {
    pin_code: string;
  } | null;
}

const MyPurchases = () => {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);
  
  const { theme } = useTheme();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const isCombat = theme === "combat";

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth");
      return;
    }
    
    if (user) {
      fetchPurchases();
    }
  }, [user, authLoading]);

  const fetchPurchases = async () => {
    try {
      const { data, error } = await supabase
        .from("purchases")
        .select(`
          *,
          shop_plans (name, cash_amount, price),
          cash_pins (pin_code)
        `)
        .eq("payment_status", "approved")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setPurchases((data as Purchase[]) || []);
    } catch (error) {
      console.error("Error fetching purchases:", error);
      toast.error("Erro ao carregar compras");
    } finally {
      setLoading(false);
    }
  };

  const copyPin = async (pin: string) => {
    try {
      await navigator.clipboard.writeText(pin);
      toast.success("PIN copiado!");
    } catch (error) {
      toast.error("Erro ao copiar");
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return (
          <Badge className="bg-green-500/20 text-green-500 border-green-500/30">
            <CheckCircle className="w-3 h-3 mr-1" />
            Aprovado
          </Badge>
        );
      case "pending":
        return (
          <Badge className="bg-yellow-500/20 text-yellow-500 border-yellow-500/30">
            <Clock className="w-3 h-3 mr-1" />
            Pendente
          </Badge>
        );
      case "rejected":
      case "cancelled":
        return (
          <Badge className="bg-red-500/20 text-red-500 border-red-500/30">
            <XCircle className="w-3 h-3 mr-1" />
            Cancelado
          </Badge>
        );
      case "error_no_pins":
        return (
          <Badge className="bg-orange-500/20 text-orange-500 border-orange-500/30">
            <AlertCircle className="w-3 h-3 mr-1" />
            Sem PINs
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary">
            {status}
          </Badge>
        );
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (authLoading || loading) {
    return (
      <div className={`min-h-screen bg-background ${isCombat ? "scanlines" : ""}`}>
        <Header />
        <div className="container mx-auto px-4 pt-24 pb-12 text-center">
          <div className={`animate-pulse ${isCombat ? "font-mono text-primary" : ""}`}>
            Carregando...
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-background ${isCombat ? "scanlines" : ""}`}>
      <Header />
      
      <main className="container mx-auto px-4 pt-24 pb-12">
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate("/shop")}
            className={`mb-4 gap-2 ${isCombat ? "font-mono" : ""}`}
          >
            <ArrowLeft className="w-4 h-4" />
            {isCombat ? "// VOLTAR À LOJA" : "Voltar à Loja"}
          </Button>

          <div className={`flex items-center gap-3 mb-2 ${isCombat ? "hud-bracket" : ""}`}>
            <Package className={`w-8 h-8 text-primary ${isCombat ? "animate-pulse" : ""}`} />
            <h1 className={`text-4xl font-bold ${isCombat ? "font-mono tracking-wider text-primary glitch-text" : "bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent"}`}>
              {isCombat ? "MINHAS COMPRAS" : "Minhas Compras"}
            </h1>
          </div>
          <p className={`text-muted-foreground ${isCombat ? "font-mono" : ""}`}>
            {isCombat ? "// Histórico de compras e PINs adquiridos" : "Veja seu histórico de compras e PINs"}
          </p>
        </div>

        {purchases.length === 0 ? (
          <Card className={`${isCombat ? "border-primary/30 corner-cut bg-card/50" : ""}`}>
            <CardContent className="py-12 text-center">
              <Package className={`w-12 h-12 mx-auto mb-4 ${isCombat ? "text-primary" : "text-muted-foreground"}`} />
              <p className={`text-muted-foreground ${isCombat ? "font-mono" : ""}`}>
                {isCombat ? "// NENHUMA COMPRA ENCONTRADA" : "Você ainda não fez nenhuma compra"}
              </p>
              <Button 
                className={`mt-4 ${isCombat ? "corner-cut font-mono" : ""}`}
                onClick={() => navigate("/shop")}
              >
                Ir para a Loja
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {purchases.map((purchase) => (
              <Card 
                key={purchase.id} 
                className={`${isCombat ? "border-primary/30 corner-cut bg-card/50" : ""}`}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <CardTitle className={`text-lg ${isCombat ? "font-mono text-primary" : ""}`}>
                      {purchase.shop_plans?.name || "Pacote"}
                    </CardTitle>
                    {getStatusBadge(purchase.payment_status)}
                  </div>
                  <CardDescription className={isCombat ? "font-mono" : ""}>
                    {formatDate(purchase.created_at)} • {purchase.shop_plans?.cash_amount.toLocaleString()} Cash • R$ {Number(purchase.shop_plans?.price || 0).toFixed(2)}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {purchase.payment_status === "approved" && purchase.cash_pins?.pin_code ? (
                    <div className={`flex items-center justify-between p-4 rounded-lg ${isCombat ? "bg-primary/10 border border-primary/30" : "bg-green-500/10 border border-green-500/30"}`}>
                      <div className="flex items-center gap-3">
                        <Key className={`w-5 h-5 ${isCombat ? "text-primary" : "text-green-500"}`} />
                        <div>
                          <p className="text-sm text-muted-foreground">Seu PIN:</p>
                          <code className={`text-xl font-bold ${isCombat ? "font-mono text-primary" : "text-green-500"}`}>
                            {purchase.cash_pins.pin_code}
                          </code>
                        </div>
                      </div>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={() => copyPin(purchase.cash_pins!.pin_code)}
                        className={isCombat ? "corner-cut" : ""}
                      >
                        <Copy className="w-4 h-4 mr-1" />
                        Copiar
                      </Button>
                    </div>
                  ) : purchase.payment_status === "pending" ? (
                    <div className="flex items-center gap-2 text-yellow-500">
                      <Clock className="w-4 h-4 animate-pulse" />
                      <span className={isCombat ? "font-mono" : ""}>
                        Aguardando confirmação do pagamento...
                      </span>
                    </div>
                  ) : purchase.payment_status === "error_no_pins" ? (
                    <div className="flex items-center gap-2 text-orange-500">
                      <AlertCircle className="w-4 h-4" />
                      <span className={isCombat ? "font-mono" : ""}>
                        Pagamento aprovado, mas não havia PINs disponíveis. Entre em contato com o suporte.
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <XCircle className="w-4 h-4" />
                      <span className={isCombat ? "font-mono" : ""}>
                        Pagamento não concluído
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default MyPurchases;
