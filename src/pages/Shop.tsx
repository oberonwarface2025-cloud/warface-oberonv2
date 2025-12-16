import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/contexts/ThemeContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Coins, Sparkles, Zap, Crown, Star, ShoppingCart } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { toast } from "sonner";

interface ShopPlan {
  id: string;
  name: string;
  cash_amount: number;
  price: number;
  description: string | null;
  is_active: boolean;
  order_index: number;
}

const Shop = () => {
  const [plans, setPlans] = useState<ShopPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const { theme } = useTheme();
  const navigate = useNavigate();
  const isCombat = theme === "combat";

  useEffect(() => {
    fetchPlans();
  }, []);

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

  const getPlanIcon = (index: number) => {
    const icons = [Coins, Zap, Crown, Star, Sparkles];
    const Icon = icons[index % icons.length];
    return <Icon className={`w-8 h-8 ${isCombat ? "text-primary" : "text-primary"}`} />;
  };

  const handlePurchase = (plan: ShopPlan) => {
    toast.info(isCombat ? "// SISTEMA DE PAGAMENTO EM BREVE" : "Sistema de pagamento em desenvolvimento", {
      description: `Plano selecionado: ${plan.name}`,
    });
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
        <div className="mb-8">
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
              {isCombat ? "ARMORY STORE" : "Loja de Cash"}
            </h1>
          </div>
          <p className={`text-muted-foreground ${isCombat ? "font-mono" : ""}`}>
            {isCombat ? "// Adquira créditos para equipamentos premium" : "Adquira cash para comprar itens exclusivos no jogo"}
          </p>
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
              
              return (
                <div
                  key={plan.id}
                  className={`relative p-6 transition-all duration-300 ${
                    isCombat
                      ? `bg-card/50 border ${isBestValue ? "border-primary shadow-glow" : "border-primary/30"} corner-cut hover:border-primary hover:shadow-glow`
                      : `bg-card border ${isBestValue ? "border-primary ring-2 ring-primary/20" : "border-border"} rounded-xl hover:shadow-xl`
                  }`}
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  {isBestValue && (
                    <Badge 
                      className={`absolute -top-3 left-1/2 -translate-x-1/2 ${isCombat ? "font-mono" : ""}`}
                      variant="default"
                    >
                      {isCombat ? "MELHOR VALOR" : "Melhor Valor"}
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
                      {isCombat ? "CRÉDITOS" : "Cash"}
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
                  >
                    <ShoppingCart className="w-4 h-4" />
                    {isCombat ? "COMPRAR" : "Comprar Agora"}
                  </Button>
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
              {isCombat ? "Cash é creditado instantaneamente após confirmação do pagamento" : "O cash é creditado instantaneamente após a confirmação do pagamento"}
            </li>
            <li className="flex items-start gap-2">
              <Sparkles className="w-4 h-4 mt-1 text-primary" />
              {isCombat ? "Pagamentos processados via PIX, cartão e boleto" : "Aceitamos PIX, cartão de crédito e boleto bancário"}
            </li>
            <li className="flex items-start gap-2">
              <Sparkles className="w-4 h-4 mt-1 text-primary" />
              {isCombat ? "Suporte 24/7 para questões de pagamento" : "Em caso de problemas, entre em contato com o suporte"}
            </li>
          </ul>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Shop;
