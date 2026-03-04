import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Sword,
  Crown,
  Sparkles,
  Star,
  QrCode,
  Copy,
  Check,
  Loader2,
  Target,
  Heart,
  Wrench,
  Crosshair,
  Swords,
  CircleDot,
  Ticket,
  Image as ImageIcon,
  Search,
  X,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";

interface WeaponPlan {
  id: string;
  name: string;
  price: number;
  description: string | null;
  weapon_count: number;
  plan_type: string;
}

interface Weapon {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  category: string;
  weapon_type: string;
  order_index: number | null;
}

interface SelectedWeapon {
  id: string;
  name: string;
  category: string;
  image_url?: string | null;
  order_index?: number | null;
}

const CATEGORY_CONFIG: Record<string, { icon: React.ComponentType<{ className?: string }>; color: string }> = {
  "Fuzileiro": { icon: Target, color: "from-red-500 to-orange-500" },
  "Médico": { icon: Heart, color: "from-green-500 to-emerald-500" },
  "Engenheiro": { icon: Wrench, color: "from-yellow-500 to-amber-500" },
  "Sniper": { icon: Crosshair, color: "from-blue-500 to-cyan-500" },
  "Faca": { icon: Swords, color: "from-purple-500 to-violet-500" },
  "Pistola": { icon: CircleDot, color: "from-pink-500 to-rose-500" },
};

interface WeaponShopSectionProps {
  userNick: string | null;
  nickConfirmed: boolean;
  onShowNickVerification: () => void;
}

const WeaponShopSection = ({ userNick, nickConfirmed, onShowNickVerification }: WeaponShopSectionProps) => {
  const [weaponPlans, setWeaponPlans] = useState<WeaponPlan[]>([]);
  const [weapons, setWeapons] = useState<Weapon[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlanType, setSelectedPlanType] = useState<string>("weapon_gold");
  const [selectedPlan, setSelectedPlan] = useState<WeaponPlan | null>(null);
  const [cart, setCart] = useState<SelectedWeapon[]>([]);
  const [purchasing, setPurchasing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  
  // PIX dialog states
  const [pixDialog, setPixDialog] = useState(false);
  const [currentPurchase, setCurrentPurchase] = useState<{
    qrCode: string;
    qrCodeBase64: string;
    purchaseId: string;
    planName: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  
  // Coupon states
  const [couponCode, setCouponCode] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount_percent: number;
  } | null>(null);
  
  // Checkout dialog
  const [checkoutDialog, setCheckoutDialog] = useState(false);
  const [testPurchasing, setTestPurchasing] = useState(false);

  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  
  const TEST_PURCHASE_EMAILS = ["weltomtavares01@gmail.com", "patricke985@gmail.com", "denisgabrielreis@gmail.com", "paulistinhabatera1351@gmail.com"];
  const canTestPurchase = isAdmin && !!user?.email && TEST_PURCHASE_EMAILS.includes(user.email);

  useEffect(() => {
    fetchWeaponPlans();
    fetchWeapons();
  }, []);

  useEffect(() => {
    if (!currentPurchase) return;
    const interval = setInterval(async () => {
      const { data: purchase } = await supabase
        .from("purchases")
        .select("payment_status")
        .eq("id", currentPurchase.purchaseId)
        .single();
        
      if (purchase?.payment_status === "approved") {
        setPixDialog(false);
        setCurrentPurchase(null);
        setCart([]);
        setSelectedPlan(null);
        toast.success("Pagamento confirmado! As armas serão creditadas na sua conta.");
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [currentPurchase]);

  const fetchWeaponPlans = async () => {
    try {
      const { data, error } = await supabase
        .from("shop_plans")
        .select("id, name, price, description, weapon_count, plan_type")
        .in("plan_type", ["weapon_gold", "weapon_custom", "weapon_variadas"])
        .eq("is_active", true)
        .order("order_index", { ascending: true });

      if (error) throw error;
      setWeaponPlans(data || []);
    } catch (error) {
      console.error("Error fetching weapon plans:", error);
    }
  };

  const fetchWeapons = async () => {
    try {
      const { data, error } = await supabase
        .from("weapons")
        .select("id, name, description, image_url, category, weapon_type, order_index")
        .eq("is_active", true)
        .order("category", { ascending: true })
        .order("order_index", { ascending: true });

      if (error) throw error;
      setWeapons(data || []);
    } catch (error) {
      console.error("Error fetching weapons:", error);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredWeapons = () => {
    let filtered = weapons;
    
    // Filter by weapon type based on selected plan
    if (selectedPlanType === "weapon_gold") {
      filtered = filtered.filter(w => w.weapon_type === "gold");
    } else if (selectedPlanType === "weapon_custom") {
      filtered = filtered.filter(w => w.weapon_type === "custom");
    } else {
      // variadas - show all weapons that are not gold or custom, grouped by class
      filtered = filtered.filter(w => w.weapon_type === "variadas" || (!["gold", "custom"].includes(w.weapon_type)));
    }
    
    // Filter by category if selected
    if (selectedCategory) {
      filtered = filtered.filter(w => w.category === selectedCategory);
    }
    
    // Filter by search
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(w => 
        w.name.toLowerCase().includes(query) ||
        (w.description && w.description.toLowerCase().includes(query))
      );
    }
    
    return filtered;
  };

  const getAvailableCategories = () => {
    let filtered = weapons;
    if (selectedPlanType === "weapon_gold") {
      filtered = filtered.filter(w => w.weapon_type === "gold");
    } else if (selectedPlanType === "weapon_custom") {
      filtered = filtered.filter(w => w.weapon_type === "custom");
    } else {
      filtered = filtered.filter(w => w.weapon_type === "variadas" || (!["gold", "custom"].includes(w.weapon_type)));
    }
    return [...new Set(filtered.map(w => w.category))];
  };

  const getCurrentPlan = () => {
    return weaponPlans.find(p => p.plan_type === selectedPlanType);
  };

  const handleToggleWeapon = (weapon: Weapon) => {
    setCart(prev => {
      const isInCart = prev.some(w => w.id === weapon.id);
      if (isInCart) {
        return prev.filter(w => w.id !== weapon.id);
      } else {
        return [...prev, {
          id: weapon.id,
          name: weapon.name,
          category: weapon.category,
          image_url: weapon.image_url
        }];
      }
    });
  };

  const removeFromCart = (weaponId: string) => {
    setCart(prev => prev.filter(w => w.id !== weaponId));
  };

  const clearCart = () => {
    setCart([]);
  };

  const handlePurchase = () => {
    if (!user) {
      toast.error("Faça login para comprar");
      navigate("/auth");
      return;
    }
    
    if (!nickConfirmed) {
      onShowNickVerification();
      return;
    }
    
    if (cart.length === 0) {
      toast.error("Adicione armas ao carrinho primeiro");
      return;
    }
    
    const plan = getCurrentPlan();
    if (!plan) {
      toast.error("Plano não encontrado");
      return;
    }
    
    setSelectedPlan(plan);
    setCheckoutDialog(true);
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

  const getDiscountedPrice = (price: number) => {
    if (!appliedCoupon) return price;
    return price - (price * appliedCoupon.discount_percent / 100);
  };

  const handlePixPayment = async () => {
    if (!selectedPlan || cart.length === 0) return;
    
    setCheckoutDialog(false);
    setPurchasing(true);
    
    try {
      const weaponsToSend: SelectedWeapon[] = cart.map(w => ({
        id: w.id,
        name: w.name,
        category: w.category
      }));
      
      const { data, error } = await supabase.functions.invoke("create-pix-payment", {
        body: {
          shopPlanId: selectedPlan.id,
          couponCode: appliedCoupon?.code || null,
          selectedWeapons: weaponsToSend,
          weaponCount: cart.length
        }
      });
      
      if (error) throw error;
      
      if (data.qrCode && data.qrCodeBase64) {
        setCurrentPurchase({
          qrCode: data.qrCode,
          qrCodeBase64: data.qrCodeBase64,
          purchaseId: data.purchaseId,
          planName: selectedPlan.name
        });
        setPixDialog(true);
      } else {
        toast.error("Erro ao gerar QR code");
      }
    } catch (error: any) {
      console.error("Error creating payment:", error);
      toast.error(error.message || "Erro ao criar pagamento");
    } finally {
      setPurchasing(false);
    }
  };

  // Admin test purchase - simulates purchase and sends Telegram notification
  const handleTestPurchase = async () => {
    if (!user || !canTestPurchase) return;
    
    if (cart.length === 0) {
      toast.error("Adicione armas ao carrinho primeiro");
      return;
    }
    
    const plan = getCurrentPlan();
    if (!plan) {
      toast.error("Plano não encontrado");
      return;
    }
    
    setTestPurchasing(true);
    
    try {
      const weaponsToSend: SelectedWeapon[] = cart.map(w => ({
        id: w.id,
        name: w.name,
        category: w.category,
        order_index: w.order_index
      }));
      
      // Create test purchase in database
      const { data: purchase, error: purchaseError } = await supabase
        .from("purchases")
        .insert({
          user_id: user.id,
          shop_plan_id: plan.id,
          payment_status: "approved",
          is_test: true,
          payment_id: `TEST_WEAPON_${Date.now()}`
        })
        .select()
        .single();

      if (purchaseError) throw purchaseError;

      // Save weapon request
      await supabase
        .from("weapon_requests")
        .insert([{
          user_id: user.id,
          purchase_id: purchase.id,
          shop_plan_id: plan.id,
          weapon_count: cart.length,
          weapons_selected: weaponsToSend as any,
          status: 'pending'
        }]);

      // Send Telegram notification for test
      await supabase.functions.invoke("telegram-weapon-request", {
        body: {
          userNick: userNick || user.email,
          userEmail: user.email,
          planName: plan.name,
          weapons: weaponsToSend,
          isTest: true
        }
      });

      toast.success("Compra de teste criada e mensagem enviada ao Telegram!");
      setCart([]);
    } catch (error: any) {
      console.error("Error creating test purchase:", error);
      toast.error(error.message || "Erro ao criar compra de teste");
    } finally {
      setTestPurchasing(false);
    }
  };

  const getTotalPrice = () => {
    if (!plan) return 0;
    return cart.length * Number(plan.price);
  };

  const getDiscountedTotal = () => {
    const total = getTotalPrice();
    if (!appliedCoupon) return total;
    return total - (total * appliedCoupon.discount_percent / 100);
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

  const plan = getCurrentPlan();
  const filteredWeapons = getFilteredWeapons();
  const categories = getAvailableCategories();

  const getPlanIcon = (planType: string) => {
    switch (planType) {
      case "weapon_gold": return Crown;
      case "weapon_custom": return Sparkles;
      default: return Sword;
    }
  };

  const getPlanBgClass = (planType: string) => {
    switch (planType) {
      case "weapon_gold": return "bg-yellow-500/10 border-yellow-500/30";
      case "weapon_custom": return "bg-purple-500/10 border-purple-500/30";
      default: return "bg-primary/10 border-primary/30";
    }
  };

  const getPlanLabel = (planType: string) => {
    switch (planType) {
      case "weapon_gold": return "Armas Gold";
      case "weapon_custom": return "Armas Custom";
      default: return "Armas Variadas";
    }
  };

  return (
    <div className="mt-16">
      {/* Section Header */}
      <div className="text-center mb-8">
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="p-3 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl">
            <Sword className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-3xl font-black">
            <span className="text-foreground">COMPRAR</span>{" "}
            <span className="text-orange-500">ARMAS</span>
          </h2>
        </div>
        <p className="text-muted-foreground">
          Escolha sua arma permanente e domine o campo de batalha
        </p>
      </div>

      {/* Weapon Type Tabs */}
      <Tabs value={selectedPlanType} onValueChange={(v) => {
        setSelectedPlanType(v);
        setCart([]);
        setSelectedCategory(null);
        setSearchQuery("");
      }} className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-6">
          {["weapon_gold", "weapon_custom", "weapon_variadas"].map((type) => {
            const Icon = getPlanIcon(type);
            const p = weaponPlans.find(wp => wp.plan_type === type);
            return (
              <TabsTrigger key={type} value={type} className="gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{getPlanLabel(type)}</span>
                {p && <Badge variant="secondary" className="ml-1">R${Number(p.price).toFixed(0)}</Badge>}
              </TabsTrigger>
            );
          })}
        </TabsList>

        <TabsContent value={selectedPlanType}>
          {/* Plan Info */}
          {plan && (
            <div className={`p-4 rounded-xl ${getPlanBgClass(selectedPlanType)} border mb-6`}>
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-3">
                  {(() => {
                    const Icon = getPlanIcon(selectedPlanType);
                    return <Icon className="w-6 h-6 text-foreground" />;
                  })()}
                  <div>
                    <h3 className="font-bold text-foreground">{plan.name}</h3>
                    <p className="text-sm text-muted-foreground">{plan.description}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-black text-foreground">R$ {Number(plan.price).toFixed(2)}</div>
                  <div className="text-sm text-muted-foreground">por arma</div>
                </div>
              </div>
            </div>
          )}

          {/* Category Filter - Available for all weapon types */}
          {categories.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              <Button
                variant={selectedCategory === null ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(null)}
              >
                Todas
              </Button>
              {categories.map((cat) => {
                const config = CATEGORY_CONFIG[cat];
                const Icon = config?.icon || Sword;
                return (
                  <Button
                    key={cat}
                    variant={selectedCategory === cat ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedCategory(cat)}
                    className="gap-1"
                  >
                    <Icon className="w-3 h-3" />
                    {cat}
                  </Button>
                );
              })}
            </div>
          )}

          {/* Search */}
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              placeholder="Buscar arma..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-10"
            />
            {searchQuery && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 p-0"
              >
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>

          {/* Weapons Grid */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : filteredWeapons.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Sword className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Nenhuma arma encontrada nesta categoria</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {filteredWeapons.map((weapon) => {
                const isInCart = cart.some(w => w.id === weapon.id);
                return (
                  <div
                    key={weapon.id}
                    onClick={() => handleToggleWeapon(weapon)}
                    className={`relative cursor-pointer rounded-xl border-2 p-3 transition-all hover:shadow-xl hover:scale-[1.02] ${
                      isInCart
                        ? "border-primary bg-primary/10 ring-2 ring-primary/30 shadow-lg"
                        : "border-border hover:border-primary/50 bg-card"
                    }`}
                  >
                    {isInCart && (
                      <div className="absolute top-2 right-2 w-6 h-6 bg-primary rounded-full flex items-center justify-center z-10">
                        <Check className="w-4 h-4 text-primary-foreground" />
                      </div>
                    )}

                    <div className="aspect-[16/10] mb-2 rounded-lg overflow-hidden bg-gradient-to-br from-muted to-muted/50 border">
                      {weapon.image_url ? (
                        <img
                          src={weapon.image_url}
                          alt={weapon.name}
                          loading="lazy"
                          className="w-full h-full object-contain p-2"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <ImageIcon className="w-8 h-8 text-muted-foreground" />
                        </div>
                      )}
                    </div>

                    <h4 className="font-bold text-xs leading-tight line-clamp-2">{weapon.name}</h4>
                    <Badge variant="secondary" className="mt-1 text-xs">
                      {weapon.category}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}

          {/* Cart Summary */}
          {cart.length > 0 && plan && (
            <div className="fixed bottom-0 left-0 right-0 p-4 bg-background/95 backdrop-blur border-t z-50">
              <div className="container mx-auto">
                {/* Cart Items Preview */}
                <div className="flex items-center gap-2 mb-3 overflow-x-auto pb-2">
                  <span className="text-sm font-medium text-muted-foreground whitespace-nowrap">
                    Carrinho ({cart.length}):
                  </span>
                  <div className="flex gap-2">
                    {cart.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-1 bg-muted rounded-lg px-2 py-1 group"
                      >
                        <div className="w-8 h-6 rounded overflow-hidden bg-background border flex-shrink-0">
                          {item.image_url ? (
                            <img src={item.image_url} alt={item.name} className="w-full h-full object-contain" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Sword className="w-3 h-3 text-muted-foreground" />
                            </div>
                          )}
                        </div>
                        <span className="text-xs font-medium truncate max-w-[80px]">{item.name}</span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            removeFromCart(item.id);
                          }}
                          className="w-4 h-4 rounded-full bg-destructive/80 hover:bg-destructive flex items-center justify-center ml-1"
                        >
                          <X className="w-3 h-3 text-destructive-foreground" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearCart}
                    className="text-destructive hover:text-destructive whitespace-nowrap"
                  >
                    Limpar
                  </Button>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-bold text-lg">
                      Total: R$ {getTotalPrice().toFixed(2)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {cart.length} arma{cart.length > 1 ? 's' : ''} × R$ {Number(plan.price).toFixed(2)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={handlePurchase} disabled={purchasing} className="gap-2">
                      {purchasing ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Processando...
                        </>
                      ) : (
                        <>
                          <QrCode className="w-4 h-4" />
                          Comprar com PIX
                        </>
                      )}
                    </Button>
                    
                    {/* Admin Test Button */}
                    {canTestPurchase && (
                      <Button 
                        onClick={handleTestPurchase} 
                        disabled={testPurchasing}
                        variant="outline"
                        className="gap-2 border-orange-500 text-orange-500 hover:bg-orange-500 hover:text-white"
                      >
                        {testPurchasing ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Testando...
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="w-4 h-4" />
                            Teste Admin
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Checkout Dialog */}
      <Dialog open={checkoutDialog} onOpenChange={(open) => {
        setCheckoutDialog(open);
        if (!open) {
          setCouponCode("");
          setAppliedCoupon(null);
        }
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sword className="w-5 h-5 text-primary" />
              Finalizar Compra
            </DialogTitle>
            <DialogDescription>
              {cart.length} arma{cart.length > 1 ? 's' : ''} selecionada{cart.length > 1 ? 's' : ''}
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex flex-col gap-4 py-4">
            {/* Cart Items Preview */}
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {cart.map((item) => (
                <div key={item.id} className="flex items-center gap-3 p-2 rounded-lg bg-muted/50 border">
                  <div className="w-12 h-8 rounded overflow-hidden bg-background border flex-shrink-0">
                    {item.image_url ? (
                      <img src={item.image_url} alt={item.name} className="w-full h-full object-contain p-1" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Sword className="w-4 h-4 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{item.name}</p>
                    <Badge variant="secondary" className="text-xs">{item.category}</Badge>
                  </div>
                  <button
                    onClick={() => removeFromCart(item.id)}
                    className="w-6 h-6 rounded-full bg-destructive/80 hover:bg-destructive flex items-center justify-center flex-shrink-0"
                  >
                    <X className="w-4 h-4 text-destructive-foreground" />
                  </button>
                </div>
              ))}
            </div>

            {/* Price Display */}
            {selectedPlan && (
              <div className="p-4 rounded-xl bg-muted/50 border">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-muted-foreground">
                    {cart.length} arma{cart.length > 1 ? 's' : ''} × R$ {Number(selectedPlan.price).toFixed(2)}
                  </span>
                  <span className={appliedCoupon ? "line-through text-muted-foreground" : "font-bold"}>
                    R$ {getTotalPrice().toFixed(2)}
                  </span>
                </div>
                {appliedCoupon && (
                  <>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-green-500">Desconto ({appliedCoupon.discount_percent}%):</span>
                      <span className="text-green-500">
                        - R$ {(getTotalPrice() * appliedCoupon.discount_percent / 100).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-t pt-2">
                      <span className="font-bold">Total:</span>
                      <span className="font-bold text-lg text-primary">
                        R$ {getDiscountedTotal().toFixed(2)}
                      </span>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Coupon Section */}
            <div className="space-y-2">
              <Label>Cupom de Desconto</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Digite o código"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  disabled={!!appliedCoupon}
                />
                {appliedCoupon ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setCouponCode("");
                    }}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    onClick={validateCoupon}
                    disabled={couponLoading || !couponCode.trim()}
                  >
                    {couponLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Ticket className="w-4 h-4" />}
                  </Button>
                )}
              </div>
              {appliedCoupon && (
                <Badge variant="secondary" className="gap-1">
                  <Check className="w-3 h-3" />
                  {appliedCoupon.code} - {appliedCoupon.discount_percent}% OFF
                </Badge>
              )}
            </div>

            <Button onClick={handlePixPayment} disabled={cart.length === 0} className="w-full gap-2 h-12">
              <QrCode className="w-5 h-5" />
              Pagar com PIX
            </Button>

            <p className="text-xs text-muted-foreground text-center">
              As armas serão creditadas após confirmação do pagamento
            </p>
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
            {currentPurchase?.qrCodeBase64 && (
              <div className="relative p-2 bg-white rounded-2xl shadow-lg">
                <img
                  src={`data:image/png;base64,${currentPurchase.qrCodeBase64}`}
                  alt="QR Code PIX"
                  className="w-56 h-56 rounded-lg"
                />
              </div>
            )}

            <div className="w-full space-y-3">
              <p className="text-sm text-muted-foreground text-center">
                Ou copie o código PIX:
              </p>
              <div className="flex gap-2">
                <code className="flex-1 p-3 text-xs bg-muted rounded-lg overflow-hidden text-ellipsis border">
                  {currentPurchase?.qrCode?.substring(0, 50)}...
                </code>
                <Button size="icon" variant="outline" onClick={copyToClipboard}>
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

      {/* Bottom padding when cart has items */}
      {cart.length > 0 && <div className="h-32" />}
    </div>
  );
};

export default WeaponShopSection;
