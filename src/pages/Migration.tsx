import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/contexts/ThemeContext";
import Header from "@/components/Header";
import EsportsNavigation from "@/components/layouts/EsportsNavigation";
import CombatV2Header from "@/components/layouts/CombatV2Header";
import WarfaceHeader from "@/components/layouts/WarfaceHeader";
import WarfaceEvolutionHeader from "@/components/layouts/WarfaceEvolutionHeader";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ArrowLeft, Sword, Award, AlertTriangle, Info, Copy, Check, Loader2, CreditCard, QrCode, MessageCircle, Package, ShoppingCart, Crosshair, PocketKnife } from "lucide-react";
import { toast } from "sonner";

interface DiscountTier {
  min_weapons: number;
  max_weapons: number | null;
  price_per_weapon: number;
}

const Migration = () => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const isFuturista = theme === "futurista";
  const isEsports = theme === "esports";
  const isCombatV2 = theme === "combat-v2";
  const isWarface = theme === "warface";
  const isWarfaceEvo = theme === "warface-evolution";

  const [selectedPlan, setSelectedPlan] = useState<"simple" | "general" | null>(null);
  const [nick, setNick] = useState("");
  const [weaponCount, setWeaponCount] = useState(0);
  const [pistolCount, setPistolCount] = useState(0);
  const [knifeCount, setKnifeCount] = useState(0);
  const [ribbonCount, setRibbonCount] = useState(0);

  // Settings
  const [settings, setSettings] = useState<any>(null);
  const [discountTiers, setDiscountTiers] = useState<DiscountTier[]>([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [creditCardEnabled, setCreditCardEnabled] = useState(false);

  // PIX dialog
  const [pixDialog, setPixDialog] = useState(false);
  const [currentOrder, setCurrentOrder] = useState<{ qrCode: string; qrCodeBase64: string; orderId: string } | null>(null);
  const [copied, setCopied] = useState(false);

  // Card checkout
  const [cardCheckoutUrl, setCardCheckoutUrl] = useState<string | null>(null);
  const [cardCheckoutDialog, setCardCheckoutDialog] = useState(false);

  useEffect(() => {
    fetchSettings();
    fetchCreditCardSetting();
    fetchDiscountTiers();
  }, []);

  useEffect(() => {
    if (!currentOrder) return;
    const interval = setInterval(async () => {
      const { data } = await supabase.from("migration_orders").select("payment_status").eq("id", currentOrder.orderId).single();
      if (data?.payment_status === "approved") {
        setPixDialog(false);
        setCurrentOrder(null);
        toast.success("Pagamento aprovado! Entraremos em contato para iniciar a migração.");
        navigate("/");
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [currentOrder]);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase.from("migration_settings").select("*").limit(1).single();
      if (error) throw error;
      setSettings(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchDiscountTiers = async () => {
    try {
      const { data } = await supabase.from("migration_discount_tiers").select("*").order("min_weapons", { ascending: true });
      setDiscountTiers(data || []);
    } catch {}
  };

  const fetchCreditCardSetting = async () => {
    try {
      const { data } = await supabase.from("site_settings").select("value").eq("key", "credit_card_enabled").single();
      if (data) setCreditCardEnabled(data.value === "true");
    } catch {}
  };

  // Calculate general plan price with tiered discounts (for weapons only)
  const getWeaponPricePerUnit = (count: number): number => {
    if (discountTiers.length === 0) return Number(settings?.weapon_price || 0);
    const tier = discountTiers.find(t => count >= t.min_weapons && (t.max_weapons === null || count <= t.max_weapons));
    return tier ? Number(tier.price_per_weapon) : Number(settings?.weapon_price || 0);
  };

  const weaponUnitPrice = getWeaponPricePerUnit(weaponCount);
  const pistolUnitPrice = Number(settings?.pistol_price || 0);
  const knifeUnitPrice = Number(settings?.knife_price || 0);
  const ribbonUnitPrice = Number(settings?.ribbon_price || 0);
  const generalPrice = weaponCount * weaponUnitPrice + pistolCount * pistolUnitPrice + knifeCount * knifeUnitPrice + ribbonCount * ribbonUnitPrice;
  const simplePrice = Number(settings?.simple_plan_price || 0);
  const totalPrice = selectedPlan === "simple" ? simplePrice : generalPrice;

  const handlePayment = async (method: "pix" | "card") => {
    if (!user) { toast.error("Faça login para continuar"); navigate("/auth"); return; }
    if (!nick.trim()) { toast.error("Digite seu nick"); return; }
    if (totalPrice <= 0) { toast.error("Valor inválido"); return; }

    setPurchasing(true);
    try {
      const body = {
        migrationOrder: true,
        nick: nick.trim(),
        weaponCount: selectedPlan === "simple" ? (settings?.simple_weapon_count || 0) : weaponCount,
        ribbonCount: selectedPlan === "simple" ? (settings?.simple_ribbon_count || 0) : ribbonCount,
        pistolCount: selectedPlan === "simple" ? (settings?.simple_pistol_count || 0) : pistolCount,
        knifeCount: selectedPlan === "simple" ? (settings?.simple_knife_count || 0) : knifeCount,
        totalPrice,
        planType: selectedPlan,
      };

      const fnName = method === "pix" ? "create-pix-payment" : "create-card-payment";
      const { data, error } = await supabase.functions.invoke(fnName, { body });
      if (error) throw error;

      if (method === "pix" && data?.qr_code) {
        setCurrentOrder({ qrCode: data.qr_code, qrCodeBase64: data.qr_code_base64, orderId: data.order_id });
        setPixDialog(true);
      } else if (method === "card" && data?.init_point) {
        setCardCheckoutUrl(data.init_point);
        setCardCheckoutDialog(true);
      }
    } catch (err: any) {
      toast.error(err.message || "Erro ao gerar pagamento");
    } finally {
      setPurchasing(false);
    }
  };

  const handleCopyPix = () => {
    if (currentOrder?.qrCode) {
      navigator.clipboard.writeText(currentOrder.qrCode);
      setCopied(true);
      toast.success("Código PIX copiado!");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-background"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  if (!settings?.is_enabled) {
    return (
      <div className="min-h-screen bg-background">
        {isEsports ? <EsportsNavigation /> : isWarfaceEvo ? <WarfaceEvolutionHeader /> : isWarface ? <WarfaceHeader /> : isCombatV2 ? <CombatV2Header /> : <Header />}
        <div className="container mx-auto px-4 py-24 text-center">
          <AlertTriangle className="w-16 h-16 mx-auto text-yellow-500 mb-4" />
          <h1 className="text-2xl font-bold mb-2">Migração Indisponível</h1>
          <p className="text-muted-foreground">Este serviço está temporariamente desativado.</p>
          <Button onClick={() => navigate("/")} className="mt-6">Voltar ao Início</Button>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-background ${isEsports ? "pb-20" : ""}`}>
      {isEsports ? <EsportsNavigation /> : isWarfaceEvo ? <WarfaceEvolutionHeader /> : isWarface ? <WarfaceHeader /> : isCombatV2 ? <CombatV2Header /> : <Header />}
      <div className="container mx-auto px-4 pt-24 pb-12">
        <Button variant="ghost" onClick={() => { if (selectedPlan) setSelectedPlan(null); else navigate("/"); }} className="mb-6 gap-2">
          <ArrowLeft className="w-4 h-4" />
          {selectedPlan ? "Voltar aos Planos" : "Voltar"}
        </Button>

        <div className="max-w-3xl mx-auto space-y-6">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold font-orbitron text-foreground mb-2">Migração de Conta</h1>
            <p className="text-muted-foreground">Transfira suas armas e fitas para o servidor Oberon</p>
          </div>

          {/* Discord & deadline notices */}
          {settings.discord_notice && (
            <Alert className="border-amber-500/50 bg-amber-500/10">
              <Info className="w-4 h-4 text-amber-500" />
              <AlertDescription className="text-amber-200">{settings.discord_notice}</AlertDescription>
            </Alert>
          )}
          <Alert className="border-blue-500/50 bg-blue-500/10">
            <Info className="w-4 h-4 text-blue-500" />
            <AlertDescription className="text-blue-200">
              Prazo para migração: <strong>{settings.migration_days} dias</strong> após pagamento aprovado.
            </AlertDescription>
          </Alert>

          {/* PLAN SELECTION */}
          {!selectedPlan && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Simple Plan */}
              {settings.simple_plan_enabled && (
                <Card
                  className={`cursor-pointer transition-all duration-300 hover:scale-[1.02] border-2 ${
                    isFuturista ? "hover:border-primary/60 hover:shadow-[0_0_20px_hsl(var(--primary)/0.3)]" : "hover:border-amber-500/60 hover:shadow-[0_0_20px_rgba(245,158,11,0.3)]"
                  }`}
                  onClick={() => setSelectedPlan("simple")}
                >
                  <CardHeader className="text-center">
                    <div className={`mx-auto p-4 rounded-full mb-3 ${isFuturista ? "bg-primary/20" : "bg-amber-500/20"}`}>
                      <Package className={`w-10 h-10 ${isFuturista ? "text-primary" : "text-amber-400"}`} />
                    </div>
                    <CardTitle className="text-xl">{settings.simple_plan_name}</CardTitle>
                    <CardDescription>Pacote com itens pré-definidos</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="flex items-center gap-2"><Sword className="w-4 h-4 text-primary" />{settings.simple_weapon_count} Armas</div>
                      <div className="flex items-center gap-2"><Crosshair className="w-4 h-4 text-primary" />{settings.simple_pistol_count} Pistolas</div>
                      <div className="flex items-center gap-2"><PocketKnife className="w-4 h-4 text-primary" />{settings.simple_knife_count} Facas</div>
                      <div className="flex items-center gap-2"><Award className="w-4 h-4 text-amber-500" />{settings.simple_ribbon_count} Fitas</div>
                    </div>
                    <div className="border-t border-border/50 pt-3 text-center">
                      <Badge variant="secondary" className="text-lg px-4 py-2">R$ {simplePrice.toFixed(2)}</Badge>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* General Plan */}
              {settings.general_plan_enabled && (
                <Card
                  className={`cursor-pointer transition-all duration-300 hover:scale-[1.02] border-2 ${
                    isFuturista ? "hover:border-primary/60 hover:shadow-[0_0_20px_hsl(var(--primary)/0.3)]" : "hover:border-amber-500/60 hover:shadow-[0_0_20px_rgba(245,158,11,0.3)]"
                  }`}
                  onClick={() => setSelectedPlan("general")}
                >
                  <CardHeader className="text-center">
                    <div className={`mx-auto p-4 rounded-full mb-3 ${isFuturista ? "bg-blue-500/20" : "bg-blue-500/20"}`}>
                      <ShoppingCart className="w-10 h-10 text-blue-400" />
                    </div>
                    <CardTitle className="text-xl">{settings.general_plan_name}</CardTitle>
                    <CardDescription>Escolha a quantidade de cada item</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm text-muted-foreground text-center">
                      Preço por arma a partir de <strong>R$ {Number(settings.weapon_price).toFixed(2)}</strong>
                    </p>
                    {discountTiers.length > 0 && (
                      <div className="text-xs text-muted-foreground space-y-1">
                        <p className="font-semibold text-foreground">Descontos por volume:</p>
                        {discountTiers.map((tier, i) => (
                          <p key={i}>
                            {tier.min_weapons}{tier.max_weapons ? `-${tier.max_weapons}` : "+"} armas → R$ {Number(tier.price_per_weapon).toFixed(2)}/arma
                          </p>
                        ))}
                      </div>
                    )}
                    <div className="border-t border-border/50 pt-3 text-center">
                      <p className="text-sm text-muted-foreground">Preço calculado sob demanda</p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* SIMPLE PLAN FORM */}
          {selectedPlan === "simple" && (
            <Card className="border-border/50">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Package className="w-5 h-5 text-primary" />
                  {settings.simple_plan_name}
                </CardTitle>
                <CardDescription>
                  {settings.simple_weapon_count} armas, {settings.simple_pistol_count} pistolas, {settings.simple_knife_count} facas, {settings.simple_ribbon_count} fitas
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="nick">Nick da Conta</Label>
                  <Input id="nick" placeholder="Digite o nick" value={nick} onChange={(e) => setNick(e.target.value)} maxLength={50} />
                </div>

                <div className="border-t border-border/50 pt-4">
                  <div className="flex justify-between items-center text-lg font-bold">
                    <span>Total:</span>
                    <Badge variant="secondary" className="text-lg px-4 py-2">R$ {simplePrice.toFixed(2)}</Badge>
                  </div>
                </div>

                <PaymentButtons purchasing={purchasing} disabled={!nick.trim() || simplePrice <= 0} onPix={() => handlePayment("pix")} onCard={creditCardEnabled ? () => handlePayment("card") : undefined} />

                <Alert className="border-primary/30 bg-primary/5">
                  <MessageCircle className="w-4 h-4 text-primary" />
                  <AlertDescription className="text-sm">
                    Após o pagamento, você será direcionado ao atendimento via Discord para selecionar seus itens.
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          )}

          {/* GENERAL PLAN FORM */}
          {selectedPlan === "general" && (
            <Card className="border-border/50">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <ShoppingCart className="w-5 h-5 text-blue-400" />
                  {settings.general_plan_name}
                </CardTitle>
                <CardDescription>Selecione a quantidade de cada item</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="nick2">Nick da Conta</Label>
                  <Input id="nick2" placeholder="Digite o nick" value={nick} onChange={(e) => setNick(e.target.value)} maxLength={50} />
                </div>

                <ItemCounter icon={<Sword className="w-4 h-4 text-primary" />} label="Armas" value={weaponCount} onChange={setWeaponCount} priceInfo={`× R$ ${weaponUnitPrice.toFixed(2)}`} unitPrice={weaponUnitPrice} />
                <ItemCounter icon={<Crosshair className="w-4 h-4 text-primary" />} label="Pistolas" value={pistolCount} onChange={setPistolCount} priceInfo={`× R$ ${pistolUnitPrice.toFixed(2)}`} unitPrice={pistolUnitPrice} />
                <ItemCounter icon={<PocketKnife className="w-4 h-4 text-primary" />} label="Facas" value={knifeCount} onChange={setKnifeCount} priceInfo={`× R$ ${knifeUnitPrice.toFixed(2)}`} unitPrice={knifeUnitPrice} />
                <ItemCounter icon={<Award className="w-4 h-4 text-amber-500" />} label="Fitas" value={ribbonCount} onChange={setRibbonCount} priceInfo={`× R$ ${ribbonUnitPrice.toFixed(2)}`} unitPrice={ribbonUnitPrice} />

                {discountTiers.length > 0 && weaponCount > 0 && (
                  <Alert className="border-green-500/30 bg-green-500/5">
                    <Info className="w-4 h-4 text-green-500" />
                    <AlertDescription className="text-sm text-green-300">
                      {weaponCount} armas → Preço unitário: <strong>R$ {weaponUnitPrice.toFixed(2)}</strong>
                    </AlertDescription>
                  </Alert>
                )}

                <div className="border-t border-border/50 pt-4">
                  <div className="flex justify-between items-center text-lg font-bold">
                    <span>Total:</span>
                    <Badge variant="secondary" className="text-lg px-4 py-2">R$ {generalPrice.toFixed(2)}</Badge>
                  </div>
                </div>

                <PaymentButtons purchasing={purchasing} disabled={!nick.trim() || generalPrice <= 0} onPix={() => handlePayment("pix")} onCard={creditCardEnabled ? () => handlePayment("card") : undefined} />

                <Alert className="border-primary/30 bg-primary/5">
                  <MessageCircle className="w-4 h-4 text-primary" />
                  <AlertDescription className="text-sm">Após o pagamento, entre em contato via Discord para dar início à migração.</AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* PIX Dialog */}
      <Dialog open={pixDialog} onOpenChange={setPixDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><QrCode className="w-5 h-5 text-primary" />Pagamento PIX</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {currentOrder?.qrCodeBase64 && (
              <div className="flex justify-center">
                <img src={`data:image/png;base64,${currentOrder.qrCodeBase64}`} alt="QR Code PIX" className="w-48 h-48" />
              </div>
            )}
            <div className="space-y-2">
              <Label>Código PIX (Copia e Cola)</Label>
              <div className="flex gap-2">
                <Input value={currentOrder?.qrCode || ""} readOnly className="text-xs" />
                <Button size="icon" variant="outline" onClick={handleCopyPix}>
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
            </div>
            <p className="text-xs text-muted-foreground text-center">Aguardando confirmação do pagamento...</p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Card Checkout Dialog */}
      <Dialog open={cardCheckoutDialog} onOpenChange={setCardCheckoutDialog}>
        <DialogContent className="max-w-[95vw] max-h-[90vh] p-0 overflow-hidden">
          <DialogHeader className="p-4 pb-0">
            <DialogTitle className="flex items-center gap-2"><CreditCard className="w-5 h-5 text-primary" />Pagamento com Cartão</DialogTitle>
          </DialogHeader>
          {cardCheckoutUrl && <iframe src={cardCheckoutUrl} className="w-full h-[80vh] border-0" title="Checkout Cartão" />}
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
};

// Reusable components
const ItemCounter = ({ icon, label, value, onChange, priceInfo, unitPrice }: { icon: React.ReactNode; label: string; value: number; onChange: (v: number) => void; priceInfo: string; unitPrice: number }) => (
  <div className="space-y-2">
    <Label className="flex items-center gap-2">{icon}{label}</Label>
    <div className="flex items-center gap-3">
      <Button variant="outline" size="icon" onClick={() => onChange(Math.max(0, value - 1))} disabled={value <= 0}>-</Button>
      <Input type="number" min={0} max={999} value={value} onChange={(e) => onChange(Math.max(0, Math.min(999, parseInt(e.target.value) || 0)))} className="w-24 text-center" />
      <Button variant="outline" size="icon" onClick={() => onChange(Math.min(999, value + 1))}>+</Button>
      <span className="text-sm text-muted-foreground">{priceInfo} = <span className="text-foreground font-medium">R$ {(value * unitPrice).toFixed(2)}</span></span>
    </div>
  </div>
);

const PaymentButtons = ({ purchasing, disabled, onPix, onCard }: { purchasing: boolean; disabled: boolean; onPix: () => void; onCard?: () => void }) => (
  <div className="flex flex-col sm:flex-row gap-3">
    <Button className="flex-1 gap-2" onClick={onPix} disabled={purchasing || disabled}>
      {purchasing ? <Loader2 className="w-4 h-4 animate-spin" /> : <QrCode className="w-4 h-4" />}
      Pagar com PIX
    </Button>
    {onCard && (
      <Button variant="outline" className="flex-1 gap-2" onClick={onCard} disabled={purchasing || disabled}>
        {purchasing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
        Cartão de Crédito
      </Button>
    )}
  </div>
);

export default Migration;
