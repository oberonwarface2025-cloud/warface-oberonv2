import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { 
  Crown, Shield, Calendar, Clock, Gift, Sword, 
  Copy, Check, AlertTriangle, ArrowLeft, Sparkles,
  Coins, CreditCard, RefreshCw, Star, Zap, Trophy, FlaskConical
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import EsportsNavigation from "@/components/layouts/EsportsNavigation";
import CombatV2Header from "@/components/layouts/CombatV2Header";
import WeaponCatalogModal from "@/components/WeaponCatalogModal";
import { toast } from "sonner";
import { format, differenceInDays, differenceInHours, addMonths } from "date-fns";
import { ptBR } from "date-fns/locale";

interface SponsorSubscription {
  id: string;
  user_id: string;
  shop_plan_id: string;
  purchase_id: string | null;
  status: string;
  started_at: string;
  expires_at: string;
  renewed_at: string | null;
  weapons_selected: any;
  weapons_claimed: boolean;
  shop_plans?: {
    name: string;
    price: number;
    cash_amount: number;
    crown_amount: number;
    gp_amount: number;
    has_permanent_weapons: boolean;
    weapon_count: number;
    temp_weapon_count: number;
    renewal_weapon_count: number;
    description: string | null;
  };
}

interface SponsorPin {
  id: string;
  pin_code: string;
  currency_type: string;
  period_start: string;
  period_end: string;
  created_at: string;
}

interface SelectedWeapon {
  id: string;
  name: string;
  category: string;
  order_index?: number | null;
  isTemporary?: boolean;
}

const Vip = () => {
  const [subscription, setSubscription] = useState<SponsorSubscription | null>(null);
  const [pins, setPins] = useState<SponsorPin[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedPin, setCopiedPin] = useState<string | null>(null);
  const [showWeaponSelection, setShowWeaponSelection] = useState(false);
  const [selectedWeapons, setSelectedWeapons] = useState<SelectedWeapon[]>([]);
  const [claimingWeapons, setClaimingWeapons] = useState(false);
  const [renewLoading, setRenewLoading] = useState(false);
  const [renewalPaid, setRenewalPaid] = useState(false);
  const [showRenewalPayment, setShowRenewalPayment] = useState(false);
  const [pixData, setPixData] = useState<any>(null);
  const [cardUrl, setCardUrl] = useState<string | null>(null);
  const [copiedPix, setCopiedPix] = useState(false);
  const [renewalPlanId, setRenewalPlanId] = useState<string | null>(null);
  const [renewalPlanData, setRenewalPlanData] = useState<any>(null);
  
  // Nick prompt + PIN activation state
  const [showNickPrompt, setShowNickPrompt] = useState(false);
  const [nickInput, setNickInput] = useState("");
  const [activatingPins, setActivatingPins] = useState(false);
  const [renewalPurchaseId, setRenewalPurchaseId] = useState<string | null>(null);
  const [pollingPayment, setPollingPayment] = useState(false);
  
  // Test renewal state (admin only)
  const [showTestRenewal, setShowTestRenewal] = useState(false);
  const [testNickInput, setTestNickInput] = useState("");
  const [testRenewalLoading, setTestRenewalLoading] = useState(false);
  const { theme } = useTheme();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const isEsports = theme === "esports";
  const isFuturista = theme === "futurista";
  const isCombat = theme === "combat" || theme === "combat-v2";
  const isCombatV2 = theme === "combat-v2";

  useEffect(() => {
    if (!user) {
      navigate("/auth");
      return;
    }
    fetchSubscription();
    fetchPins();
    fetchRenewalPlan();
  }, [user]);

  const fetchRenewalPlan = async () => {
    const { data } = await supabase
      .from("shop_plans")
      .select("id, cash_amount, crown_amount, gp_amount, weapon_count, renewal_weapon_count, temp_weapon_count, price")
      .eq("plan_type", "sponsor_renewal")
      .maybeSingle();
    if (data) {
      setRenewalPlanId(data.id);
      setRenewalPlanData(data);
    }
  };

  const fetchSubscription = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from("sponsor_subscriptions")
        .select(`
          *,
          shop_plans (
            name, price, cash_amount, crown_amount, gp_amount,
            has_permanent_weapons, weapon_count, temp_weapon_count, renewal_weapon_count, description
          )
        `)
        .eq("user_id", user.id)
        .eq("status", "active")
        .maybeSingle();

      if (error) throw error;
      setSubscription(data as SponsorSubscription | null);
    } catch (error) {
      console.error("Error fetching subscription:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPins = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from("sponsor_pins")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setPins(data || []);
    } catch (error) {
      console.error("Error fetching pins:", error);
    }
  };

  const copyPin = async (pin: string) => {
    try {
      await navigator.clipboard.writeText(pin);
      setCopiedPin(pin);
      toast.success("PIN copiado!");
      setTimeout(() => setCopiedPin(null), 2000);
    } catch (error) {
      toast.error("Erro ao copiar");
    }
  };

  const getDaysRemaining = () => {
    if (!subscription) return 0;
    return Math.max(0, differenceInDays(new Date(subscription.expires_at), new Date()));
  };

  const getHoursRemaining = () => {
    if (!subscription) return 0;
    return Math.max(0, differenceInHours(new Date(subscription.expires_at), new Date()) % 24);
  };

  const getProgressPercent = () => {
    if (!subscription) return 0;
    const total = 30; // 30 days subscription
    const remaining = getDaysRemaining();
    return ((total - remaining) / total) * 100;
  };


  // Check if the current period has a confirmed payment
  // First activation: purchase_id on subscription should be approved
  // Renewal: there should be an approved purchase created within or near the current period
  useEffect(() => {
    const checkPaymentStatus = async () => {
      if (!subscription) return;
      
      // Calculate a start window: 1 hour before started_at to catch activation purchases
      const periodStart = new Date(new Date(subscription.started_at).getTime() - 60 * 60 * 1000).toISOString();
      
      const { data: recentPurchase } = await supabase
        .from("purchases")
        .select("payment_status")
        .eq("user_id", subscription.user_id)
        .eq("shop_plan_id", subscription.shop_plan_id)
        .eq("payment_status", "approved")
        .gte("created_at", periodStart)
        .limit(1)
        .maybeSingle();
      
      if (recentPurchase) {
        setRenewalPaid(true);
      }
    };
    checkPaymentStatus();
  }, [subscription]);

  const canClaimWeapons = () => {
    if (!subscription) return false;
    if (!subscription.shop_plans?.has_permanent_weapons) return false;
    if (subscription.weapons_claimed) return false;
    // Must have confirmed payment for the current period
    if (!renewalPaid) return false;
    return true;
  };

  // Determine weapon counts based on whether this is first activation or renewal
  const isRenewal = !!subscription?.renewed_at;
  const permanentWeaponCount = isRenewal 
    ? (subscription?.shop_plans?.renewal_weapon_count || 0) 
    : (subscription?.shop_plans?.weapon_count || 0);
  const tempWeaponCount = isRenewal 
    ? 0 
    : (subscription?.shop_plans?.temp_weapon_count || 0);
  const totalWeaponCount = permanentWeaponCount + tempWeaponCount;

  const handleWeaponsSelected = async (weapons: SelectedWeapon[]) => {
    if (!subscription) return;
    setClaimingWeapons(true);
    
    try {
      // Tag weapons as permanent or temporary based on selection order
      const taggedWeapons = weapons.map((w, idx) => ({
        ...w,
        isTemporary: idx >= permanentWeaponCount
      }));

      // Update subscription with selected weapons
      const { error: updateError } = await supabase
        .from("sponsor_subscriptions")
        .update({
          weapons_selected: taggedWeapons as any,
          weapons_claimed: true
        })
        .eq("id", subscription.id);

      if (updateError) throw updateError;

      // Get user profile for nick
      const { data: profile } = await supabase
        .from("profiles")
        .select("nick")
        .eq("id", user?.id)
        .maybeSingle();

      // Create weapon_request record for confirm button
      let weaponRequestId: string | null = null;
      const { data: insertData, error: insertError } = await supabase
        .from("weapon_requests")
        .insert([{
          purchase_id: subscription.purchase_id || subscription.id,
          shop_plan_id: subscription.shop_plan_id,
          user_id: user?.id!,
          weapon_count: taggedWeapons.length,
          weapons_selected: taggedWeapons as any,
          status: 'pending'
        }])
        .select('id')
        .single();

      if (!insertError && insertData) {
        weaponRequestId = insertData.id;
      }

      // Send Telegram notification with temp/permanent tags
      await supabase.functions.invoke("telegram-weapon-request", {
        body: {
          playerNick: profile?.nick || user?.email,
          planName: subscription.shop_plans?.name || "Patrocinador",
          planPrice: isRenewal ? undefined : (subscription.shop_plans?.price || 0),
          cashAmount: isRenewal ? undefined : (subscription.shop_plans?.cash_amount || 0),
          crownAmount: isRenewal ? undefined : (subscription.shop_plans?.crown_amount || 0),
          gpAmount: isRenewal ? undefined : (subscription.shop_plans?.gp_amount || 0),
          weapons: taggedWeapons.map(w => ({
            name: w.name,
            category: w.category,
            order_index: w.order_index,
            isTemporary: w.isTemporary
          })),
          requestDate: new Date().toISOString(),
          isSponsor: true,
          isRenewal,
          weaponRequestId
        }
      });

      setSelectedWeapons(weapons);
      setShowWeaponSelection(false);
      toast.success("Armas selecionadas! Aguarde a liberação.");
      fetchSubscription();
    } catch (error: any) {
      console.error("Error claiming weapons:", error);
      toast.error(error.message || "Erro ao selecionar armas");
    } finally {
      setClaimingWeapons(false);
    }
  };

  const handleRenew = () => {
    setShowRenewalPayment(true);
  };

  const handlePixRenewal = async () => {
    if (!subscription) return;
    const planId = renewalPlanId || subscription.shop_plan_id;
    setRenewLoading(true);
    
    try {
      const { data, error } = await supabase.functions.invoke("create-pix-payment", {
        body: {
          shopPlanId: planId,
          isSponsorRenewal: true,
          subscriptionId: subscription.id
        }
      });

      if (error) throw error;

      if (data.qrCode) {
        setPixData(data);
        if (data.purchaseId) {
          setRenewalPurchaseId(data.purchaseId);
          startPollingPayment(data.purchaseId);
        }
      }
    } catch (error: any) {
      console.error("Error renewing:", error);
      toast.error(error.message || "Erro ao renovar");
    } finally {
      setRenewLoading(false);
    }
  };

  const handleCardRenewal = async () => {
    if (!subscription) return;
    const planId = renewalPlanId || subscription.shop_plan_id;
    setRenewLoading(true);
    
    try {
      const { data, error } = await supabase.functions.invoke("create-card-payment", {
        body: {
          shopPlanId: planId,
          isSponsorRenewal: true,
          subscriptionId: subscription.id
        }
      });

      if (error) throw error;

      if (data.init_point) {
        setCardUrl(data.init_point);
        if (data.purchaseId) {
          setRenewalPurchaseId(data.purchaseId);
          startPollingPayment(data.purchaseId);
        }
      }
    } catch (error: any) {
      console.error("Error renewing:", error);
      toast.error(error.message || "Erro ao renovar");
    } finally {
      setRenewLoading(false);
    }
  };

  const startPollingPayment = (purchaseId: string) => {
    setPollingPayment(true);
    const interval = setInterval(async () => {
      const { data } = await supabase
        .from("purchases")
        .select("payment_status")
        .eq("id", purchaseId)
        .maybeSingle();

      if (data?.payment_status === "approved") {
        clearInterval(interval);
        setPollingPayment(false);
        setShowRenewalPayment(false);
        setPixData(null);
        setCardUrl(null);
        setRenewalPaid(true);
        
        // Pre-fill nick from profile
        const { data: profile } = await supabase
          .from("profiles")
          .select("nick")
          .eq("id", user?.id)
          .maybeSingle();
        setNickInput(profile?.nick || "");
        setShowNickPrompt(true);
        
        toast.success("Pagamento aprovado! Informe seu nick para ativar os PINs.");
        fetchSubscription();
        fetchPins();
      }
    }, 5000); // Poll every 5 seconds

    // Stop polling after 10 minutes
    setTimeout(() => {
      clearInterval(interval);
      setPollingPayment(false);
    }, 600000);
  };

  const handleActivateRenewalPins = async () => {
    if (!nickInput.trim()) {
      toast.error("Informe o nick do jogador");
      return;
    }
    if (!renewalPurchaseId) return;

    setActivatingPins(true);
    try {
      // Get the PINs assigned to this purchase
      const { data: purchasePins } = await supabase
        .from("purchase_pins")
        .select("cash_pin_id, cash_pins(pin_code, currency_type)")
        .eq("purchase_id", renewalPurchaseId);

      if (!purchasePins || purchasePins.length === 0) {
        toast.info("Nenhum PIN encontrado para ativar. Os PINs serão ativados automaticamente.");
        setShowNickPrompt(false);
        return;
      }

      const pinCodes = purchasePins
        .filter((pp: any) => pp.cash_pins)
        .map((pp: any) => ({
          pinCode: pp.cash_pins.pin_code,
          currencyType: pp.cash_pins.currency_type,
        }));

      if (pinCodes.length === 0) {
        toast.info("Nenhum PIN para ativar.");
        setShowNickPrompt(false);
        return;
      }

      await supabase.auth.refreshSession();
      const { data, error } = await supabase.functions.invoke("activate-pin", {
        body: {
          playerNick: nickInput.trim(),
          pinCodes,
        }
      });

      if (error) throw error;

      if (data?.success) {
        toast.success(`${pinCodes.length} PIN(s) ativado(s) para ${nickInput.trim()}!`);
      } else {
        toast.error("Alguns PINs falharam na ativação. Verifique no histórico.");
      }

      setShowNickPrompt(false);
      fetchPins();
    } catch (error: any) {
      console.error("Error activating pins:", error);
      toast.error(error.message || "Erro ao ativar PINs");
    } finally {
      setActivatingPins(false);
    }
  };

  const copyPixCode = async () => {
    if (!pixData?.qrCode) return;
    try {
      await navigator.clipboard.writeText(pixData.qrCode);
      setCopiedPix(true);
      toast.success("Código PIX copiado!");
      setTimeout(() => setCopiedPix(false), 3000);
    } catch {
      toast.error("Erro ao copiar");
    }
  };

  const closeRenewalPayment = () => {
    setShowRenewalPayment(false);
    setPixData(null);
    setCardUrl(null);
  };

  const handleTestRenewal = async () => {
    if (!testNickInput.trim() || !subscription) return;
    setTestRenewalLoading(true);
    try {
      // Pre-fill nick on profile
      await supabase
        .from("profiles")
        .update({ nick: testNickInput.trim() })
        .eq("id", user?.id);

      const { data, error } = await supabase.functions.invoke("gm-test-renewal", {
        body: {
          playerNick: testNickInput.trim(),
          subscriptionId: subscription.id,
        }
      });

      if (error) throw error;

      if (data?.success) {
        toast.success(data.message || "Renovação de teste realizada!");
        setShowTestRenewal(false);
        setTestNickInput("");
        setRenewalPaid(true);
        // Refresh data
        fetchSubscription();
        fetchPins();
      } else {
        toast.error(data?.error || "Erro na renovação de teste");
      }
    } catch (error: any) {
      console.error("Error in test renewal:", error);
      toast.error(error.message || "Erro na renovação de teste");
    } finally {
      setTestRenewalLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-muted-foreground font-rajdhani">Carregando área VIP...</p>
        </div>
      </div>
    );
  }

  if (!subscription) {
    return (
      <div className="min-h-screen bg-background">
        {isEsports ? <EsportsNavigation /> : isCombatV2 ? <CombatV2Header /> : <Header />}
        <main className="container mx-auto px-4 pt-24 pb-20">
          <Card className="max-w-2xl mx-auto border-amber-500/30 bg-gradient-to-br from-amber-950/20 to-card">
            <CardHeader className="text-center">
              <div className="mx-auto p-4 bg-amber-500/10 rounded-full w-fit mb-4">
                <Crown className="w-12 h-12 text-amber-500" />
              </div>
              <CardTitle className="text-2xl font-orbitron text-amber-400">
                Área VIP Exclusiva
              </CardTitle>
              <CardDescription className="text-amber-200/70">
                Você ainda não é um patrocinador
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center space-y-6">
              <p className="text-muted-foreground font-rajdhani">
                Torne-se um patrocinador para ter acesso aos benefícios exclusivos, 
                PINs mensais e muito mais!
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button 
                  onClick={() => navigate("/shop")}
                  className="gap-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-orbitron"
                >
                  <Crown className="w-5 h-5" />
                  Ver Plano Patrocinador
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => navigate("/")}
                  className="gap-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Voltar
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
        {!isEsports && <Footer />}
      </div>
    );
  }

  const daysRemaining = getDaysRemaining();
  const isExpiringSoon = daysRemaining <= 7;
  const isExpiringToday = daysRemaining <= 1;

  return (
    <div className={`min-h-screen bg-background ${isCombat ? "scanlines" : ""}`}>
      {isEsports ? <EsportsNavigation /> : isCombatV2 ? <CombatV2Header /> : <Header />}
      
      <main className={`container mx-auto px-4 pt-24 pb-20 ${isEsports ? "md:pr-24" : ""}`}>
        {/* Header */}
        <div className="text-center mb-8">
          <Button 
            variant="ghost" 
            onClick={() => navigate("/")} 
            className="mb-4 gap-2 font-rajdhani"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar
          </Button>
          
          <div className="flex items-center justify-center gap-3 mb-2">
            <Crown className="w-8 h-8 text-amber-500" />
            <h1 className="text-3xl md:text-4xl font-black font-orbitron text-amber-400">
              ÁREA VIP
            </h1>
            <Crown className="w-8 h-8 text-amber-500" />
          </div>
          <p className="text-muted-foreground font-rajdhani">
            Gerencie sua assinatura de patrocinador
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {/* Subscription Status Card */}
          <Card className="lg:col-span-2 border-amber-500/30 bg-gradient-to-br from-amber-950/30 to-card overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-yellow-500 to-orange-500" />
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-amber-500/20 rounded-xl">
                    <Shield className="w-6 h-6 text-amber-400" />
                  </div>
                  <div>
                    <CardTitle className="font-orbitron text-amber-300">
                      {subscription.shop_plans?.name || "Patrocinador"}
                    </CardTitle>
                    <CardDescription className="flex items-center gap-2">
                      <Badge 
                        variant={subscription.status === "active" ? "default" : "destructive"}
                        className={subscription.status === "active" 
                          ? "bg-green-500/20 text-green-400 border-green-500/30" 
                          : ""}
                      >
                        {subscription.status === "active" ? "Ativo" : "Inativo"}
                      </Badge>
                    </CardDescription>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {isAdmin && ['weltomtavares01@gmail.com', 'paulistinhabatera1351@gmail.com'].includes(user?.email || '') && (
                    <Button
                      onClick={async () => {
                        const { data: profile } = await supabase
                          .from("profiles")
                          .select("nick")
                          .eq("id", user?.id)
                          .maybeSingle();
                        setTestNickInput(profile?.nick || "");
                        setShowTestRenewal(true);
                      }}
                      variant="outline"
                      className="gap-2 border-purple-500/30 text-purple-400 hover:bg-purple-500/10"
                      size="sm"
                    >
                      <FlaskConical className="w-4 h-4" />
                      Teste
                    </Button>
                  )}
                  <Button
                    onClick={handleRenew}
                    disabled={renewLoading}
                    className={`gap-2 ${
                      isExpiringSoon 
                        ? "bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black animate-pulse" 
                        : "bg-amber-500/20 text-amber-400 hover:bg-amber-500/30"
                    }`}
                    variant={isExpiringSoon ? "default" : "outline"}
                  >
                    {renewLoading ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <CreditCard className="w-4 h-4" />
                    )}
                    Renovar Agora
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Expiration Warning */}
              {isExpiringSoon && (
                <div className={`p-4 rounded-xl border ${
                  isExpiringToday 
                    ? "bg-red-500/10 border-red-500/30" 
                    : "bg-amber-500/10 border-amber-500/30"
                }`}>
                  <div className="flex items-center gap-3">
                    <AlertTriangle className={`w-6 h-6 ${isExpiringToday ? "text-red-400" : "text-amber-400"}`} />
                    <div>
                      <p className={`font-bold font-rajdhani ${isExpiringToday ? "text-red-400" : "text-amber-400"}`}>
                        {isExpiringToday ? "Expira hoje!" : `Expira em ${daysRemaining} dias`}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Renove agora para não perder seus benefícios
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Time Remaining */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground font-rajdhani flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    Tempo Restante
                  </span>
                  <span className="font-bold text-amber-400 font-orbitron">
                    {daysRemaining}d {getHoursRemaining()}h
                  </span>
                </div>
                <Progress 
                  value={100 - getProgressPercent()} 
                  className="h-3 bg-amber-950/50"
                />
                <div className="flex justify-between text-xs text-muted-foreground font-rajdhani">
                  <span>
                    Início: {format(new Date(subscription.started_at), "dd/MM/yyyy", { locale: ptBR })}
                  </span>
                  <span>
                    Expira: {format(new Date(subscription.expires_at), "dd/MM/yyyy", { locale: ptBR })}
                  </span>
                </div>
              </div>

              <Separator className="bg-amber-500/20" />

              {/* Activation Benefits */}
              <div>
                <p className="text-sm font-bold text-amber-400 font-rajdhani mb-3 flex items-center gap-2">
                  <Star className="w-4 h-4" /> Benefícios da Ativação
                </p>
                <div className="grid sm:grid-cols-3 gap-4">
                  {subscription.shop_plans?.cash_amount && subscription.shop_plans.cash_amount > 0 && (
                    <div className="bg-amber-500/10 rounded-xl p-4 border border-amber-500/20 text-center">
                      <Coins className="w-6 h-6 text-amber-400 mx-auto mb-2" />
                      <div className="text-2xl font-black text-amber-400 font-orbitron">
                        {subscription.shop_plans.cash_amount.toLocaleString()}
                      </div>
                      <div className="text-xs text-amber-300/70 font-rajdhani">Cash na Ativação</div>
                    </div>
                  )}
                  {subscription.shop_plans?.crown_amount && subscription.shop_plans.crown_amount > 0 && (
                    <div className="bg-purple-500/10 rounded-xl p-4 border border-purple-500/20 text-center">
                      <Crown className="w-6 h-6 text-purple-400 mx-auto mb-2" />
                      <div className="text-2xl font-black text-purple-400 font-orbitron">
                        {subscription.shop_plans.crown_amount.toLocaleString()}
                      </div>
                      <div className="text-xs text-purple-300/70 font-rajdhani">Crown na Ativação</div>
                    </div>
                  )}
                  {subscription.shop_plans?.gp_amount && subscription.shop_plans.gp_amount > 0 && (
                    <div className="bg-cyan-500/10 rounded-xl p-4 border border-cyan-500/20 text-center">
                      <Zap className="w-6 h-6 text-cyan-400 mx-auto mb-2" />
                      <div className="text-2xl font-black text-cyan-400 font-orbitron">
                        {subscription.shop_plans.gp_amount.toLocaleString()}
                      </div>
                      <div className="text-xs text-cyan-300/70 font-rajdhani">GP na Ativação</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Renewal Benefits */}
              {renewalPlanData && (
                <div>
                  <p className="text-sm font-bold text-green-400 font-rajdhani mb-3 flex items-center gap-2">
                    <RefreshCw className="w-4 h-4" /> Benefícios da Renovação
                  </p>
                  <div className="grid sm:grid-cols-3 gap-4">
                    {renewalPlanData.cash_amount > 0 && (
                      <div className="bg-green-500/10 rounded-xl p-4 border border-green-500/20 text-center">
                        <Coins className="w-6 h-6 text-green-400 mx-auto mb-2" />
                        <div className="text-2xl font-black text-green-400 font-orbitron">
                          {renewalPlanData.cash_amount.toLocaleString()}
                        </div>
                        <div className="text-xs text-green-300/70 font-rajdhani">Cash na Renovação</div>
                      </div>
                    )}
                    {renewalPlanData.crown_amount > 0 && (
                      <div className="bg-green-500/10 rounded-xl p-4 border border-green-500/20 text-center">
                        <Crown className="w-6 h-6 text-green-400 mx-auto mb-2" />
                        <div className="text-2xl font-black text-green-400 font-orbitron">
                          {renewalPlanData.crown_amount.toLocaleString()}
                        </div>
                        <div className="text-xs text-green-300/70 font-rajdhani">Crown na Renovação</div>
                      </div>
                    )}
                    {renewalPlanData.gp_amount > 0 && (
                      <div className="bg-green-500/10 rounded-xl p-4 border border-green-500/20 text-center">
                        <Zap className="w-6 h-6 text-green-400 mx-auto mb-2" />
                        <div className="text-2xl font-black text-green-400 font-orbitron">
                          {renewalPlanData.gp_amount.toLocaleString()}
                        </div>
                        <div className="text-xs text-green-300/70 font-rajdhani">GP na Renovação</div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Weapon Selection */}
              {subscription.shop_plans?.has_permanent_weapons && (
                <div className="space-y-4">
                  <Separator className="bg-amber-500/20" />
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                     <Sword className="w-5 h-5 text-orange-400" />
                      <div>
                        <p className="font-bold text-orange-400 font-rajdhani">
                          Armas ({isRenewal ? "Renovação" : "Ativação"})
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {subscription.weapons_claimed 
                            ? "Armas já selecionadas este mês" 
                            : !renewalPaid
                              ? "Realize o pagamento da renovação para liberar a seleção de armas"
                              : isRenewal 
                                ? `Selecione ${permanentWeaponCount} arma(s) permanente(s)`
                                : `Selecione ${permanentWeaponCount} permanente(s) + ${tempWeaponCount} temporária(s)`}
                        </p>
                      </div>
                    </div>
                    {canClaimWeapons() && (
                      <Button
                        onClick={() => setShowWeaponSelection(true)}
                        disabled={claimingWeapons}
                        className="gap-2 bg-orange-500/20 text-orange-400 hover:bg-orange-500/30 border border-orange-500/30"
                        variant="outline"
                      >
                        <Gift className="w-4 h-4" />
                        Selecionar Armas
                      </Button>
                    )}
                  </div>
                  
                  {subscription.weapons_claimed && subscription.weapons_selected && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {(subscription.weapons_selected as SelectedWeapon[]).map((weapon, idx) => (
                        <div 
                          key={idx}
                          className={`rounded-lg p-3 border text-center ${
                            weapon.isTemporary 
                              ? "bg-yellow-500/10 border-yellow-500/20" 
                              : "bg-orange-500/10 border-orange-500/20"
                          }`}
                        >
                          <p className={`text-sm font-bold font-rajdhani truncate ${
                            weapon.isTemporary ? "text-yellow-300" : "text-orange-300"
                          }`}>
                            {weapon.name}
                          </p>
                          <p className="text-[10px] text-muted-foreground">{weapon.category}</p>
                          <Badge 
                            variant="outline" 
                            className={`text-[9px] mt-1 ${
                              weapon.isTemporary 
                                ? "text-yellow-400 border-yellow-500/30" 
                                : "text-orange-400 border-orange-500/30"
                            }`}
                          >
                            {weapon.isTemporary ? "TEMPORÁRIA" : "PERMANENTE"}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Sponsor Benefits Description Card */}
          <Card className="border-amber-500/30 bg-gradient-to-br from-amber-950/20 to-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-orbitron text-amber-300">
                <Shield className="w-5 h-5" />
                Benefícios do Patrocinador
              </CardTitle>
              <CardDescription>
                Confira o que você recebe na ativação e nas renovações
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Activation Benefits */}
              <div>
                <p className="text-sm font-bold text-amber-400 font-rajdhani mb-3 flex items-center gap-2">
                  <Star className="w-4 h-4" /> Na Ativação (1ª compra)
                </p>
                <div className="space-y-2">
                  {subscription?.shop_plans?.cash_amount && subscription.shop_plans.cash_amount > 0 && (
                    <div className="flex items-center justify-between bg-amber-500/10 rounded-lg px-4 py-2 border border-amber-500/20">
                      <span className="text-sm text-amber-300/80 font-rajdhani flex items-center gap-2">
                        <Coins className="w-4 h-4 text-amber-400" /> Cash
                      </span>
                      <span className="font-bold text-amber-400 font-orbitron">
                        {subscription.shop_plans.cash_amount.toLocaleString()}
                      </span>
                    </div>
                  )}
                  {subscription?.shop_plans?.crown_amount && subscription.shop_plans.crown_amount > 0 && (
                    <div className="flex items-center justify-between bg-purple-500/10 rounded-lg px-4 py-2 border border-purple-500/20">
                      <span className="text-sm text-purple-300/80 font-rajdhani flex items-center gap-2">
                        <Crown className="w-4 h-4 text-purple-400" /> Crown
                      </span>
                      <span className="font-bold text-purple-400 font-orbitron">
                        {subscription.shop_plans.crown_amount.toLocaleString()}
                      </span>
                    </div>
                  )}
                  {subscription?.shop_plans?.gp_amount && subscription.shop_plans.gp_amount > 0 && (
                    <div className="flex items-center justify-between bg-cyan-500/10 rounded-lg px-4 py-2 border border-cyan-500/20">
                      <span className="text-sm text-cyan-300/80 font-rajdhani flex items-center gap-2">
                        <Zap className="w-4 h-4 text-cyan-400" /> GP
                      </span>
                      <span className="font-bold text-cyan-400 font-orbitron">
                        {subscription.shop_plans.gp_amount.toLocaleString()}
                      </span>
                    </div>
                  )}
                  {subscription?.shop_plans?.has_permanent_weapons && (
                    <div className="flex items-center justify-between bg-orange-500/10 rounded-lg px-4 py-2 border border-orange-500/20">
                      <span className="text-sm text-orange-300/80 font-rajdhani flex items-center gap-2">
                        <Sword className="w-4 h-4 text-orange-400" /> Armas Permanentes
                      </span>
                      <span className="font-bold text-orange-400 font-orbitron">
                        {subscription.shop_plans.weapon_count}
                      </span>
                    </div>
                  )}
                  {subscription?.shop_plans?.temp_weapon_count && subscription.shop_plans.temp_weapon_count > 0 && (
                    <div className="flex items-center justify-between bg-yellow-500/10 rounded-lg px-4 py-2 border border-yellow-500/20">
                      <span className="text-sm text-yellow-300/80 font-rajdhani flex items-center gap-2">
                        <Sword className="w-4 h-4 text-yellow-400" /> Armas Temporárias
                      </span>
                      <span className="font-bold text-yellow-400 font-orbitron">
                        {subscription.shop_plans.temp_weapon_count}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <Separator className="bg-amber-500/20" />

              {/* Renewal Benefits */}
              {renewalPlanData && (
                <div>
                  <p className="text-sm font-bold text-green-400 font-rajdhani mb-3 flex items-center gap-2">
                    <RefreshCw className="w-4 h-4" /> Na Renovação (mensal)
                  </p>
                  <div className="space-y-2">
                    {renewalPlanData.cash_amount > 0 && (
                      <div className="flex items-center justify-between bg-green-500/10 rounded-lg px-4 py-2 border border-green-500/20">
                        <span className="text-sm text-green-300/80 font-rajdhani flex items-center gap-2">
                          <Coins className="w-4 h-4 text-green-400" /> Cash
                        </span>
                        <span className="font-bold text-green-400 font-orbitron">
                          {renewalPlanData.cash_amount.toLocaleString()}
                        </span>
                      </div>
                    )}
                    {renewalPlanData.crown_amount > 0 && (
                      <div className="flex items-center justify-between bg-green-500/10 rounded-lg px-4 py-2 border border-green-500/20">
                        <span className="text-sm text-green-300/80 font-rajdhani flex items-center gap-2">
                          <Crown className="w-4 h-4 text-green-400" /> Crown
                        </span>
                        <span className="font-bold text-green-400 font-orbitron">
                          {renewalPlanData.crown_amount.toLocaleString()}
                        </span>
                      </div>
                    )}
                    {renewalPlanData.gp_amount > 0 && (
                      <div className="flex items-center justify-between bg-green-500/10 rounded-lg px-4 py-2 border border-green-500/20">
                        <span className="text-sm text-green-300/80 font-rajdhani flex items-center gap-2">
                          <Zap className="w-4 h-4 text-green-400" /> GP
                        </span>
                        <span className="font-bold text-green-400 font-orbitron">
                          {renewalPlanData.gp_amount.toLocaleString()}
                        </span>
                      </div>
                    )}
                    {(renewalPlanData.renewal_weapon_count > 0 || renewalPlanData.weapon_count > 0) && (
                      <div className="flex items-center justify-between bg-green-500/10 rounded-lg px-4 py-2 border border-green-500/20">
                        <span className="text-sm text-green-300/80 font-rajdhani flex items-center gap-2">
                          <Sword className="w-4 h-4 text-green-400" /> Armas Permanentes
                        </span>
                        <span className="font-bold text-green-400 font-orbitron">
                          {renewalPlanData.renewal_weapon_count || renewalPlanData.weapon_count}
                        </span>
                      </div>
                    )}
                    {renewalPlanData.temp_weapon_count > 0 && (
                      <div className="flex items-center justify-between bg-yellow-500/10 rounded-lg px-4 py-2 border border-yellow-500/20">
                        <span className="text-sm text-yellow-300/80 font-rajdhani flex items-center gap-2">
                          <Sword className="w-4 h-4 text-yellow-400" /> Armas Temporárias
                        </span>
                        <span className="font-bold text-yellow-400 font-orbitron">
                          {renewalPlanData.temp_weapon_count}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>

      {!isEsports && <Footer />}

      {/* Weapon Selection Modal */}
      <WeaponCatalogModal
        open={showWeaponSelection}
        onClose={() => setShowWeaponSelection(false)}
        onWeaponsSelected={handleWeaponsSelected}
        weaponCount={totalWeaponCount}
        playerNick={user?.email || "Patrocinador"}
        planName={subscription?.shop_plans?.name || "Patrocinador"}
        mode="selection"
      />

      {/* Renewal Payment Dialog */}
      <Dialog open={showRenewalPayment} onOpenChange={(open) => { if (!open) closeRenewalPayment(); else setShowRenewalPayment(true); }}>
        <DialogContent className={`border-amber-500/30 bg-gradient-to-br from-amber-950/30 to-card ${cardUrl ? 'sm:max-w-[95vw] h-[90vh]' : 'sm:max-w-md'}`}>
          <DialogHeader>
            <DialogTitle className="font-orbitron text-amber-400 flex items-center gap-2">
              <CreditCard className="w-5 h-5" />
              Renovar Patrocínio
            </DialogTitle>
            <DialogDescription>
              {pixData ? "Escaneie o QR Code ou copie o código PIX" : cardUrl ? "Complete o pagamento abaixo" : "Escolha a forma de pagamento para renovar sua assinatura"}
            </DialogDescription>
          </DialogHeader>

          {/* Payment Method Selection */}
          {!pixData && !cardUrl && (
            <div className="space-y-4 pt-4">
              <div className="text-center mb-4">
                <p className="text-sm text-muted-foreground font-rajdhani">Valor da renovação</p>
                <p className="text-3xl font-black text-amber-400 font-orbitron">
                  R$ {subscription?.shop_plans?.price?.toFixed(2) || "0.00"}
                </p>
              </div>
              <Button
                onClick={handlePixRenewal}
                disabled={renewLoading}
                className="w-full gap-3 h-14 bg-emerald-600 hover:bg-emerald-500 text-white font-rajdhani text-lg"
              >
                {renewLoading ? (
                  <RefreshCw className="w-5 h-5 animate-spin" />
                ) : (
                  <img src="/mercado-pago-logo.jpeg" alt="PIX" className="w-6 h-6 rounded" />
                )}
                Pagar com PIX
              </Button>
              <Button
                onClick={handleCardRenewal}
                disabled={renewLoading}
                variant="outline"
                className="w-full gap-3 h-14 border-amber-500/30 text-amber-400 hover:bg-amber-500/10 font-rajdhani text-lg"
              >
                {renewLoading ? (
                  <RefreshCw className="w-5 h-5 animate-spin" />
                ) : (
                  <CreditCard className="w-5 h-5" />
                )}
                Pagar com Cartão
              </Button>
            </div>
          )}

          {/* PIX QR Code View */}
          {pixData && (
            <div className="space-y-4 pt-4">
              <div className="text-center">
                <p className="text-sm text-muted-foreground font-rajdhani mb-2">Valor</p>
                <p className="text-2xl font-black text-amber-400 font-orbitron mb-4">
                  R$ {subscription?.shop_plans?.price?.toFixed(2) || "0.00"}
                </p>
                {pixData.qrCodeBase64 && (
                  <div className="flex justify-center mb-4">
                    <img 
                      src={`data:image/png;base64,${pixData.qrCodeBase64}`} 
                      alt="QR Code PIX" 
                      className="w-48 h-48 rounded-lg border border-amber-500/20 bg-white p-2"
                    />
                  </div>
                )}
                <div className="bg-card/50 rounded-lg p-3 border border-amber-500/10">
                  <p className="text-xs text-muted-foreground mb-2 font-rajdhani">Código PIX (Copia e Cola)</p>
                  <code className="text-xs text-amber-300 break-all block mb-3 max-h-20 overflow-y-auto">
                    {pixData.qrCode}
                  </code>
                  <Button
                    onClick={copyPixCode}
                    className="w-full gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-rajdhani"
                  >
                    {copiedPix ? (
                      <><Check className="w-4 h-4" /> Copiado!</>
                    ) : (
                      <><Copy className="w-4 h-4" /> Copiar Código PIX</>
                    )}
                  </Button>
                </div>
              </div>
              <Button
                variant="ghost"
                onClick={() => setPixData(null)}
                className="w-full gap-2 text-muted-foreground font-rajdhani"
              >
                <ArrowLeft className="w-4 h-4" />
                Voltar
              </Button>
            </div>
          )}

          {/* Card Payment iFrame */}
          {cardUrl && (
            <div className="flex-1 flex flex-col min-h-0">
              <iframe
                src={cardUrl}
                className="flex-1 w-full rounded-lg border-0 min-h-[70vh]"
                title="Pagamento com Cartão"
              />
              <Button
                variant="ghost"
                onClick={() => setCardUrl(null)}
                className="mt-2 gap-2 text-muted-foreground font-rajdhani"
              >
                <ArrowLeft className="w-4 h-4" />
                Voltar
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Nick Prompt Dialog - After Payment Approved */}
      <Dialog open={showNickPrompt} onOpenChange={setShowNickPrompt}>
        <DialogContent className="border-amber-500/30 bg-gradient-to-br from-amber-950/30 to-card sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-orbitron text-amber-400 flex items-center gap-2">
              <Sparkles className="w-5 h-5" />
              Ativar PINs de Renovação
            </DialogTitle>
            <DialogDescription>
              Pagamento aprovado! Informe o nick do jogador para ativar os PINs no servidor.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/30 text-center">
              <Check className="w-6 h-6 text-green-400 mx-auto mb-1" />
              <p className="text-green-400 font-bold font-rajdhani">Pagamento Confirmado!</p>
            </div>
            <div className="space-y-2">
              <Label className="text-amber-300 font-rajdhani">Nick do Jogador</Label>
              <Input
                value={nickInput}
                onChange={(e) => setNickInput(e.target.value)}
                placeholder="Digite o nick exato do jogo"
                className="border-amber-500/30 focus:border-amber-500"
              />
              <p className="text-xs text-muted-foreground">
                ⚠️ Certifique-se de que o nick está correto. PINs ativados com nick errado precisam de suporte.
              </p>
            </div>
            <Button
              onClick={handleActivateRenewalPins}
              disabled={activatingPins || !nickInput.trim()}
              className="w-full gap-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-rajdhani"
            >
              {activatingPins ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Zap className="w-4 h-4" />
              )}
              {activatingPins ? "Ativando..." : "Ativar PINs"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Test Renewal Dialog (Admin Only) */}
      <Dialog open={showTestRenewal} onOpenChange={setShowTestRenewal}>
        <DialogContent className="border-purple-500/30 bg-gradient-to-br from-purple-950/30 to-card sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-orbitron text-purple-400 flex items-center gap-2">
              <FlaskConical className="w-5 h-5" />
              Teste de Renovação (Admin)
            </DialogTitle>
            <DialogDescription>
              Simula uma renovação sem pagamento. PINs serão atribuídos, ativados e a notificação será enviada ao Telegram.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="p-3 rounded-lg bg-purple-500/10 border border-purple-500/30">
              <p className="text-xs text-purple-300 font-rajdhani">
                🧪 Isso irá: atribuir PINs de renovação, enviar notificação no Telegram de vendas, ativar PINs no servidor e liberar a seleção de armas.
              </p>
            </div>
            <div className="space-y-2">
              <Label className="text-purple-300 font-rajdhani">Nick do Jogador</Label>
              <Input
                value={testNickInput}
                onChange={(e) => setTestNickInput(e.target.value)}
                placeholder="Digite o nick do jogo"
                className="border-purple-500/30 focus:border-purple-500"
              />
            </div>
            <Button
              onClick={handleTestRenewal}
              disabled={testRenewalLoading || !testNickInput.trim()}
              className="w-full gap-2 bg-gradient-to-r from-purple-500 to-violet-500 hover:from-purple-400 hover:to-violet-400 text-white font-rajdhani"
            >
              {testRenewalLoading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <FlaskConical className="w-4 h-4" />
              )}
              {testRenewalLoading ? "Processando..." : "Executar Teste de Renovação"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Polling indicator */}
      {pollingPayment && (
        <div className="fixed bottom-4 right-4 bg-amber-500/20 border border-amber-500/30 rounded-lg p-3 flex items-center gap-2 z-50">
          <RefreshCw className="w-4 h-4 text-amber-400 animate-spin" />
          <span className="text-sm text-amber-300 font-rajdhani">Aguardando pagamento...</span>
        </div>
      )}
    </div>
  );
};

export default Vip;
