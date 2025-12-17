import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Coins, Sparkles, Zap, Crown, Star, ShoppingCart, QrCode, Copy, Check, Package, X } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ShopPlan {
  id: string;
  name: string;
  cash_amount: number;
  price: number;
  description: string | null;
  is_active: boolean;
  order_index: number;
}

interface Purchase {
  id: string;
  shop_plan_id: string;
  payment_status: string;
  qr_code: string | null;
  qr_code_base64: string | null;
  cash_pin_id: string | null;
  created_at: string;
}

const Shop = () => {
  const [plans, setPlans] = useState<ShopPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState<string | null>(null);
  const [pixDialog, setPixDialog] = useState(false);
  const [currentPurchase, setCurrentPurchase] = useState<{
    qrCode: string;
    qrCodeBase64: string;
    purchaseId: string;
    planName: string;
  } | null>(null);
  const [pinDialog, setPinDialog] = useState(false);
  const [purchasedPin, setPurchasedPin] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [availablePins, setAvailablePins] = useState<Record<string, number>>({});
  
  const { theme } = useTheme();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isCombat = theme === "combat";

  useEffect(() => {
    fetchPlans();
    fetchAvailablePins();
  }, []);

  // Poll for payment status when dialog is open
  useEffect(() => {
    if (!currentPurchase) return;

    const interval = setInterval(async () => {
      const { data: purchase } = await supabase
        .from("purchases")
        .select("*, cash_pins(pin_code)")
        .eq("id", currentPurchase.purchaseId)
        .single();

      if (purchase?.payment_status === "approved" && purchase.cash_pin_id) {
        setPixDialog(false);
        setPurchasedPin((purchase as any).cash_pins?.pin_code || "PIN não encontrado");
        setPinDialog(true);
        setCurrentPurchase(null);
        fetchAvailablePins();
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [currentPurchase]);

  const fetchPlans = async () => {
    try {
      const { data, error } = await supabase
        .from("shop_plans")
        .select("*")
        .eq("is_active", true)
        .order("order_index", { ascending: true });

      if (error) throw error;
      setPlans(data || []);
    } catch (error) {
      console.error("Error fetching plans:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailablePins = async () => {
    try {
      const { data, error } = await supabase
        .from("cash_pins")
        .select("shop_plan_id")
        .eq("is_used", false);

      if (error) throw error;

      const counts: Record<string, number> = {};
      data?.forEach((pin) => {
        counts[pin.shop_plan_id] = (counts[pin.shop_plan_id] || 0) + 1;
      });
      setAvailablePins(counts);
    } catch (error) {
      console.error("Error fetching available pins:", error);
    }
  };

  const getPlanIcon = (index: number) => {
    const icons = [Coins, Zap, Crown, Star, Sparkles];
    const Icon = icons[index % icons.length];
    return <Icon className={`w-8 h-8 ${isCombat ? "text-primary" : "text-primary"}`} />;
  };

  const handlePurchase = async (plan: ShopPlan) => {
    if (!user) {
      toast.error("Faça login para comprar");
      navigate("/auth");
      return;
    }

    if (!availablePins[plan.id] || availablePins[plan.id] === 0) {
      toast.error("Pacote esgotado no momento");
      return;
    }

    setPurchasing(plan.id);

    try {
      const { data, error } = await supabase.functions.invoke("create-pix-payment", {
        body: { shopPlanId: plan.id },
      });

      if (error) throw error;

      if (data.qrCode && data.qrCodeBase64) {
        setCurrentPurchase({
          qrCode: data.qrCode,
          qrCodeBase64: data.qrCodeBase64,
          purchaseId: data.purchaseId,
          planName: plan.name,
        });
        setPixDialog(true);
      } else {
        toast.error("Erro ao gerar QR code");
      }
    } catch (error: any) {
      console.error("Error creating payment:", error);
      toast.error(error.message || "Erro ao criar pagamento");
    } finally {
      setPurchasing(null);
    }
  };

  const copyToClipboard = async () => {
    if (!currentPurchase?.qrCode) return;
    
    try {
      await navigator.clipboard.writeText(currentPurchase.qrCode);
      setCopied(true);
      toast.success("Código PIX copiado!");
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast.error("Erro ao copiar");
    }
  };

  const copyPin = async () => {
    if (!purchasedPin) return;
    
    try {
      await navigator.clipboard.writeText(purchasedPin);
      toast.success("PIN copiado!");
    } catch (error) {
      toast.error("Erro ao copiar");
    }
  };

  const getBestValue = () => {
    if (plans.length === 0) return null;
    return plans.reduce((best, plan) => {
      const valueRatio = plan.cash_amount / plan.price;
      const bestRatio = best.cash_amount / best.price;
      return valueRatio > bestRatio ? plan : best;
    }, plans[0]);
  };

  const bestValuePlan = getBestValue();

  return (
    <div className={`min-h-screen bg-background ${isCombat ? "scanlines" : ""}`}>
      <Header />
      
      <main className="container mx-auto px-4 pt-24 pb-12">
        <div className="mb-8 flex items-center justify-between flex-wrap gap-4">
          <div>
            <Button
              variant="ghost"
              onClick={() => navigate("/")}
              className={`mb-4 gap-2 ${isCombat ? "font-mono" : ""}`}
            >
              <ArrowLeft className="w-4 h-4" />
              {isCombat ? "// VOLTAR" : "Voltar"}
            </Button>

            <div className={`flex items-center gap-3 mb-2 ${isCombat ? "hud-bracket" : ""}`}>
              <ShoppingCart className={`w-8 h-8 text-primary ${isCombat ? "animate-pulse" : ""}`} />
              <h1 className={`text-4xl font-bold ${isCombat ? "font-mono tracking-wider text-primary glitch-text" : "bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent"}`}>
                {isCombat ? "LOJA DE CASH" : "Loja de Cash"}
              </h1>
            </div>
            <p className={`text-muted-foreground ${isCombat ? "font-mono" : ""}`}>
              {isCombat ? "// Adquira créditos para equipamentos premium" : "Adquira cash para comprar itens exclusivos no jogo"}
            </p>
          </div>

          {user && (
            <Button
              variant="outline"
              onClick={() => navigate("/my-purchases")}
              className={`gap-2 ${isCombat ? "corner-cut font-mono" : ""}`}
            >
              <Package className="w-4 h-4" />
              Minhas Compras
            </Button>
          )}
        </div>

        {/* Plans Grid */}
        {loading ? (
          <div className="text-center py-12">
            <div className={`animate-pulse ${isCombat ? "font-mono text-primary" : ""}`}>
              {isCombat ? "CARREGANDO INVENTÁRIO..." : "Carregando..."}
            </div>
          </div>
        ) : plans.length === 0 ? (
          <div className={`text-center py-12 ${isCombat ? "border border-primary/30 corner-cut" : "border border-border rounded-lg"}`}>
            <Coins className={`w-12 h-12 mx-auto mb-4 ${isCombat ? "text-primary" : "text-muted-foreground"}`} />
            <p className={`text-muted-foreground ${isCombat ? "font-mono" : ""}`}>
              {isCombat ? "// NENHUM PLANO DISPONÍVEL" : "Nenhum plano disponível no momento"}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {plans.map((plan, index) => {
              const isBestValue = bestValuePlan?.id === plan.id && plans.length > 1;
              const available = availablePins[plan.id] || 0;
              const isOutOfStock = available === 0;
              
              return (
                <div
                  key={plan.id}
                  className={`relative p-6 transition-all duration-300 ${
                    isCombat
                      ? `bg-card/50 border ${isBestValue ? "border-primary shadow-glow" : "border-primary/30"} corner-cut hover:border-primary hover:shadow-glow`
                      : `bg-card border ${isBestValue ? "border-primary ring-2 ring-primary/20" : "border-border"} rounded-xl hover:shadow-xl`
                  } ${isOutOfStock ? "opacity-60" : ""}`}
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  {isBestValue && !isOutOfStock && (
                    <Badge 
                      className={`absolute -top-3 left-1/2 -translate-x-1/2 ${isCombat ? "font-mono" : ""}`}
                      variant="default"
                    >
                      Melhor Valor
                    </Badge>
                  )}

                  {isOutOfStock && (
                    <Badge 
                      className={`absolute -top-3 left-1/2 -translate-x-1/2 ${isCombat ? "font-mono" : ""}`}
                      variant="destructive"
                    >
                      Esgotado
                    </Badge>
                  )}

                  <div className="text-center mb-6">
                    <div className={`inline-flex p-4 rounded-full mb-4 ${isCombat ? "bg-primary/20" : "bg-primary/10"}`}>
                      {getPlanIcon(index)}
                    </div>
                    <h3 className={`text-2xl font-bold mb-2 ${isCombat ? "font-mono text-primary" : ""}`}>
                      {plan.name}
                    </h3>
                    {plan.description && (
                      <p className={`text-sm text-muted-foreground ${isCombat ? "font-mono" : ""}`}>
                        {plan.description}
                      </p>
                    )}
                  </div>

                  <div className={`text-center mb-6 p-4 rounded-lg ${isCombat ? "bg-background/50 border border-primary/20" : "bg-muted/50"}`}>
                    <div className={`flex items-center justify-center gap-2 mb-2`}>
                      <Coins className={`w-6 h-6 ${isCombat ? "text-primary" : "text-yellow-500"}`} />
                      <span className={`text-3xl font-bold ${isCombat ? "font-mono text-primary" : ""}`}>
                        {plan.cash_amount.toLocaleString()}
                      </span>
                    </div>
                    <span className={`text-sm text-muted-foreground ${isCombat ? "font-mono" : ""}`}>
                      Cash
                    </span>
                  </div>

                  <div className="text-center mb-6">
                    <span className={`text-4xl font-bold ${isCombat ? "font-mono" : ""}`}>
                      R$ {Number(plan.price).toFixed(2)}
                    </span>
                  </div>

                  <Button
                    className={`w-full gap-2 ${isCombat ? "corner-cut font-mono uppercase tracking-wider" : ""}`}
                    size="lg"
                    onClick={() => handlePurchase(plan)}
                    disabled={purchasing === plan.id || isOutOfStock}
                  >
                    {purchasing === plan.id ? (
                      "Processando..."
                    ) : isOutOfStock ? (
                      "Esgotado"
                    ) : (
                      <>
                        <QrCode className="w-4 h-4" />
                        Pagar com PIX
                      </>
                    )}
                  </Button>

                  <p className={`text-xs text-center mt-2 text-muted-foreground ${isCombat ? "font-mono" : ""}`}>
                    {available} disponível{available !== 1 ? "is" : ""}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* Info Section */}
        <div className={`mt-12 p-6 ${isCombat ? "border border-primary/30 corner-cut bg-card/30" : "border border-border rounded-lg bg-card"}`}>
          <h3 className={`text-xl font-bold mb-4 ${isCombat ? "font-mono text-primary" : ""}`}>
            {isCombat ? "// INFORMAÇÕES" : "Informações Importantes"}
          </h3>
          <ul className={`space-y-2 text-muted-foreground ${isCombat ? "font-mono text-sm" : ""}`}>
            <li className="flex items-start gap-2">
              <Sparkles className="w-4 h-4 mt-1 text-primary" />
              O PIN do Cash é exibido imediatamente após a confirmação do pagamento PIX
            </li>
            <li className="flex items-start gap-2">
              <Sparkles className="w-4 h-4 mt-1 text-primary" />
              Você pode ver seus PINs comprados na página "Minhas Compras"
            </li>
            <li className="flex items-start gap-2">
              <Sparkles className="w-4 h-4 mt-1 text-primary" />
              Em caso de problemas, entre em contato com o suporte
            </li>
          </ul>
        </div>
      </main>

      {/* PIX Payment Dialog */}
      <Dialog open={pixDialog} onOpenChange={setPixDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className={isCombat ? "font-mono" : ""}>
              Pagamento PIX - {currentPurchase?.planName}
            </DialogTitle>
            <DialogDescription>
              Escaneie o QR Code ou copie o código PIX
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex flex-col items-center gap-4 py-4">
            {currentPurchase?.qrCodeBase64 && (
              <div className="p-4 bg-white rounded-lg">
                <img 
                  src={`data:image/png;base64,${currentPurchase.qrCodeBase64}`}
                  alt="QR Code PIX"
                  className="w-48 h-48"
                />
              </div>
            )}

            <div className="w-full">
              <p className="text-sm text-muted-foreground mb-2 text-center">
                Ou copie o código PIX:
              </p>
              <div className="flex gap-2">
                <code className="flex-1 p-2 text-xs bg-muted rounded overflow-hidden text-ellipsis">
                  {currentPurchase?.qrCode?.substring(0, 50)}...
                </code>
                <Button size="sm" variant="outline" onClick={copyToClipboard}>
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
            </div>

            <div className="text-center text-sm text-muted-foreground animate-pulse">
              Aguardando pagamento...
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* PIN Result Dialog */}
      <Dialog open={pinDialog} onOpenChange={setPinDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className={`text-green-500 ${isCombat ? "font-mono" : ""}`}>
              🎉 Pagamento Confirmado!
            </DialogTitle>
            <DialogDescription>
              Seu PIN de Cash está pronto. Copie e use no jogo.
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex flex-col items-center gap-4 py-4">
            <div className={`w-full p-6 text-center rounded-lg ${isCombat ? "bg-primary/20 border border-primary" : "bg-green-500/10 border border-green-500"}`}>
              <p className="text-sm text-muted-foreground mb-2">Seu PIN:</p>
              <code className={`text-2xl font-bold ${isCombat ? "font-mono text-primary" : "text-green-500"}`}>
                {purchasedPin}
              </code>
            </div>

            <Button onClick={copyPin} className="w-full gap-2">
              <Copy className="w-4 h-4" />
              Copiar PIN
            </Button>

            <p className="text-xs text-muted-foreground text-center">
              Você também pode ver este PIN em "Minhas Compras"
            </p>
          </div>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
};

export default Shop;
