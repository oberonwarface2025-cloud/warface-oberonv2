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
import { ArrowLeft, Coins, Sparkles, Zap, Crown, Star, ShoppingCart, QrCode, Copy, Check, Package, Gem, Trophy, Shield, Flame, CreditCard, ExternalLink, Ticket, Loader2, AlertTriangle, Sword, Crosshair, Minus, Plus, Users } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import EsportsNavigation from "@/components/layouts/EsportsNavigation";
import CombatV2Header from "@/components/layouts/CombatV2Header";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import NickVerificationModal from "@/components/NickVerificationModal";
import WeaponCatalogModal from "@/components/WeaponCatalogModal";
import WeaponShopSection from "@/components/shop/WeaponShopSection";
import { PlanCard } from "@/components/shop/PlanCard";
import { SponsorPlanCard } from "@/components/shop/SponsorPlanCard";
import { VipPlanCard } from "@/components/shop/VipPlanCard";
import { ShopLayoutType } from "@/components/shop/ShopLayoutTypes";
import ShowcaseLayout from "@/components/shop/layouts/ShowcaseLayout";
import CompactLayout from "@/components/shop/layouts/CompactLayout";
import CatalogLayout from "@/components/shop/layouts/CatalogLayout";
import GamingLayout from "@/components/shop/layouts/GamingLayout";
import NeonLayout from "@/components/shop/layouts/NeonLayout";
import MilitaryLayout from "@/components/shop/layouts/MilitaryLayout";
import LuxuryLayout from "@/components/shop/layouts/LuxuryLayout";
import FuturisticLayout from "@/components/shop/layouts/FuturisticLayout";

interface ShopPlan {
  id: string;
  name: string;
  cash_amount: number;
  crown_amount: number;
  gp_amount: number;
  price: number;
  activation_price?: number | null;
  loyalty_months?: number | null;
  loyalty_discount_percent?: number | null;
  description: string | null;
  is_active: boolean;
  order_index: number;
  has_permanent_weapons: boolean;
  weapon_count: number;
  plan_type?: string;
  auto_activate?: boolean;
}

interface SelectedWeapon {
  id: string;
  name: string;
  category: string;
}

const Shop = () => {
  const [activeShop, setActiveShop] = useState<'cash' | 'weapons'>('cash');
  const [plans, setPlans] = useState<ShopPlan[]>([]);
  const [sponsorPlan, setSponsorPlan] = useState<ShopPlan | null>(null);
  const [vipPlan, setVipPlan] = useState<ShopPlan | null>(null);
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
  const [showPinAfterPurchase, setShowPinAfterPurchase] = useState(true);
  const [quantity, setQuantity] = useState(1);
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
  const [pendingTestPurchase, setPendingTestPurchase] = useState(false);
  const [showTestBonusChoice, setShowTestBonusChoice] = useState(false);
  const [testWithBonus, setTestWithBonus] = useState(false);
  
  // Coupon states
  const [couponCode, setCouponCode] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount_percent: number;
  } | null>(null);

  // Loyalty package state
  const [loyaltyMode, setLoyaltyMode] = useState(false);

  // Weapon shop enabled state
  const [weaponShopEnabled, setWeaponShopEnabled] = useState(true);
  
  // Shop layout state
  const [shopLayout, setShopLayout] = useState<ShopLayoutType>("classic");
  
  // Shop background state
  const [shopBgType, setShopBgType] = useState<string>("none");
  const [shopBgUrl, setShopBgUrl] = useState<string>("");
  
  // Card checkout modal state
  const [cardCheckoutUrl, setCardCheckoutUrl] = useState<string | null>(null);
  const [cardCheckoutDialog, setCardCheckoutDialog] = useState(false);
  
  const { theme } = useTheme();
  const { user, isAdmin, hasFinancialAccess } = useAuth();
  const navigate = useNavigate();
  
  const TEST_PURCHASE_EMAILS = ["weltomtavares01@gmail.com", "patricke985@gmail.com", "denisgabrielreis@gmail.com", "paulistinhabatera1351@gmail.com"];
  const canTestPurchase = isAdmin && hasFinancialAccess && !!user?.email && TEST_PURCHASE_EMAILS.includes(user.email);
  const isCombat = theme === "combat" || theme === "combat-v2";
  const isFuturista = theme === "futurista";
  const isEsports = theme === "esports";
  const isCombatV2 = theme === "combat-v2";

  useEffect(() => {
    fetchPlans();
    fetchAvailablePins();
    fetchCreditCardSetting();
    fetchWeaponShopSetting();
    fetchShowPinSetting();
    fetchShopLayout();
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
      // Fetch cash plans, sponsor plans, and vip plans (exclude weapon-only plans)
      const { data, error } = await supabase
        .from("shop_plans")
        .select("*")
        .eq("is_active", true)
        .or("plan_type.eq.cash,plan_type.eq.sponsor,plan_type.eq.vip,plan_type.is.null")
        .order("order_index", { ascending: true });
      if (error) throw error;
      
      // Separate sponsor and vip plans from regular plans
      const regularPlans = (data || []).filter(p => p.plan_type !== 'sponsor' && p.plan_type !== 'vip');
      const sponsor = (data || []).find(p => p.plan_type === 'sponsor');
      const vip = (data || []).find(p => p.plan_type === 'vip');
      
      setPlans(regularPlans);
      setSponsorPlan(sponsor || null);
      setVipPlan(vip || null);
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

  const fetchShowPinSetting = async () => {
    try {
      const { data, error } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "show_pin_after_purchase")
        .maybeSingle();

      if (!error && data) {
        setShowPinAfterPurchase(data.value === "true");
      }
    } catch (error) {
      console.error("Error fetching show pin setting:", error);
    }
  };

  const fetchShopLayout = async () => {
    try {
      const { data } = await supabase.from("site_settings").select("key, value").in("key", ["shop_layout", "shop_bg_type", "shop_bg_url"]);
      if (data) {
        data.forEach(s => {
          if (s.key === "shop_layout") setShopLayout(s.value as ShopLayoutType);
          if (s.key === "shop_bg_type") setShopBgType(s.value);
          if (s.key === "shop_bg_url") setShopBgUrl(s.value);
        });
      }
    } catch (error) {
      console.error("Error fetching shop layout:", error);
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
    // Always require nick confirmation before every purchase
    setSelectedPlan(plan);
    setCouponCode("");
    setAppliedCoupon(null);
    setSelectedWeapons([]);
    setQuantity(1);
    setLoyaltyMode(false);
    setShowNickVerification(true);
  };

  const getMaxQuantity = (planId: string) => {
    const available = availablePins[planId] || 0;
    return Math.min(available, 10); // Maximum 10 packages at once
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
        .select("code, discount_percent, quantity, used_count, is_active, min_price")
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

      const planPrice = selectedPlan ? Number(selectedPlan.price) : 0;
      if (data.min_price && data.min_price > 0 && planPrice < data.min_price) {
        toast.error(`Este cupom só é válido para compras a partir de R$ ${Number(data.min_price).toFixed(2).replace('.', ',')}`);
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

  // Get the effective price for the selected plan (activation vs renewal vs loyalty)
  const getEffectivePrice = () => {
    if (!selectedPlan) return 0;
    if ((selectedPlan.plan_type === 'sponsor' || selectedPlan.plan_type === 'vip') && loyaltyMode) {
      const activationPrice = Number(selectedPlan.activation_price || selectedPlan.price);
      const renewalPrice = Number(selectedPlan.price);
      const months = (selectedPlan.loyalty_months || 12) - 1;
      const totalBeforeDiscount = activationPrice + (renewalPrice * months);
      const loyaltyDiscount = Number(selectedPlan.loyalty_discount_percent || 0);
      return totalBeforeDiscount - (totalBeforeDiscount * loyaltyDiscount / 100);
    }
    if (selectedPlan.plan_type === 'sponsor' || selectedPlan.plan_type === 'vip') {
      return Number(selectedPlan.activation_price || selectedPlan.price);
    }
    return Number(selectedPlan.price);
  };

  const getTotalPrice = (price: number) => {
    if (selectedPlan?.plan_type === 'sponsor' || selectedPlan?.plan_type === 'vip') {
      const effective = getEffectivePrice();
      return getDiscountedPrice(effective);
    }
    const discounted = getDiscountedPrice(price);
    return discounted * quantity;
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
          selectedWeapons: plan.has_permanent_weapons ? weaponsToSend : null,
          quantity: quantity,
          loyaltyMode: loyaltyMode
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
        console.error("Pix function returned incomplete QR data:", data);
        toast.error(data?.error || "O Mercado Pago não retornou o QR Code Pix. Tente novamente.");
      }
    } catch (error: any) {
      console.error("Error creating Pix payment:", error);
      let message = error?.message || "Erro ao criar pagamento Pix";
      // Supabase FunctionsHttpError keeps the Edge Function response in context.
      try {
        const response = error?.context;
        if (response && typeof response.json === "function") {
          const details = await response.clone().json();
          message = details?.gateway_message
            ? `Mercado Pago: ${details.gateway_message}`
            : (details?.error || message);
        }
      } catch (readError) {
        console.warn("Could not read Pix function error response:", readError);
      }
      toast.error(message);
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
          selectedWeapons: plan.has_permanent_weapons ? weaponsToSend : null,
          quantity: quantity,
          loyaltyMode: loyaltyMode
        }
      });
      if (error) throw error;
      if (data.checkoutUrl) {
        setCardCheckoutUrl(data.checkoutUrl);
        setCardCheckoutDialog(true);
        toast.success("Checkout aberto! Complete o pagamento abaixo.");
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

  // Execute test purchase using the gm-test-purchase edge function (same as GM Shop)
  const executeTestPurchaseWithWeapons = async (plan: ShopPlan, weapons: SelectedWeapon[]) => {
    if (!user || !canTestPurchase) return;
    await executeGmTestPurchase(plan, weapons);
  };

  // Admin test purchase function - shows nick verification first
  const handleTestPurchase = (plan: ShopPlan) => {
    if (!user || !canTestPurchase) return;
    setSelectedPlan(plan);
    setSelectedWeapons([]);
    setShowTestBonusChoice(true);
  };

  const handleTestBonusChoice = (withBonus: boolean) => {
    setShowTestBonusChoice(false);
    setTestWithBonus(withBonus);
    setPendingTestPurchase(true);
    setShowNickVerification(true);
  };

  // Shared GM test purchase - calls the gm-test-purchase edge function (same flow as real purchase)
  const executeGmTestPurchase = async (plan: ShopPlan, weapons: SelectedWeapon[]) => {
    setPurchasing(plan.id);
    try {
      const { data, error } = await supabase.functions.invoke("gm-test-purchase", {
        body: {
          shopPlanId: plan.id,
          selectedWeapons: plan.has_permanent_weapons ? weapons : null,
          testWithBonus,
        },
      });

      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || "Erro desconhecido");

      // Show PINs if available
      if (data.assignedPins && data.assignedPins.length > 0 && showPinAfterPurchase) {
        setPurchasedPins(
          data.assignedPins.map((p: any) => ({ pin_code: p.pinCode, currency_type: p.currencyType }))
        );
        setPinDialog(true);
      }

      toast.success(data.message || "✅ Compra de teste realizada!");
      setSelectedWeapons([]);
      fetchAvailablePins();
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

  // Calculate padding based on esports layout
  const getEsportsPadding = () => {
    // Default esports layout (dock-right is most common)
    return "md:pr-24";
  };

  return (
    <div
      className={`relative min-h-screen w-full overflow-x-hidden ${isCombat ? "scanlines" : ""} ${isFuturista ? "hex-pattern" : ""}`}
    >
      {/* Shop Background - Video/Image/Gradient */}
      {shopBgType === "video" && shopBgUrl && (
        <div className="fixed inset-0 z-0 pointer-events-none">
          <video
            src={shopBgUrl}
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-background/70 backdrop-blur-[2px]" />
        </div>
      )}
      {shopBgType === "image" && shopBgUrl && (
        <div className="fixed inset-0 z-0 pointer-events-none">
          <img src={shopBgUrl} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-background/75 backdrop-blur-[2px]" />
        </div>
      )}
      {shopBgType === "gradient" && (
        <div className="fixed inset-0 z-0 pointer-events-none">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-background to-secondary/20 animate-pulse" style={{ animationDuration: "8s" }} />
        </div>
      )}

      {/* Full-screen background layer (fix: avoid centered/partial glow on E-sports shop) */}
      {isEsports && (
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-gradient-to-b from-primary/12 via-background to-background" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_right,_var(--tw-gradient-stops))] from-primary/18 via-transparent to-transparent" />
        </div>
      )}

      <div className="relative z-20">{isEsports ? <EsportsNavigation /> : isCombatV2 ? <CombatV2Header /> : <Header />}</div>
      
      <main className={`relative z-10 pt-24 pb-20 ${isEsports ? `px-4 ${getEsportsPadding()}` : ""}`}>
        {/* Hero Section */}
        <div className="relative overflow-hidden mb-12 -mt-24 pt-24">
          {/* Gradients only for non-esports themes (esports uses full-page bg) */}
          {!isEsports && (
            <>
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
            </>
          )}
          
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

        {/* Trust Badge - Compra Segura */}
        <div className="container mx-auto px-4 mb-8">
          <div className={`relative overflow-hidden rounded-2xl border p-6 ${
            isCombat ? "border-primary/30 bg-card/60 backdrop-blur-sm" : 
            isFuturista ? "border-primary/20 bg-card/40 backdrop-blur-md" :
            "border-green-500/20 bg-gradient-to-r from-green-500/5 via-muted/30 to-blue-500/5"
          }`}>
            {/* Decorative glow */}
            <div className="absolute -top-10 -left-10 w-32 h-32 bg-green-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
            
            <div className="relative flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6">
              {/* Shield icon + text */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-green-500/15 flex items-center justify-center shrink-0">
                  <Shield className="w-5 h-5 text-green-500" />
                </div>
                <div className="flex flex-col">
                  <span className={`text-base font-black tracking-wide ${isCombat ? "font-mono text-primary" : "text-foreground"}`}>
                    🔒 Compra 100% Segura
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Seus dados nunca são armazenados em nosso servidor
                  </span>
                </div>
              </div>

              {/* Divider */}
              <div className="h-px w-16 sm:h-10 sm:w-px bg-border shrink-0" />

              {/* Payment methods */}
              <div className="flex items-center gap-4">
                <div className="flex flex-col items-center gap-1.5 px-3 py-2 rounded-lg bg-background/50 border border-border/50">
                  <QrCode className="w-5 h-5 text-primary" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">PIX</span>
                </div>
                <div className="flex flex-col items-center gap-1.5 px-3 py-2 rounded-lg bg-background/50 border border-border/50">
                  <CreditCard className="w-5 h-5 text-primary" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Cartão</span>
                </div>
              </div>

              {/* Divider */}
              <div className="h-px w-16 sm:h-10 sm:w-px bg-border shrink-0" />

              {/* Mercado Pago */}
              <div className="flex items-center gap-3">
                <span className="text-[11px] text-muted-foreground">Processado por</span>
                <img 
                  src="/mercado-pago-logo.jpeg" 
                  alt="Mercado Pago" 
                  className="h-16 object-contain rounded"
                />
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
                </div> : plans.length === 0 && !sponsorPlan && !vipPlan ? <div className="text-center py-20">
                  <div className="inline-flex p-6 bg-card rounded-2xl border border-border mb-6">
                    <Coins className="w-16 h-16 text-muted-foreground" />
                  </div>
                  <h3 className="text-xl font-bold mb-2">Nenhum plano disponível</h3>
                  <p className="text-muted-foreground">
                    Volte em breve para conferir novas ofertas
                  </p>
                </div> : <>
                  {/* Render based on selected shop layout */}
                  {shopLayout !== "classic" ? (
                    (() => {
                      const gridProps = {
                        plans,
                        sponsorPlan,
                        vipPlan,
                        bestValuePlanId: bestValuePlan?.id || null,
                        availablePins,
                        purchasing,
                        isAdmin: canTestPurchase,
                        onPurchase: handlePurchase,
                        onTestPurchase: handleTestPurchase,
                      };
                      switch (shopLayout) {
                        case "showcase": return <ShowcaseLayout {...gridProps} />;
                        case "compact": return <CompactLayout {...gridProps} />;
                        case "catalog": return <CatalogLayout {...gridProps} />;
                        case "gaming": return <GamingLayout {...gridProps} />;
                        case "neon": return <NeonLayout {...gridProps} />;
                        case "military": return <MilitaryLayout {...gridProps} />;
                        case "luxury": return <LuxuryLayout {...gridProps} />;
                        case "futuristic": return <FuturisticLayout {...gridProps} />;
                        default: return null;
                      }
                    })()
                  ) : (
                    <>
                      {/* Classic Layout - Original */}
                      {plans.length > 0 && (
                        <>
                          <div className="flex items-center justify-center gap-3 mb-8">
                            <div className="h-px flex-1 max-w-[80px] bg-gradient-to-r from-transparent to-primary/50" />
                            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20">
                              <Coins className="w-5 h-5 text-primary" />
                              <h2 className="text-lg font-black font-orbitron tracking-wider">PACOTES DE CASH</h2>
                            </div>
                            <div className="h-px flex-1 max-w-[80px] bg-gradient-to-l from-transparent to-primary/50" />
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
                            {plans.map((plan, index) => {
                              const isBestValue = bestValuePlan?.id === plan.id && plans.length > 1;
                              const available = availablePins[plan.id] || 0;
                              const isOutOfStock = available === 0;
                              
                              return (
                                <div key={plan.id} className="relative">
                                  <PlanCard
                                    plan={plan}
                                    index={index}
                                    isBestValue={isBestValue}
                                    isOutOfStock={isOutOfStock}
                                    purchasing={purchasing === plan.id}
                                    isAdmin={canTestPurchase}
                                    onPurchase={() => handlePurchase(plan)}
                                    onTestPurchase={() => handleTestPurchase(plan)}
                                  />
                                  
                                  {canTestPurchase && (
                                    <div className="mt-2 flex items-center justify-center gap-2">
                                      <div className={`w-2 h-2 rounded-full ${available > 5 ? "bg-green-500" : available > 0 ? "bg-yellow-500" : "bg-red-500"}`} />
                                      <span className="text-xs text-muted-foreground">
                                        {available > 0 ? `${available} em estoque` : "Sem estoque"}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </>
                      )}

                      {(sponsorPlan || vipPlan) && plans.length > 0 && (
                        <div className="my-12 flex items-center gap-4">
                          <div className="flex-1 h-px bg-gradient-to-r from-transparent via-amber-500/30 to-transparent" />
                          <div className="flex items-center gap-2 text-amber-500/50">
                            <Star className="w-4 h-4" />
                            <span className="text-xs font-orbitron tracking-widest uppercase">Exclusivo</span>
                            <Star className="w-4 h-4" />
                          </div>
                          <div className="flex-1 h-px bg-gradient-to-r from-transparent via-amber-500/30 to-transparent" />
                        </div>
                      )}

                      {/* Sponsor + VIP Plans Side by Side */}
                      {(sponsorPlan || vipPlan) && (
                        <div className="mb-8">
                          <div className="flex items-center justify-center gap-3 mb-6">
                            <div className="h-px flex-1 max-w-[80px] bg-gradient-to-r from-transparent to-amber-500/50" />
                            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/10 border border-amber-500/20">
                              <Crown className="w-5 h-5 text-amber-500" />
                              <h2 className="text-lg font-black font-orbitron tracking-wider text-amber-400">
                                PLANOS ASSINATURA
                              </h2>
                            </div>
                            <div className="h-px flex-1 max-w-[80px] bg-gradient-to-l from-transparent to-amber-500/50" />
                          </div>
                          <div className={`grid gap-6 ${sponsorPlan && vipPlan ? 'grid-cols-1 lg:grid-cols-2 max-w-5xl' : 'max-w-2xl'} mx-auto`}>
                            {vipPlan && (
                              <VipPlanCard
                                plan={vipPlan}
                                isOutOfStock={false}
                                purchasing={purchasing === vipPlan.id}
                                isAdmin={canTestPurchase}
                                onPurchase={() => handlePurchase(vipPlan)}
                                onTestPurchase={() => handleTestPurchase(vipPlan)}
                              />
                            )}
                            {sponsorPlan && (
                              <SponsorPlanCard
                                plan={sponsorPlan}
                                isOutOfStock={false}
                                purchasing={purchasing === sponsorPlan.id}
                                isAdmin={canTestPurchase}
                                onPurchase={() => handlePurchase(sponsorPlan)}
                                onTestPurchase={() => handleTestPurchase(sponsorPlan)}
                              />
                            )}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </>}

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

      {/* Card Checkout Modal */}
      <Dialog open={cardCheckoutDialog} onOpenChange={(open) => {
        setCardCheckoutDialog(open);
        if (!open) setCardCheckoutUrl(null);
      }}>
        <DialogContent className="w-[95vw] max-w-[95vw] sm:max-w-2xl h-[90vh] max-h-[90vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="p-6 pb-2">
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-primary" />
              Pagamento com Cartão
            </DialogTitle>
            <DialogDescription>
              Complete o pagamento abaixo. Após finalizar, feche esta janela.
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 px-2 pb-2 min-h-0 overflow-hidden">
            {cardCheckoutUrl && (
              <iframe
                src={cardCheckoutUrl}
                className="w-full h-full rounded-lg border-0"
                title="Checkout Mercado Pago"
                allow="payment"
                style={{ overflow: 'hidden' }}
              />
            )}
          </div>
          <div className="p-4 pt-2 border-t flex justify-between items-center">
            <span className="text-xs text-muted-foreground">Ambiente seguro do Mercado Pago</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => cardCheckoutUrl && window.open(cardCheckoutUrl, '_blank')}
            >
              <ExternalLink className="w-4 h-4 mr-1" />
              Abrir em nova aba
            </Button>
          </div>
        </DialogContent>
      </Dialog>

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
                <img
                  src={currentPurchase.qrCodeBase64.startsWith("data:image/")
                    ? currentPurchase.qrCodeBase64
                    : `data:image/png;base64,${currentPurchase.qrCodeBase64}`}
                  alt="QR Code PIX"
                  className="w-56 h-56 rounded-lg object-contain"
                  onError={() => toast.error("Não foi possível exibir a imagem do QR Code Pix.")}
                />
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

      {/* PIN Result / Success Dialog */}
      <Dialog open={pinDialog} onOpenChange={setPinDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-green-500">
              <Sparkles className="w-5 h-5" />
              Compra Efetuada com Sucesso!
            </DialogTitle>
            <DialogDescription>
              {showPinAfterPurchase
                ? (purchasedPins.length > 1 ? `Seus ${purchasedPins.length} PINs estão prontos para uso` : "Seu PIN de Cash está pronto para uso")
                : "Seu Cash já foi creditado na sua conta do jogo!"
              }
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex flex-col gap-4 py-4">
            {!showPinAfterPurchase ? (
              <>
                <div className="text-center p-6 rounded-xl bg-gradient-to-br from-green-500/20 to-emerald-500/20 border border-green-500/50">
                  <Check className="w-16 h-16 text-green-500 mx-auto mb-4" />
                  <h3 className="text-2xl font-black text-green-500 mb-2">Cash Creditado!</h3>
                  <p className="text-muted-foreground">
                    O Cash já foi creditado automaticamente na sua conta do jogo.
                  </p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Verifique seu saldo no jogo. Caso tenha algum problema, entre em contato com o suporte.
                  </p>
                </div>

                <Alert className="border-yellow-500/50 bg-yellow-500/10">
                  <AlertTriangle className="h-4 w-4 text-yellow-500" />
                  <AlertDescription className="text-yellow-200">
                    <strong>Importante:</strong> O crédito é feito no nick informado na compra. Se o nick estiver errado, o Cash não poderá ser transferido.
                  </AlertDescription>
                </Alert>
              </>
            ) : (
              <>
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
              </>
            )}

            <p className="text-xs text-muted-foreground text-center">
              {showPinAfterPurchase
                ? (purchasedPins.length > 1 ? "Estes PINs também estão salvos em \"Minhas Compras\"" : "Este PIN também está salvo em \"Minhas Compras\"")
                : "Detalhes da compra disponíveis em \"Minhas Compras\""
              }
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

            {/* Sponsor Plan - Loyalty Toggle */}
            {selectedPlan?.plan_type === 'sponsor' && Number(selectedPlan.loyalty_discount_percent || 0) > 0 && (
              <div className="space-y-3">
                <Label className="flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-500" />
                  Tipo de Compra
                </Label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setLoyaltyMode(false)}
                    className={`p-3 rounded-lg border text-left transition-all ${
                      !loyaltyMode
                        ? 'border-amber-500 bg-amber-500/10 ring-1 ring-amber-500'
                        : 'border-border hover:border-amber-500/50'
                    }`}
                  >
                    <div className="text-sm font-bold">Ativação Mensal</div>
                    <div className="text-xs text-muted-foreground">
                      R$ {Number(selectedPlan.activation_price || selectedPlan.price).toFixed(2)}
                    </div>
                  </button>
                  <button
                    onClick={() => setLoyaltyMode(true)}
                    className={`p-3 rounded-lg border text-left transition-all relative ${
                      loyaltyMode
                        ? 'border-green-500 bg-green-500/10 ring-1 ring-green-500'
                        : 'border-border hover:border-green-500/50'
                    }`}
                  >
                    <div className="absolute -top-2 -right-2 px-2 py-0.5 bg-green-500 text-white text-[10px] font-bold rounded-full">
                      -{selectedPlan.loyalty_discount_percent}%
                    </div>
                    <div className="text-sm font-bold">Fidelidade {selectedPlan.loyalty_months || 12} meses</div>
                    <div className="text-xs text-muted-foreground">
                      Valor total com desconto
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* Quantity Selector - Only for non-weapon, non-sponsor packages */}
            {selectedPlan && !selectedPlan.has_permanent_weapons && selectedPlan.plan_type !== 'sponsor' && (
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Package className="w-4 h-4" />
                  Quantidade
                </Label>
                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1}
                    className="h-10 w-10"
                  >
                    <Minus className="w-4 h-4" />
                  </Button>
                  <div className="flex-1 text-center">
                    <span className="text-2xl font-bold font-orbitron">{quantity}</span>
                    <span className="text-sm text-muted-foreground ml-2">
                      {quantity === 1 ? 'pacote' : 'pacotes'}
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setQuantity(Math.min(getMaxQuantity(selectedPlan.id), quantity + 1))}
                    disabled={quantity >= getMaxQuantity(selectedPlan.id)}
                    className="h-10 w-10"
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
                {getMaxQuantity(selectedPlan.id) > 1 && (
                  <p className="text-xs text-muted-foreground text-center">
                    Máximo: {getMaxQuantity(selectedPlan.id)} pacotes disponíveis
                  </p>
                )}
              </div>
            )}

            {/* Price Display */}
            <div className="p-4 rounded-xl bg-muted/50 border">
              {selectedPlan?.plan_type === 'sponsor' ? (
                <>
                  {loyaltyMode ? (
                    <>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm text-muted-foreground">Ativação:</span>
                        <span className="font-medium">R$ {Number(selectedPlan.activation_price || selectedPlan.price).toFixed(2)}</span>
                      </div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm text-muted-foreground">
                          + {(selectedPlan.loyalty_months || 12) - 1} meses × R$ {Number(selectedPlan.price).toFixed(2)}:
                        </span>
                        <span className="font-medium">
                          R$ {(Number(selectedPlan.price) * ((selectedPlan.loyalty_months || 12) - 1)).toFixed(2)}
                        </span>
                      </div>
                      {Number(selectedPlan.loyalty_discount_percent || 0) > 0 && (
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm text-green-500 flex items-center gap-1">
                            <Ticket className="w-4 h-4" />
                            Desconto fidelidade ({selectedPlan.loyalty_discount_percent}%):
                          </span>
                          <span className="font-medium text-green-500">
                            - R$ {(
                              (Number(selectedPlan.activation_price || selectedPlan.price) + Number(selectedPlan.price) * ((selectedPlan.loyalty_months || 12) - 1)) *
                              Number(selectedPlan.loyalty_discount_percent || 0) / 100
                            ).toFixed(2)}
                          </span>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-muted-foreground">Valor de ativação:</span>
                      <span className={`font-medium ${appliedCoupon ? "line-through text-muted-foreground" : "text-foreground"}`}>
                        R$ {Number(selectedPlan.activation_price || selectedPlan.price).toFixed(2)}
                      </span>
                    </div>
                  )}
                  
                  {appliedCoupon && (
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-green-500 flex items-center gap-1">
                        <Ticket className="w-4 h-4" />
                        Cupom ({appliedCoupon.discount_percent}%):
                      </span>
                      <span className="font-medium text-green-500">
                        - R$ {(getEffectivePrice() * appliedCoupon.discount_percent / 100).toFixed(2)}
                      </span>
                    </div>
                  )}

                  <div className="border-t pt-2 mt-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-lg">Total:</span>
                      <span className={`font-black text-2xl ${appliedCoupon || loyaltyMode ? "text-green-500" : "text-primary"}`}>
                        R$ {getTotalPrice(selectedPlan.price).toFixed(2)}
                      </span>
                    </div>
                    {!loyaltyMode && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Renovação mensal: R$ {Number(selectedPlan.price).toFixed(2)}/mês
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-muted-foreground">Valor unitário:</span>
                    <span className={`font-medium ${appliedCoupon ? "line-through text-muted-foreground" : "text-foreground"}`}>
                      R$ {selectedPlan?.price.toFixed(2)}
                    </span>
                  </div>
                  
                  {appliedCoupon && (
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-green-500 flex items-center gap-1">
                        <Ticket className="w-4 h-4" />
                        Desconto ({appliedCoupon.discount_percent}%):
                      </span>
                      <span className="font-medium text-green-500">
                        - R$ {selectedPlan ? ((selectedPlan.price * appliedCoupon.discount_percent) / 100).toFixed(2) : "0.00"}
                      </span>
                    </div>
                  )}

                  {quantity > 1 && (
                    <div className="flex items-center justify-between mb-2 text-sm">
                      <span className="text-muted-foreground">Subtotal ({quantity}x):</span>
                      <span className="font-medium">
                        R$ {selectedPlan ? (getDiscountedPrice(selectedPlan.price) * quantity).toFixed(2) : "0.00"}
                      </span>
                    </div>
                  )}
                  
                  <div className="border-t pt-2 mt-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-lg">Total:</span>
                      <span className={`font-black text-2xl ${appliedCoupon ? "text-green-500" : "text-primary"}`}>
                        R$ {selectedPlan ? getTotalPrice(selectedPlan.price).toFixed(2) : "0.00"}
                      </span>
                    </div>
                  </div>
                </>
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
      {/* Test Bonus Choice Dialog */}
      <Dialog open={showTestBonusChoice} onOpenChange={setShowTestBonusChoice}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-orange-500" />
              Tipo de Teste
            </DialogTitle>
            <DialogDescription>
              Como deseja testar a compra do plano <strong>{selectedPlan?.name}</strong>?
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-3 pt-2">
            <Button
              onClick={() => handleTestBonusChoice(true)}
              className="gap-2 bg-gradient-to-r from-primary to-yellow-500 hover:from-primary/90 hover:to-yellow-500/90"
            >
              <Sparkles className="w-4 h-4" />
              Compra com Bônus (1ª compra + 30k)
            </Button>
            <Button
              variant="outline"
              onClick={() => handleTestBonusChoice(false)}
              className="gap-2"
            >
              <Package className="w-4 h-4" />
              Compra Normal (sem bônus)
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <NickVerificationModal
        open={showNickVerification}
        onClose={async () => {
          setShowNickVerification(false);
          setNickConfirmed(true);
          
          // Refresh nick from DB
          if (user) {
            const { data } = await supabase
              .from("profiles")
              .select("nick, nick_confirmed")
              .eq("id", user.id)
              .maybeSingle();
            if (data?.nick) {
              setUserNick(data.nick);
              setNickConfirmed(data.nick_confirmed || false);
            }
          }

          if (!selectedPlan) return;

          // If this is a test purchase (admin), go straight to edge function
          if (pendingTestPurchase) {
            setPendingTestPurchase(false);
            if (selectedPlan.has_permanent_weapons) {
              setPendingPaymentMethod('test');
              setShowWeaponSelection(true);
            } else {
              executeGmTestPurchase(selectedPlan, []);
            }
            return;
          }

          // Regular purchase: open payment method dialog
          setPaymentMethodDialog(true);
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
        tempWeaponCount={(selectedPlan as any)?.temp_weapon_count || 0}
        shopPlanId={selectedPlan?.id}
        userId={user?.id}
        onWeaponsSelected={handleWeaponsSelected}
        mode="selection"
      />

      {!isEsports && <Footer />}
    </div>
  );
};
export default Shop;
