import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Package, Key, Copy, Clock, CheckCircle, XCircle, AlertCircle, Sword, Gift, Trophy } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CombatV2Header from "@/components/layouts/CombatV2Header";
import { toast } from "sonner";
import WeaponCatalogModal from "@/components/WeaponCatalogModal";

interface PurchasePin {
  id: string;
  cash_pin_id: string;
  cash_pins: {
    pin_code: string;
    currency_type: string;
  };
}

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
    has_permanent_weapons: boolean;
    weapon_count: number;
  };
  cash_pins: {
    pin_code: string;
    currency_type: string;
  } | null;
  purchase_pins?: PurchasePin[];
}

interface WeaponRequest {
  id: string;
  purchase_id: string;
  status: string;
  weapon_count: number;
  weapons_selected: any[];
}

interface RaffleWin {
  id: string;
  drawn_at: string;
  pin_confirmed: boolean;
  shop_plan?: {
    name: string;
    cash_amount: number;
    gp_amount: number;
    crown_amount: number;
  };
  cash_pin?: {
    pin_code: string;
    currency_type: string;
  };
  raffle?: {
    title: string;
  };
}

const CURRENCY_COLORS: Record<string, string> = {
  GP: "bg-yellow-500",
  CASH: "bg-green-500",
  CROWN: "bg-purple-500",
};

const MyPurchases = () => {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [raffleWins, setRaffleWins] = useState<RaffleWin[]>([]);
  const [loading, setLoading] = useState(true);
  const [weaponRequests, setWeaponRequests] = useState<Record<string, WeaponRequest>>({});
  const [showWeaponModal, setShowWeaponModal] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState<Purchase | null>(null);
  const [userNick, setUserNick] = useState<string>("");
  
  const { theme } = useTheme();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const isCombat = theme === "combat" || theme === "combat-v2";
  const isCombatV2 = theme === "combat-v2";

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth");
      return;
    }
    
    if (user) {
      fetchPurchases();
      fetchRaffleWins();
      fetchUserNick();
    }
  }, [user, authLoading]);

  const fetchUserNick = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("profiles")
      .select("nick")
      .eq("id", user.id)
      .maybeSingle();
    if (data?.nick) setUserNick(data.nick);
  };

  const fetchPurchases = async () => {
    try {
      const { data, error } = await supabase
        .from("purchases")
        .select(`
          *,
          shop_plans (name, cash_amount, price, has_permanent_weapons, weapon_count),
          cash_pins (pin_code, currency_type),
          purchase_pins (
            id,
            cash_pin_id,
            cash_pins (pin_code, currency_type)
          )
        `)
        .eq("payment_status", "approved")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setPurchases((data as Purchase[]) || []);
      
      // Fetch weapon requests for purchases with permanent weapons
      if (data && data.length > 0) {
        const purchaseIds = data
          .filter((p: any) => p.shop_plans?.has_permanent_weapons)
          .map((p: any) => p.id);
        
        if (purchaseIds.length > 0) {
          const { data: requests } = await supabase
            .from("weapon_requests")
            .select("*")
            .in("purchase_id", purchaseIds);
          
          if (requests) {
            const requestMap: Record<string, WeaponRequest> = {};
            requests.forEach((r: any) => {
              requestMap[r.purchase_id] = r;
            });
            setWeaponRequests(requestMap);
          }
        }
      }
    } catch (error) {
      console.error("Error fetching purchases:", error);
      toast.error("Erro ao carregar compras");
    } finally {
      setLoading(false);
    }
  };

  const fetchRaffleWins = async () => {
    if (!user) return;

    try {
      // Fetch raffle packages where user is the winner
      const { data: packages } = await supabase
        .from("raffle_packages")
        .select("id, drawn_at, pin_confirmed, shop_plan_id, pin_awarded_id, raffle_id")
        .eq("winner_user_id", user.id)
        .eq("pin_confirmed", true)
        .order("drawn_at", { ascending: false });

      if (!packages || packages.length === 0) {
        setRaffleWins([]);
        return;
      }

      // Fetch related data
      const planIds = packages.map(p => p.shop_plan_id);
      const pinIds = packages.map(p => p.pin_awarded_id).filter(Boolean);
      const raffleIds = packages.map(p => p.raffle_id);

      const [plansResult, pinsResult, rafflesResult] = await Promise.all([
        supabase.from("shop_plans").select("id, name, cash_amount, gp_amount, crown_amount").in("id", planIds),
        pinIds.length > 0 ? supabase.from("cash_pins").select("id, pin_code, currency_type").in("id", pinIds) : { data: [] },
        supabase.from("raffles").select("id, title").in("id", raffleIds)
      ]);

      const enrichedWins: RaffleWin[] = packages.map(pkg => ({
        id: pkg.id,
        drawn_at: pkg.drawn_at || "",
        pin_confirmed: pkg.pin_confirmed,
        shop_plan: plansResult.data?.find(p => p.id === pkg.shop_plan_id),
        cash_pin: pinsResult.data?.find((p: any) => p.id === pkg.pin_awarded_id),
        raffle: rafflesResult.data?.find(r => r.id === pkg.raffle_id)
      }));

      setRaffleWins(enrichedWins);
    } catch (error) {
      console.error("Error fetching raffle wins:", error);
    }
  };

  const openWeaponSelector = (purchase: Purchase) => {
    setSelectedPurchase(purchase);
    setShowWeaponModal(true);
  };

  const handleWeaponModalClose = async () => {
    setShowWeaponModal(false);
    setSelectedPurchase(null);
    // Refresh to get updated weapon request status
    fetchPurchases();
  };

  const copyPin = async (pin: string) => {
    try {
      await navigator.clipboard.writeText(pin);
      toast.success("PIN copiado!");
    } catch (error) {
      toast.error("Erro ao copiar");
    }
  };

  const copyAllPins = async (pins: { pin_code: string; currency_type: string }[]) => {
    try {
      const allPins = pins.map(p => `${p.currency_type}: ${p.pin_code}`).join("\n");
      await navigator.clipboard.writeText(allPins);
      toast.success("Todos os PINs copiados!");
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

  // Get all PINs for a purchase (from purchase_pins or fallback to cash_pins)
  const getPurchasePins = (purchase: Purchase) => {
    const pins: { pin_code: string; currency_type: string }[] = [];
    
    // First check purchase_pins (new system)
    if (purchase.purchase_pins && purchase.purchase_pins.length > 0) {
      purchase.purchase_pins.forEach(pp => {
        if (pp.cash_pins) {
          pins.push({
            pin_code: pp.cash_pins.pin_code,
            currency_type: pp.cash_pins.currency_type
          });
        }
      });
    }
    
    // Fallback to single cash_pin (old system)
    if (pins.length === 0 && purchase.cash_pins) {
      pins.push({
        pin_code: purchase.cash_pins.pin_code,
        currency_type: purchase.cash_pins.currency_type || 'CASH'
      });
    }
    
    return pins;
  };

  if (authLoading || loading) {
    return (
      <div className={`min-h-screen bg-background ${isCombat ? "scanlines" : ""}`}>
        {isCombatV2 ? <CombatV2Header /> : <Header />}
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
      {isCombatV2 ? <CombatV2Header /> : <Header />}
      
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

        {/* Raffle Wins Section */}
        {raffleWins.length > 0 && (
          <div className="mb-8">
            <h2 className={`text-2xl font-bold mb-4 flex items-center gap-2 ${isCombat ? "font-mono text-primary" : "text-primary"}`}>
              <Trophy className="w-6 h-6" />
              {isCombat ? "SORTEIOS GANHOS" : "Sorteios Ganhos"}
            </h2>
            <div className="space-y-4">
              {raffleWins.map((win) => (
                <Card key={win.id} className={`${isCombat ? "border-yellow-500/30 corner-cut bg-card/50" : "border-yellow-500/30"}`}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <CardTitle className={`text-lg flex items-center gap-2 ${isCombat ? "font-mono text-yellow-500" : "text-yellow-600"}`}>
                        <Gift className="w-5 h-5" />
                        {win.raffle?.title || "Sorteio"}
                      </CardTitle>
                      <Badge className="bg-yellow-500/20 text-yellow-600 border-yellow-500/30">
                        <Trophy className="w-3 h-3 mr-1" />
                        Vencedor
                      </Badge>
                    </div>
                    <CardDescription className={isCombat ? "font-mono" : ""}>
                      {win.shop_plan?.name} • {win.drawn_at ? new Date(win.drawn_at).toLocaleDateString("pt-BR") : ""}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {win.cash_pin && (
                      <div className={`flex items-center justify-between p-4 rounded-lg ${isCombat ? "bg-yellow-500/10 border border-yellow-500/30" : "bg-yellow-500/10 border border-yellow-500/30"}`}>
                        <div className="flex items-center gap-3">
                          <Key className="w-5 h-5 text-yellow-500" />
                          <div>
                            <Badge className="mb-1 bg-yellow-500">{win.cash_pin.currency_type}</Badge>
                            <p className={`text-xl font-bold ${isCombat ? "font-mono text-yellow-500" : "text-yellow-600"}`}>
                              {win.cash_pin.pin_code}
                            </p>
                          </div>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => copyPin(win.cash_pin!.pin_code)}>
                          <Copy className="w-4 h-4 mr-1" />
                          Copiar
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {purchases.length === 0 && raffleWins.length === 0 ? (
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
            {purchases.map((purchase) => {
              const pins = getPurchasePins(purchase);
              const hasMultiplePins = pins.length > 1;
              
              return (
                <Card 
                  key={purchase.id} 
                  className={`${isCombat ? "border-primary/30 corner-cut bg-card/50" : ""}`}
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <CardTitle className={`text-lg ${isCombat ? "font-mono text-primary" : ""}`}>
                        {purchase.shop_plans?.name || "Pacote"}
                        {hasMultiplePins && (
                          <Badge className="ml-2 bg-yellow-500/20 text-yellow-500 border-yellow-500/30">
                            {pins.length} PINs
                          </Badge>
                        )}
                      </CardTitle>
                      {getStatusBadge(purchase.payment_status)}
                    </div>
                    <CardDescription className={isCombat ? "font-mono" : ""}>
                      {formatDate(purchase.created_at)} • {purchase.shop_plans?.cash_amount.toLocaleString()} Cash • R$ {Number(purchase.shop_plans?.price || 0).toFixed(2)}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {/* Weapon Selection Button */}
                    {purchase.shop_plans?.has_permanent_weapons && (
                      <div className="mb-4">
                        {!weaponRequests[purchase.id] ? (
                          <Button 
                            onClick={() => openWeaponSelector(purchase)}
                            className={`w-full gap-2 ${isCombat ? "corner-cut font-mono" : ""} bg-orange-500 hover:bg-orange-600`}
                          >
                            <Sword className="w-4 h-4" />
                            Selecionar Arma Permanente ({purchase.shop_plans.weapon_count} arma{purchase.shop_plans.weapon_count > 1 ? 's' : ''})
                          </Button>
                        ) : weaponRequests[purchase.id].status === 'pending' ? (
                          <div className={`flex items-center gap-2 p-3 rounded-lg ${isCombat ? "bg-orange-500/10 border border-orange-500/30" : "bg-orange-500/10 border border-orange-500/30"}`}>
                            <Sword className="w-5 h-5 text-orange-500" />
                            <span className={`text-orange-500 ${isCombat ? "font-mono" : ""}`}>
                              Armas selecionadas - Aguardando entrega
                            </span>
                          </div>
                        ) : (
                          <div className={`flex items-center gap-2 p-3 rounded-lg ${isCombat ? "bg-green-500/10 border border-green-500/30" : "bg-green-500/10 border border-green-500/30"}`}>
                            <CheckCircle className="w-5 h-5 text-green-500" />
                            <span className={`text-green-500 ${isCombat ? "font-mono" : ""}`}>
                              Armas entregues!
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {purchase.payment_status === "approved" && pins.length > 0 ? (
                      <div className="space-y-3">
                        {pins.map((pin, index) => (
                          <div 
                            key={index}
                            className={`flex items-center justify-between p-4 rounded-lg ${isCombat ? "bg-primary/10 border border-primary/30" : "bg-green-500/10 border border-green-500/30"}`}
                          >
                            <div className="flex items-center gap-3">
                              <Key className={`w-5 h-5 ${isCombat ? "text-primary" : "text-green-500"}`} />
                              <div>
                                <div className="flex items-center gap-2 mb-1">
                                  <Badge className={`${CURRENCY_COLORS[pin.currency_type] || 'bg-gray-500'} text-white text-xs`}>
                                    {pin.currency_type}
                                  </Badge>
                                  <p className="text-sm text-muted-foreground">PIN:</p>
                                </div>
                                <code className={`text-xl font-bold ${isCombat ? "font-mono text-primary" : "text-green-500"}`}>
                                  {pin.pin_code}
                                </code>
                              </div>
                            </div>
                            <Button 
                              size="sm" 
                              variant="outline" 
                              onClick={() => copyPin(pin.pin_code)}
                              className={isCombat ? "corner-cut" : ""}
                            >
                              <Copy className="w-4 h-4 mr-1" />
                              Copiar
                            </Button>
                          </div>
                        ))}
                        
                        {hasMultiplePins && (
                          <Button 
                            variant="secondary" 
                            className="w-full"
                            onClick={() => copyAllPins(pins)}
                          >
                            <Copy className="w-4 h-4 mr-2" />
                            Copiar Todos os PINs
                          </Button>
                        )}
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
              );
            })}
          </div>
        )}
      </main>

      {/* Weapon Selection Modal */}
      {selectedPurchase && (
        <WeaponCatalogModal
          open={showWeaponModal}
          onClose={handleWeaponModalClose}
          playerNick={userNick}
          planName={selectedPurchase.shop_plans?.name || ""}
          weaponCount={selectedPurchase.shop_plans?.weapon_count || 1}
          purchaseId={selectedPurchase.id}
          userId={user?.id || ""}
          shopPlanId={selectedPurchase.shop_plan_id}
        />
      )}

      <Footer />
    </div>
  );
};

export default MyPurchases;
