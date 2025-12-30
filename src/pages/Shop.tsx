import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ArrowLeft, Coins, Sparkles, Zap, Crown, Star, ShoppingCart, QrCode, Copy, Check, Package, Gem, Trophy, Shield, Flame, CreditCard, ExternalLink, Ticket, Loader2, AlertTriangle, Sword, Crosshair } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import NickVerificationModal from "@/components/NickVerificationModal";
import WeaponCatalogModal from "@/components/WeaponCatalogModal";
import WeaponShopSection from "@/components/shop/WeaponShopSection";

interface ShopPlan {
  id: string;
  name: string;
  cash_amount: number;
  crown_amount: number;
  gp_amount: number;
  price: number;
  description: string | null;
  is_active: boolean;
  order_index: number;
  has_permanent_weapons: boolean;
  weapon_count: number;
}

interface SelectedWeapon {
  id: string;
  name: string;
  category: string;
}

const Shop = () => {
  const [activeShop, setActiveShop] = useState<'cash' | 'weapons'>('cash');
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
  const [purchasedPins, setPurchasedPins] = useState<{
    pin_code: string;
    currency_type: string;
  }[]>([]);
  const [copied, setCopied] = useState(false);
  const [availablePins, setAvailablePins] = useState<Record<string, number>>({});
  const [creditCardEnabled, setCreditCardEnabled] = useState(false);
  const [paymentMethodDialog, setPaymentMethodDialog] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<ShopPlan | null>(null);
  
  // Nick verification states
  const [showNickVerification, setShowNickVerification] = useState(false);
  const [userNick, setUserNick] = useState<string | null>(null);
  const [nickConfirmed, setNickConfirmed] = useState(false);
  
  // Weapon selection states (BEFORE payment)
  const [showWeaponSelection, setShowWeaponSelection] = useState(false);
  const [selectedWeapons, setSelectedWeapons] = useState<SelectedWeapon[]>([]);
  const [pendingPaymentMethod, setPendingPaymentMethod] = useState<'pix' | 'card' | 'test' | null>(null);
  
  // Coupon states
  const [couponCode, setCouponCode] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount_percent: number;
  } | null>(null);

  // Weapon shop enabled state
  const [weaponShopEnabled, setWeaponShopEnabled] = useState(true);
  
  const { theme } = useTheme();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const isCombat = theme === "combat";
  const isFuturista = theme === "futurista";

  useEffect(() => {
    fetchPlans();
    fetchAvailablePins();
    fetchCreditCardSetting();
    fetchWeaponShopSetting();
    if (user) {
      fetchUserProfile();
    }
  }, [user]);

  useEffect(() => {
    if (!currentPurchase) return;
    const interval = setInterval(async () => {
      const { data: purchase } = await supabase.from("purchases").select(`
          *,
          cash_pins(pin_code, currency_type),
          purchase_pins(
            id,
            cash_pins(pin_code, currency_type)
          ),
          shop_plans(name, has_permanent_weapons, weapon_count)
        `).eq("id", currentPurchase.purchaseId).single();
      if (purchase?.payment_status === "approved") {
        setPixDialog(false);

        // Collect all PINs
        const pins: {
          pin_code: string;
          currency_type: string;
        }[] = [];

        // From purchase_pins (new system)
        if ((purchase as any).purchase_pins && (purchase as any).purchase_pins.length > 0) {
          (purchase as any).purchase_pins.forEach((pp: any) => {
            if (pp.cash_pins) {
              pins.push({
                pin_code: pp.cash_pins.pin_code,
                currency_type: pp.cash_pins.currency_type || 'CASH'
              });
            }
          });
        }

        // Fallback to single cash_pin (old system)
        if (pins.length === 0 && (purchase as any).cash_pins) {
          pins.push({
            pin_code: (purchase as any).cash_pins.pin_code,
            currency_type: (purchase as any).cash_pins.currency_type || 'CASH'
          });
        }
        if (pins.length > 0) {
          setPurchasedPins(pins);
          setPinDialog(true);
        }
        
        setCurrentPurchase(null);
        setSelectedWeapons([]); // Clear selected weapons after purchase
        fetchAvailablePins();
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [currentPurchase]);

  const fetchPlans = async () => {
    try {
      // Fetch only cash plans (exclude weapon-only plans)
      const { data, error } = await supabase
        .from("shop_plans")
        .select("*")
        .eq("is_active", true)
        .or("plan_type.eq.cash,plan_type.is.null")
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
      const { data, error } = await supabase.from("cash_pins").select("shop_plan_id, currency_type").eq("is_used", false);
      if (error) throw error;
      
      // Group by shop_plan_id and count unique pins per currency type
      const planPins: Record<string, Record<string, number>> = {};
      data?.forEach(pin => {
        if (!planPins[pin.shop_plan_id]) {
          planPins[pin.shop_plan_id] = {};
        }
        const currencyType = pin.currency_type || 'CASH';
        planPins[pin.shop_plan_id][currencyType] = (planPins[pin.shop_plan_id][currencyType] || 0) + 1;
      });
      
      // For each plan, count how many complete sets are available
      const counts: Record<string, number> = {};
      Object.entries(planPins).forEach(([planId, currencies]) => {
        // Get minimum count across all currency types for this plan
        const minCount = Math.min(...Object.values(currencies));
        counts[planId] = minCount || 0;
      });
      
      setAvailablePins(counts);
    } catch (error) {
      console.error("Error fetching available pins:", error);
    }
  };

  const fetchCreditCardSetting = async () => {
    try {
      const { data, error } = await supabase.from("site_settings").select("value").eq("key", "credit_card_enabled").single();
      if (!error && data) {
        setCreditCardEnabled(data.value === "true");
      }
    } catch (error) {
      console.error("Error fetching credit card setting:", error);
    }
  };

  const fetchWeaponShopSetting = async () => {
    try {
      const { data, error } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "weapon_shop_enabled")
        .maybeSingle();

      if (!error) {
        setWeaponShopEnabled(data?.value !== "false");
      }
    } catch (error) {
      console.error("Error fetching weapon shop setting:", error);
    }
  };

  const fetchUserProfile = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("nick, nick_confirmed")
        .eq("id", user.id)
        .maybeSingle();
      
      if (!error && data) {
        setUserNick(data.nick);
        setNickConfirmed(data.nick_confirmed || false);
        
        // Show nick verification modal if not confirmed
        if (!data.nick_confirmed) {
          setShowNickVerification(true);
        }
      }
    } catch (error) {
      console.error("Error fetching user profile:", error);
    }
  };

  const getPlanIcon = (index: number) => {
    const icons = [Coins, Gem, Crown, Trophy, Flame];
    const Icon = icons[index % icons.length];
    return Icon;
  };

  const getPlanColor = (index: number) => {
    const colors = ["from-yellow-500 to-orange-500", "from-cyan-500 to-blue-500", "from-purple-500 to-pink-500", "from-emerald-500 to-teal-500", "from-red-500 to-orange-500"];
    return colors[index % colors.length];
  };

  const handlePurchase = (plan: ShopPlan) => {
    if (!user) {
      toast.error("Faça login para comprar");
      navigate("/auth");
      return;
    }
    if (!availablePins[plan.id] || availablePins[plan.id] === 0) {
      toast.error("Pacote esgotado no momento");
      return;
    }
    setSelectedPlan(plan);
    setCouponCode("");
    setAppliedCoupon(null);
    setSelectedWeapons([]);
    setPaymentMethodDialog(true);
  };

  const validateCoupon = async () => {
    if (!couponCode.trim()) {
      toast.error("Digite um código de cupom");
      return;
    }

    setCouponLoading(true);
    try {
      const { data, error } = await supabase
        .from("discount_coupons")
        .select("code, discount_percent, quantity, used_count, is_active")
        .eq("code", couponCode.toUpperCase())
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        toast.error("Cupom não encontrado");
        setAppliedCoupon(null);
        return;
      }

      if (!data.is_active) {
        toast.error("Este cupom está desativado");
        setAppliedCoupon(null);
        return;
      }

      if (data.used_count >= data.quantity) {
        toast.error("Este cupom já foi totalmente utilizado");
        setAppliedCoupon(null);
        return;
      }

      setAppliedCoupon({
        code: data.code,
        discount_percent: data.discount_percent,
      });
      toast.success(`Cupom aplicado! ${data.discount_percent}% de desconto`);
    } catch (error) {
      console.error("Error validating coupon:", error);
      toast.error("Erro ao validar cupom");
    } finally {
      setCouponLoading(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode("");
  };

  const getDiscountedPrice = (price: number) => {
    if (!appliedCoupon) return price;
    return price - (price * appliedCoupon.discount_percent / 100);
  };

  // Handle payment method selection - check if weapons need to be selected first
  const handlePaymentMethodSelect = (method: 'pix' | 'card') => {
    if (!selectedPlan) return;
    
    // If plan has permanent weapons and no weapons selected yet, show weapon selection first
    if (selectedPlan.has_permanent_weapons && selectedWeapons.length === 0) {
      setPendingPaymentMethod(method);
      setPaymentMethodDialog(false);
      setShowWeaponSelection(true);
      return;
    }
    
    // Otherwise proceed with payment
    if (method === 'pix') {
      handlePixPayment(selectedPlan);
    } else {
      handleCardPayment(selectedPlan);
    }
  };

  // Called when weapons are selected from the modal
  const handleWeaponsSelected = (weapons: SelectedWeapon[]) => {
    setSelectedWeapons(weapons);
    setShowWeaponSelection(false);
    
    // Now proceed with payment or test
    if (selectedPlan && pendingPaymentMethod) {
      if (pendingPaymentMethod === 'pix') {
        handlePixPayment(selectedPlan, weapons);
      } else if (pendingPaymentMethod === 'card') {
        handleCardPayment(selectedPlan, weapons);
      } else if (pendingPaymentMethod === 'test') {
        // Execute test purchase with selected weapons
        executeTestPurchaseWithWeapons(selectedPlan, weapons);
      }
      setPendingPaymentMethod(null);
    }
  };

  const handlePixPayment = async (plan: ShopPlan, weapons?: SelectedWeapon[]) => {
    setPaymentMethodDialog(false);
    setPurchasing(plan.id);
    try {
      const weaponsToSend = weapons || selectedWeapons;
      const { data, error } = await supabase.functions.invoke("create-pix-payment", {
        body: {
          shopPlanId: plan.id,
          couponCode: appliedCoupon?.code || null,
          selectedWeapons: plan.has_permanent_weapons ? weaponsToSend : null
        }
      });
      if (error) throw error;
      if (data.qrCode && data.qrCodeBase64) {
        setCurrentPurchase({
          qrCode: data.qrCode,
          qrCodeBase64: data.qrCodeBase64,
          purchaseId: data.purchaseId,
          planName: plan.name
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

  const handleCardPayment = async (plan: ShopPlan, weapons?: SelectedWeapon[]) => {
    setPaymentMethodDialog(false);
    setPurchasing(plan.id);
    try {
      const weaponsToSend = weapons || selectedWeapons;
      const { data, error } = await supabase.functions.invoke("create-card-payment", {
        body: {
          shopPlanId: plan.id,
          couponCode: appliedCoupon?.code || null,
          selectedWeapons: plan.has_permanent_weapons ? weaponsToSend : null
        }
      });
      if (error) throw error;
      if (data.checkoutUrl) {
        // Redirect to Mercado Pago checkout
        window.open(data.checkoutUrl, "_blank");
        toast.success("Redirecionando para o checkout do Mercado Pago...");
      } else {
        toast.error("Erro ao gerar link de pagamento");
      }
    } catch (error: any) {
      console.error("Error creating card payment:", error);
      toast.error(error.message || "Erro ao criar pagamento");
    } finally {
      setPurchasing(null);
    }
  };

  // Execute test purchase with weapons already selected
  const executeTestPurchaseWithWeapons = async (plan: ShopPlan, weapons: SelectedWeapon[]) => {
    if (!user || !isAdmin) return;
    
    setPurchasing(plan.id);
    try {
      // Create a test purchase
      const { data: purchase, error: purchaseError } = await supabase
        .from("purchases")
        .insert({
          user_id: user.id,
          shop_plan_id: plan.id,
          payment_status: "approved",
          is_test: true,
          payment_id: `TEST_${Date.now()}`
        })
        .select()
        .single();

      if (purchaseError) throw purchaseError;

      // Save weapon request and capture ID for Telegram button
      const { data: weaponRequest, error: weaponRequestError } = await supabase
        .from("weapon_requests")
        .insert([{
          user_id: user.id,
          purchase_id: purchase.id,
          shop_plan_id: plan.id,
          weapon_count: plan.weapon_count,
          weapons_selected: weapons as any,
          status: 'pending'
        }])
        .select()
        .single();

      if (weaponRequestError) {
        console.error("Error creating weapon request:", weaponRequestError);
      }

      // Send Telegram notification for weapon test purchase with full plan details
      const { error: telegramError } = await supabase.functions.invoke("telegram-weapon-request", {
        body: {
          playerNick: userNick || user.email,
          planName: plan.name,
          planPrice: Number(plan.price),
          cashAmount: plan.cash_amount,
          crownAmount: plan.crown_amount,
          gpAmount: plan.gp_amount,
          weapons: weapons,
          requestDate: new Date().toISOString(),
          isTest: true,
          weaponRequestId: weaponRequest?.id
        }
      });

      if (telegramError) {
        console.error("Telegram notification error:", telegramError);
      }

      toast.success("Compra de teste criada e notificação enviada ao Telegram!");
      setSelectedWeapons([]);
    } catch (error: any) {
      console.error("Error creating test purchase:", error);
      toast.error(error.message || "Erro ao criar compra de teste");
    } finally {
      setPurchasing(null);
    }
  };

  // Admin test purchase function
  const handleTestPurchase = async (plan: ShopPlan) => {
    if (!user || !isAdmin) return;
    
    // If plan has permanent weapons, show weapon selection first
    if (plan.has_permanent_weapons && selectedWeapons.length === 0) {
      setSelectedPlan(plan);
      setPendingPaymentMethod('test');
      setShowWeaponSelection(true);
      return;
    }
    
    setPurchasing(plan.id);
    try {
      // Create a test purchase that simulates approval immediately
      const { data: purchase, error: purchaseError } = await supabase
        .from("purchases")
        .insert({
          user_id: user.id,
          shop_plan_id: plan.id,
          payment_status: "approved",
          is_test: true,
          payment_id: `TEST_${Date.now()}`
        })
        .select()
        .single();

      if (purchaseError) throw purchaseError;

      // If plan has permanent weapons, save weapon request and send telegram notification
      if (plan.has_permanent_weapons && selectedWeapons.length > 0) {
        // Save weapon request and capture ID for Telegram button
        const { data: weaponRequest, error: weaponRequestError } = await supabase
          .from("weapon_requests")
          .insert([{
            user_id: user.id,
            purchase_id: purchase.id,
            shop_plan_id: plan.id,
            weapon_count: plan.weapon_count,
            weapons_selected: selectedWeapons as any,
            status: 'pending'
          }])
          .select()
          .single();

        if (weaponRequestError) {
          console.error("Error creating weapon request:", weaponRequestError);
        }

        // Send Telegram notification for weapon test purchase with full plan details
        await supabase.functions.invoke("telegram-weapon-request", {
          body: {
            playerNick: userNick || user.email,
            planName: plan.name,
            planPrice: Number(plan.price),
            cashAmount: plan.cash_amount,
            crownAmount: plan.crown_amount,
            gpAmount: plan.gp_amount,
            weapons: selectedWeapons,
            requestDate: new Date().toISOString(),
            isTest: true,
            weaponRequestId: weaponRequest?.id
          }
        });
      } else {
        // Send Telegram notification for cash plan test purchase with all details
        await supabase.functions.invoke("telegram-notify", {
          body: {
            planName: plan.name,
            price: Number(plan.price),
            playerNick: userNick || 'Não informado',
            paymentMethod: 'teste',
            purchaseDate: new Date().toISOString(),
            cashAmount: plan.cash_amount,
            crownAmount: plan.crown_amount,
            gpAmount: plan.gp_amount,
            hasWeapons: plan.has_permanent_weapons,
            weaponCount: plan.weapon_count,
            isTest: true
          }
        });
      }

      toast.success("Compra de teste criada e notificação enviada ao Telegram!");
      setSelectedWeapons([]);
    } catch (error: any) {
      console.error("Error creating test purchase:", error);
      toast.error(error.message || "Erro ao criar compra de teste");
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

  const copyPin = async (pin: string) => {
    try {
      await navigator.clipboard.writeText(pin);
      toast.success("PIN copiado!");
    } catch (error) {
      toast.error("Erro ao copiar");
    }
  };

  const copyAllPins = async () => {
    if (purchasedPins.length === 0) return;
    try {
      const allPins = purchasedPins.map(p => `${p.currency_type}: ${p.pin_code}`).join("\n");
      await navigator.clipboard.writeText(allPins);
      toast.success("Todos os PINs copiados!");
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

  return <div className={`min-h-screen bg-background ${isCombat ? "scanlines" : ""} ${isFuturista ? "hex-pattern" : ""}`}>
      <Header />
      
      <main className="pt-24 pb-12">
        {/* Hero Section */}
        <div className="relative overflow-hidden mb-12">
          <div className={`absolute inset-0 ${
            isFuturista 
              ? "bg-gradient-to-b from-primary/30 via-primary/10 to-transparent"
              : "bg-gradient-to-b from-primary/20 via-primary/5 to-transparent"
          }`} />
          <div className={`absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] ${
            isFuturista
              ? "from-primary/20 via-transparent to-transparent"
              : "from-primary/10 via-transparent to-transparent"
          }`} />
          
          {/* Futurista decorative elements */}
          {isFuturista && (
            <>
              <div className="absolute top-10 left-10 w-48 h-48 bg-primary/20 rounded-full blur-3xl animate-pulse-slow" />
              <div className="absolute bottom-0 right-20 w-64 h-64 bg-secondary/15 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: "1.5s" }} />
            </>
          )}
          
          <div className="container mx-auto px-4 py-12 relative">
            <div className="flex items-center justify-center flex-wrap gap-6">
              <div className="text-center w-full">
                <Button 
                  variant="ghost" 
                  onClick={() => navigate("/")} 
                  className={`mb-6 gap-2 font-rajdhani ${
                    isFuturista 
                      ? "hover:bg-primary/10 hover:text-primary" 
                      : "hover:bg-primary/10"
                  }`}
                >
                  <ArrowLeft className="w-4 h-4" />
                  Voltar
                </Button>

                {/* Page Title */}
                <h1 className={`text-4xl md:text-5xl lg:text-6xl font-black mb-4 font-orbitron ${
                  isFuturista 
                    ? "text-white neon-glow" 
                    : ""
                }`}>
                  LOJA <span className={`text-primary ${isFuturista ? "animate-neon-pulse" : ""}`}>VIP</span>
                </h1>

                {/* Shop Type Tabs - Centered */}
                <div className="flex justify-center gap-4 mb-6">
                  <button
                    onClick={() => setActiveShop('cash')}
                    className={`group relative flex items-center gap-3 px-6 py-4 rounded-xl transition-all duration-300 hover:scale-105 ${
                      activeShop === 'cash' 
                        ? isFuturista 
                          ? 'bg-primary text-primary-foreground shadow-[0_0_30px_hsl(var(--primary)/0.5)] animate-glow-pulse'
                          : 'bg-primary text-primary-foreground shadow-lg shadow-primary/30'
                        : isFuturista
                          ? 'bg-card/80 border border-primary/30 hover:border-primary/60 backdrop-blur-sm'
                          : 'bg-card border border-border hover:border-primary/50'
                    }`}
                  >
                    <div className={`p-2 rounded-lg ${activeShop === 'cash' ? 'bg-white/20' : 'bg-primary/10'}`}>
                      <ShoppingCart className={`w-6 h-6 ${activeShop === 'cash' ? 'text-primary-foreground' : 'text-primary'}`} />
                    </div>
                    <div className="text-left">
                      <div className={`text-lg font-bold font-orbitron ${activeShop === 'cash' ? 'text-primary-foreground' : 'text-foreground'}`}>
                        LOJA DE CASH
                      </div>
                      <div className={`text-xs font-rajdhani ${activeShop === 'cash' ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                        Comprar moedas e pacotes
                      </div>
                    </div>
                  </button>

                  {weaponShopEnabled && (
                    <button
                      onClick={() => setActiveShop('weapons')}
                      className={`group relative flex items-center gap-3 px-6 py-4 rounded-xl transition-all duration-300 hover:scale-105 ${
                        activeShop === 'weapons' 
                          ? isFuturista
                            ? 'bg-orange-600 text-white shadow-[0_0_30px_hsl(25_100%_50%/0.5)]'
                            : 'bg-orange-600 text-white shadow-lg shadow-orange-600/30'
                          : isFuturista
                            ? 'bg-card/80 border border-orange-500/30 hover:border-orange-500/60 backdrop-blur-sm'
                            : 'bg-card border border-border hover:border-orange-500/50'
                      }`}
                    >
                      <div className={`p-2 rounded-lg ${activeShop === 'weapons' ? 'bg-white/20' : 'bg-orange-500/10'}`}>
                        <Crosshair className={`w-6 h-6 ${activeShop === 'weapons' ? 'text-white' : 'text-orange-500'}`} />
                      </div>
                      <div className="text-left">
                        <div className={`text-lg font-bold font-orbitron ${activeShop === 'weapons' ? 'text-white' : 'text-foreground'}`}>
                          LOJA DE ARMAS
                        </div>
                        <div className={`text-xs font-rajdhani ${activeShop === 'weapons' ? 'text-white/70' : 'text-muted-foreground'}`}>
                          Comprar armas permanentes
                        </div>
                      </div>
                      {activeShop !== 'weapons' && (
                        <div className="absolute -top-1 -right-1 px-2 py-0.5 bg-orange-500 text-white text-[10px] font-bold rounded-full animate-pulse">
                          NOVO
                        </div>
                      )}
                    </button>
                  )}
                </div>

                {activeShop === 'cash' && (
                  <p className={`text-muted-foreground font-rajdhani ${isFuturista ? "text-foreground/70" : ""}`}>
                    FAÇA LOGIN PARA COMPRAR!    
                  </p>
                )}

                {user && (
                  <Button 
                    variant="outline" 
                    onClick={() => navigate("/my-purchases")} 
                    className={`mt-4 gap-2 font-rajdhani ${
                      isFuturista 
                        ? "border-primary/50 hover:bg-primary/20 hover:border-primary hover:shadow-[0_0_15px_hsl(var(--primary)/0.3)]"
                        : "border-primary/50 hover:bg-primary/10 hover:border-primary"
                    }`}
                  >
                    <Package className="w-4 h-4" />
                    Minhas Compras
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4">
          {/* Weapons Shop Section */}
          {activeShop === 'weapons' && weaponShopEnabled && (
            <WeaponShopSection 
              userNick={userNick}
              nickConfirmed={nickConfirmed}
              onShowNickVerification={() => setShowNickVerification(true)}
            />
          )}

          {/* Cash Shop Section */}
          {activeShop === 'cash' && (
            <>
              {/* Plans Grid */}
              {loading ? <div className="flex items-center justify-center py-20">
                  <div className="relative">
                    <div className="absolute inset-0 bg-primary/30 blur-xl rounded-full animate-pulse" />
                    <div className="relative flex flex-col items-center gap-4">
                      <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                      <span className="text-muted-foreground">Carregando ofertas...</span>
                    </div>
                  </div>
                </div> : plans.length === 0 ? <div className="text-center py-20">
                  <div className="inline-flex p-6 bg-card rounded-2xl border border-border mb-6">
                    <Coins className="w-16 h-16 text-muted-foreground" />
                  </div>
                  <h3 className="text-xl font-bold mb-2">Nenhum plano disponível</h3>
                  <p className="text-muted-foreground">
                    Volte em breve para conferir novas ofertas
                  </p>
                </div> : <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {plans.map((plan, index) => {
            const isBestValue = bestValuePlan?.id === plan.id && plans.length > 1;
            const available = availablePins[plan.id] || 0;
            const isOutOfStock = available === 0;
            const Icon = getPlanIcon(index);
            const gradientColor = getPlanColor(index);
            return <div key={plan.id} className={`group relative transition-all duration-500 animate-fade-in ${isOutOfStock ? "opacity-50 grayscale" : "hover:-translate-y-4 hover:scale-[1.03]"}`} style={{
              animationDelay: `${index * 100}ms`
            }}>
                    {/* Glow Effect */}
                    {!isOutOfStock && <div className={`absolute inset-0 bg-gradient-to-r ${gradientColor} opacity-0 group-hover:opacity-40 blur-2xl transition-all duration-500 rounded-2xl ${isFuturista ? "group-hover:animate-pulse" : isCombat ? "group-hover:animate-pulse" : ""}`} />}
                    
                    {/* Tactical Corner Accents for Combat Theme */}
                    {isCombat && !isOutOfStock && (
                      <>
                        <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-primary opacity-0 group-hover:opacity-100 transition-all duration-300 z-10" />
                        <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-primary opacity-0 group-hover:opacity-100 transition-all duration-300 z-10" />
                        <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-primary opacity-0 group-hover:opacity-100 transition-all duration-300 z-10" />
                        <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-primary opacity-0 group-hover:opacity-100 transition-all duration-300 z-10" />
                      </>
                    )}
                    
                    {/* Card */}
                    <div className={`relative h-full border overflow-hidden transition-all duration-300 ${
                      isCombat 
                        ? "bg-gradient-to-b from-card via-card to-card/80 rounded-lg" 
                        : "bg-card rounded-2xl"
                    } ${
                      isBestValue 
                        ? isFuturista
                          ? "border-primary shadow-[0_0_40px_hsl(var(--primary)/0.4)] animate-border-glow"
                          : isCombat
                            ? "border-primary shadow-[0_0_35px_hsl(var(--primary)/0.5)] pulse-border"
                            : "border-primary shadow-[0_0_30px_hsl(var(--primary)/0.3)]"
                        : isFuturista
                          ? "border-primary/30 group-hover:border-primary/70 group-hover:shadow-[0_0_25px_hsl(var(--primary)/0.3)]"
                          : isCombat
                            ? "border-primary/40 group-hover:border-primary group-hover:shadow-[0_0_30px_hsl(var(--primary)/0.4)]"
                            : "border-border group-hover:border-primary/50"
                    } ${isFuturista ? "backdrop-blur-sm bg-card/80" : ""}`}>
                      
                      {/* Scan Line Effect for Combat */}
                      {isCombat && !isOutOfStock && (
                        <div className="absolute inset-0 overflow-hidden opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
                          <div className="absolute w-full h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent animate-scan-down" />
                        </div>
                      )}
                      
                      {/* Best Value Badge */}
                      {isBestValue && !isOutOfStock && <div className={`absolute top-0 left-0 right-0 bg-gradient-to-r from-primary to-primary/80 text-primary-foreground text-center py-2 text-xs font-bold uppercase tracking-wider font-rajdhani ${
                        isFuturista ? "shadow-[0_5px_20px_hsl(var(--primary)/0.4)]" : ""
                      } ${isCombat ? "clip-path-tactical shadow-[0_5px_25px_hsl(var(--primary)/0.5)]" : ""}`}>
                          <div className="flex items-center justify-center gap-1">
                            <Star className="w-3 h-3 fill-current animate-pulse" />
                            <span className="glitch-text">MELHOR VALOR</span>
                            <Star className="w-3 h-3 fill-current animate-pulse" />
                          </div>
                        </div>}

                      {/* Out of Stock Badge */}
                      {isOutOfStock && <div className="absolute top-0 left-0 right-0 bg-destructive text-destructive-foreground text-center py-2 text-xs font-bold uppercase tracking-wider font-rajdhani">
                          ESGOTADO
                        </div>}

                      <div className={`p-6 ${isBestValue || isOutOfStock ? "pt-12" : ""}`}>
                        {/* Icon with Combat styling */}
                        <div className="flex justify-center mb-6">
                          <div className={`relative p-5 bg-gradient-to-br ${gradientColor} transition-all duration-300 group-hover:scale-110 ${
                            isCombat ? "rounded-lg" : "rounded-2xl"
                          }`}>
                            <Icon className={`w-10 h-10 text-white ${isCombat ? "group-hover:animate-pulse" : ""}`} />
                            {!isOutOfStock && <div className={`absolute inset-0 bg-gradient-to-br ${gradientColor} blur-lg opacity-50 -z-10 group-hover:opacity-80 transition-opacity ${isCombat ? "rounded-lg" : "rounded-2xl"}`} />}
                          </div>
                        </div>

                        {/* Name & Description */}
                        <div className="text-center mb-6">
                          <h3 className={`text-xl font-bold mb-2 font-orbitron ${isCombat ? "group-hover:text-primary transition-colors duration-300" : ""}`}>{plan.name}</h3>
                          {plan.description && <p className="text-sm text-muted-foreground line-clamp-2 font-rajdhani">
                              {plan.description}
                            </p>}
                        </div>

                        {/* Cash Amount with enhanced styling */}
                        <div className={`relative mb-6 ${isCombat ? "border-y border-primary/20 py-1" : ""}`}>
                          <div className={`absolute inset-0 bg-gradient-to-r from-transparent via-primary/10 to-transparent ${isFuturista || isCombat ? "animate-pulse" : ""}`} />
                          <div className="relative py-4 text-center">
                            <div className="flex items-center justify-center gap-2 mb-1">
                              <Coins className={`w-7 h-7 text-yellow-500 ${isFuturista ? "animate-bounce-subtle" : isCombat ? "group-hover:animate-bounce" : ""}`} />
                              <span className={`text-4xl font-black bg-gradient-to-r from-yellow-500 to-orange-500 bg-clip-text text-transparent font-orbitron ${isFuturista ? "text-shimmer" : ""}`}>
                                {plan.cash_amount.toLocaleString()}
                              </span>
                            </div>
                            <span className="text-xs text-muted-foreground uppercase tracking-widest font-rajdhani">
                              WarCash
                            </span>
                          </div>
                        </div>

                        {/* Crown & GP Amounts */}
                        {(plan.crown_amount > 0 || plan.gp_amount > 0) && (
                          <div className="flex justify-center gap-4 mb-4">
                            {plan.crown_amount > 0 && (
                              <div className="flex items-center gap-1 text-sm">
                                <Crown className="w-4 h-4 text-purple-400" />
                                <span className="font-bold text-purple-400 font-rajdhani">{plan.crown_amount.toLocaleString()}</span>
                              </div>
                            )}
                            {plan.gp_amount > 0 && (
                              <div className="flex items-center gap-1 text-sm">
                                <Gem className="w-4 h-4 text-cyan-400" />
                                <span className="font-bold text-cyan-400 font-rajdhani">{plan.gp_amount.toLocaleString()}</span>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Permanent Weapons Badge */}
                        {plan.has_permanent_weapons && (
                          <div className="flex items-center justify-center gap-2 mb-4">
                            <Badge className={`bg-orange-500/20 text-orange-400 border-orange-500/50 gap-1 font-rajdhani ${
                              isFuturista ? "shadow-[0_0_10px_hsl(25_100%_50%/0.3)]" : ""
                            } ${isCombat ? "animate-pulse" : ""}`}>
                              <Sword className="w-3 h-3" />
                              +{plan.weapon_count} Arma(s) Permanente(s)
                            </Badge>
                          </div>
                        )}

                        {/* Price with tactical styling */}
                        <div className={`text-center mb-6 ${isCombat ? "bg-background/50 rounded-lg py-3 border border-primary/20" : ""}`}>
                          <div className="text-sm text-muted-foreground mb-1 font-rajdhani">Por apenas</div>
                          <div className="text-3xl font-black font-orbitron">
                            <span className="text-muted-foreground text-lg">R$</span>{" "}
                            <span className={`${isFuturista ? "text-primary" : isCombat ? "text-primary cyber-glow" : "text-foreground"}`}>{Number(plan.price).toFixed(2)}</span>
                          </div>
                        </div>

                        {/* Button with enhanced effects */}
                        <Button className={`w-full gap-2 h-12 text-base font-bold transition-all duration-300 font-rajdhani hover:scale-105 ${
                          isBestValue && !isOutOfStock 
                            ? isFuturista
                              ? "bg-primary hover:bg-primary/90 shadow-[0_0_25px_hsl(var(--primary)/0.5)] hover:shadow-[0_0_40px_hsl(var(--primary)/0.7)]"
                              : isCombat
                                ? "bg-primary hover:bg-primary/90 shadow-[0_0_30px_hsl(var(--primary)/0.5)] hover:shadow-[0_0_45px_hsl(var(--primary)/0.7)]"
                                : "bg-primary hover:bg-primary/90 shadow-lg shadow-primary/30"
                            : isFuturista
                              ? "hover:shadow-[0_0_20px_hsl(var(--primary)/0.3)]"
                              : isCombat
                                ? "border-primary/50 hover:bg-primary hover:text-primary-foreground hover:shadow-[0_0_25px_hsl(var(--primary)/0.4)]"
                                : ""
                        }`} variant={isBestValue && !isOutOfStock ? "default" : "outline"} onClick={() => handlePurchase(plan)} disabled={purchasing === plan.id || isOutOfStock}>
                          {purchasing === plan.id ? <>
                              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                              Processando...
                            </> : isOutOfStock ? "Indisponível" : <>
                              <QrCode className={`w-5 h-5 ${isCombat ? "group-hover:animate-pulse" : ""}`} />
                              COMPRAR COM PIX
                            </>}
                        </Button>

                        {/* Admin Test Button */}
                        {isAdmin && (
                          <Button 
                            className="w-full gap-2 h-10 mt-2 bg-orange-500 hover:bg-orange-600 text-white"
                            onClick={() => handleTestPurchase(plan)} 
                            disabled={purchasing === plan.id}
                          >
                            {purchasing === plan.id ? (
                              <>
                                <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                                Processando...
                              </>
                            ) : (
                              <>
                                <AlertTriangle className="w-4 h-4" />
                                Teste Admin
                              </>
                            )}
                          </Button>
                        )}

                        {/* Stock - Only visible for admins with financial access */}
                        {isAdmin && (
                          <div className="mt-4">
                            <div className="flex items-center justify-center gap-2">
                              <div className={`w-2 h-2 rounded-full ${available > 5 ? "bg-green-500" : available > 0 ? "bg-yellow-500" : "bg-red-500"}`} />
                              <span className="text-xs text-muted-foreground">
                                {available > 0 ? `${available} em estoque` : "Sem estoque"}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>;
          })}
              </div>}

            {/* Features Section */}
            <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6">
              {[{
              icon: Shield,
              title: "Pagamento Seguro",
              desc: "Transações via PIX com confirmação instantânea"
            }, {
              icon: Zap,
              title: "Entrega Imediata",
              desc: "PIN disponível assim que o pagamento for confirmado"
            }, {
              icon: Sparkles,
              title: "Suporte 24/7",
              desc: "Equipe pronta para ajudar em qualquer problema"
            }].map((feature, i) => <div key={i} className={`flex items-start gap-4 p-6 rounded-xl border transition-all duration-300 hover:scale-105 ${
              isFuturista 
                ? "bg-card/60 backdrop-blur-sm border-primary/30 hover:border-primary/60 hover:shadow-[0_0_20px_hsl(var(--primary)/0.2)]"
                : "bg-card/50 border-border hover:border-primary/50"
            }`}>
                  <div className={`p-3 rounded-lg ${isFuturista ? "bg-primary/20" : "bg-primary/10"}`}>
                    <feature.icon className={`w-6 h-6 text-primary ${isFuturista ? "drop-shadow-[0_0_5px_hsl(var(--primary)/0.5)]" : ""}`} />
                  </div>
                  <div>
                    <h4 className="font-bold mb-1 font-orbitron">{feature.title}</h4>
                    <p className="text-sm text-muted-foreground font-rajdhani">{feature.desc}</p>
                  </div>
                </div>)}
            </div>
            </>
          )}
        </div>
      </main>

      {/* PIX Payment Dialog */}
      <Dialog open={pixDialog} onOpenChange={setPixDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <QrCode className="w-5 h-5 text-primary" />
              Pagamento PIX
            </DialogTitle>
            <DialogDescription>
              {currentPurchase?.planName} - Escaneie ou copie o código
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex flex-col items-center gap-6 py-4">
            {currentPurchase?.qrCodeBase64 && <div className="relative p-2 bg-white rounded-2xl shadow-lg">
                <img src={`data:image/png;base64,${currentPurchase.qrCodeBase64}`} alt="QR Code PIX" className="w-56 h-56 rounded-lg" />
              </div>}

            <div className="w-full space-y-3">
              <p className="text-sm text-muted-foreground text-center">
                Ou copie o código PIX:
              </p>
              <div className="flex gap-2">
                <code className="flex-1 p-3 text-xs bg-muted rounded-lg overflow-hidden text-ellipsis border">
                  {currentPurchase?.qrCode?.substring(0, 50)}...
                </code>
                <Button size="icon" variant="outline" onClick={copyToClipboard} className="shrink-0">
                  {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
            </div>

            <div className="flex items-center gap-2 text-primary animate-pulse">
              <div className="w-2 h-2 bg-primary rounded-full animate-ping" />
              <span className="text-sm font-medium">Aguardando pagamento...</span>
            </div>

            <p className="text-xs text-muted-foreground text-center opacity-70">
              Pagamentos via PIX não são reembolsáveis.
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* PIN Result Dialog */}
      <Dialog open={pinDialog} onOpenChange={setPinDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-green-500">
              <Sparkles className="w-5 h-5" />
              Pagamento Confirmado!
            </DialogTitle>
            <DialogDescription>
              {purchasedPins.length > 1 ? `Seus ${purchasedPins.length} PINs estão prontos para uso` : "Seu PIN de Cash está pronto para uso"}
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex flex-col gap-4 py-4">
            {purchasedPins.map((pin, index) => <div key={index} className="flex items-center justify-between p-4 rounded-xl bg-gradient-to-br from-green-500/20 to-emerald-500/20 border border-green-500/50">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Badge className={`${pin.currency_type === 'GP' ? 'bg-yellow-500' : pin.currency_type === 'CROWN' ? 'bg-purple-500' : 'bg-green-500'} text-white text-xs`}>
                      {pin.currency_type}
                    </Badge>
                    <span className="text-sm text-muted-foreground">PIN:</span>
                  </div>
                  <code className="text-xl font-black text-green-500 tracking-wider">
                    {pin.pin_code}
                  </code>
                </div>
                <Button size="sm" variant="outline" onClick={() => copyPin(pin.pin_code)}>
                  <Copy className="w-4 h-4" />
                </Button>
              </div>)}

            {purchasedPins.length > 1 && <Button onClick={copyAllPins} className="w-full gap-2 h-12 bg-green-600 hover:bg-green-700">
                <Copy className="w-4 h-4" />
                Copiar Todos os PINs
              </Button>}

            {purchasedPins.length === 1 && <Button onClick={() => copyPin(purchasedPins[0].pin_code)} className="w-full gap-2 h-12 bg-green-600 hover:bg-green-700">
                <Copy className="w-4 h-4" />
                Copiar PIN
              </Button>}

            <p className="text-xs text-muted-foreground text-center">
              {purchasedPins.length > 1 ? "Estes PINs também estão salvos em \"Minhas Compras\"" : "Este PIN também está salvo em \"Minhas Compras\""}
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Payment Method Selection Dialog */}
      <Dialog open={paymentMethodDialog} onOpenChange={(open) => {
        setPaymentMethodDialog(open);
        if (!open) {
          setCouponCode("");
          setAppliedCoupon(null);
        }
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-primary" />
              Finalizar Compra
            </DialogTitle>
            <DialogDescription>
              {selectedPlan?.name}
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex flex-col gap-4 py-4">
            {/* Weapon Selection Notice */}
            {selectedPlan?.has_permanent_weapons && (
              <Alert className="border-orange-500/50 bg-orange-500/10">
                <Sword className="h-4 w-4 text-orange-500" />
                <AlertDescription className="text-orange-200">
                  Este pacote inclui <strong>{selectedPlan.weapon_count} arma(s) permanente(s)</strong>! Você escolherá qual(is) arma(s) deseja antes de pagar.
                </AlertDescription>
              </Alert>
            )}

            {/* Price Display */}
            <div className="p-4 rounded-xl bg-muted/50 border">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground">Valor original:</span>
                <span className={`font-medium ${appliedCoupon ? "line-through text-muted-foreground" : "text-foreground"}`}>
                  R$ {selectedPlan?.price.toFixed(2)}
                </span>
              </div>
              
              {appliedCoupon && (
                <>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-green-500 flex items-center gap-1">
                      <Ticket className="w-4 h-4" />
                      Desconto ({appliedCoupon.discount_percent}%):
                    </span>
                    <span className="font-medium text-green-500">
                      - R$ {selectedPlan ? ((selectedPlan.price * appliedCoupon.discount_percent) / 100).toFixed(2) : "0.00"}
                    </span>
                  </div>
                  <div className="border-t pt-2 mt-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-lg">Total:</span>
                      <span className="font-black text-2xl text-green-500">
                        R$ {selectedPlan ? getDiscountedPrice(selectedPlan.price).toFixed(2) : "0.00"}
                      </span>
                    </div>
                  </div>
                </>
              )}
              
              {!appliedCoupon && (
                <div className="flex items-center justify-between border-t pt-2 mt-2">
                  <span className="font-bold text-lg">Total:</span>
                  <span className="font-black text-2xl text-primary">
                    R$ {selectedPlan?.price.toFixed(2)}
                  </span>
                </div>
              )}
            </div>

            {/* Coupon Input */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Ticket className="w-4 h-4" />
                Cupom de Desconto
              </Label>
              {appliedCoupon ? (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-green-500/10 border border-green-500/50">
                  <Badge className="bg-green-500 text-white">
                    {appliedCoupon.code}
                  </Badge>
                  <span className="text-sm text-green-600 flex-1">
                    {appliedCoupon.discount_percent}% de desconto aplicado
                  </span>
                  <Button variant="ghost" size="sm" onClick={removeCoupon} className="text-destructive hover:text-destructive">
                    Remover
                  </Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Input
                    placeholder="Digite o código"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    className="uppercase"
                    disabled={couponLoading}
                  />
                  <Button 
                    variant="outline" 
                    onClick={validateCoupon}
                    disabled={couponLoading || !couponCode.trim()}
                  >
                    {couponLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      "Aplicar"
                    )}
                  </Button>
                </div>
              )}
            </div>

            {/* Payment Methods */}
            <div className="space-y-2 pt-2">
              <Label>Forma de Pagamento</Label>
              <Button 
                variant="outline" 
                className="w-full h-16 flex-col gap-1 hover:bg-primary/10 hover:border-primary" 
                onClick={() => handlePaymentMethodSelect('pix')} 
                disabled={purchasing !== null}
              >
                <div className="flex items-center gap-2">
                  <QrCode className="w-5 h-5 text-primary" />
                  <span className="font-bold">
                    {selectedPlan?.has_permanent_weapons ? "Escolher Armas e Pagar com PIX" : "Pagar com PIX"}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground">Pagamento instantâneo</span>
              </Button>

              {creditCardEnabled && (
                <Button 
                  variant="outline" 
                  className="w-full h-16 flex-col gap-1 hover:bg-green-500/10 hover:border-green-500" 
                  onClick={() => handlePaymentMethodSelect('card')} 
                  disabled={purchasing !== null}
                >
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-green-500" />
                    <span className="font-bold">
                      {selectedPlan?.has_permanent_weapons ? "Escolher Armas e Pagar com Cartão" : "Cartão de Crédito"}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    Checkout Mercado Pago <ExternalLink className="w-3 h-3" />
                  </span>
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Nick Verification Modal */}
      <NickVerificationModal
        open={showNickVerification}
        onClose={() => {
          setShowNickVerification(false);
          setNickConfirmed(true);
          fetchUserProfile();
        }}
        currentNick={userNick}
        userId={user?.id || ""}
      />

      {/* Weapon Selection Modal (BEFORE payment) */}
      <WeaponCatalogModal
        open={showWeaponSelection}
        onClose={() => {
          setShowWeaponSelection(false);
          setPendingPaymentMethod(null);
        }}
        playerNick={userNick || ""}
        planName={selectedPlan?.name || ""}
        weaponCount={selectedPlan?.weapon_count || 1}
        shopPlanId={selectedPlan?.id}
        userId={user?.id}
        onWeaponsSelected={handleWeaponsSelected}
        mode="selection"
      />

      <Footer />
    </div>;
};
export default Shop;
