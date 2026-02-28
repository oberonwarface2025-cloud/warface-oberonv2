import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/contexts/ThemeContext";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ArrowLeft, Sword, Ribbon, AlertTriangle, Info, Copy, Check, Loader2, CreditCard, QrCode, MessageCircle } from "lucide-react";
import { toast } from "sonner";

const Migration = () => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();

  const [nick, setNick] = useState("");
  const [weaponCount, setWeaponCount] = useState(0);
  const [ribbonCount, setRibbonCount] = useState(0);
  const [weaponPrice, setWeaponPrice] = useState(0);
  const [ribbonPrice, setRibbonPrice] = useState(0);
  const [migrationDays, setMigrationDays] = useState(7);
  const [discordNotice, setDiscordNotice] = useState("");
  const [isEnabled, setIsEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [creditCardEnabled, setCreditCardEnabled] = useState(false);

  // PIX dialog
  const [pixDialog, setPixDialog] = useState(false);
  const [currentOrder, setCurrentOrder] = useState<{
    qrCode: string;
    qrCodeBase64: string;
    orderId: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  // Card checkout
  const [cardCheckoutUrl, setCardCheckoutUrl] = useState<string | null>(null);
  const [cardCheckoutDialog, setCardCheckoutDialog] = useState(false);

  useEffect(() => {
    fetchSettings();
    fetchCreditCardSetting();
  }, []);

  // Poll for payment status
  useEffect(() => {
    if (!currentOrder) return;
    const interval = setInterval(async () => {
      const { data } = await supabase
        .from("migration_orders")
        .select("payment_status")
        .eq("id", currentOrder.orderId)
        .single();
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
      const { data, error } = await supabase
        .from("migration_settings")
        .select("*")
        .limit(1)
        .single();
      if (error) throw error;
      if (data) {
        setWeaponPrice(Number(data.weapon_price));
        setRibbonPrice(Number(data.ribbon_price));
        setMigrationDays(data.migration_days);
        setDiscordNotice(data.discord_notice || "");
        setIsEnabled(data.is_enabled);
      }
    } catch (err) {
      console.error("Error fetching migration settings:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCreditCardSetting = async () => {
    try {
      const { data } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "credit_card_enabled")
        .single();
      if (data) setCreditCardEnabled(data.value === "true");
    } catch {}
  };

  const totalPrice = weaponCount * weaponPrice + ribbonCount * ribbonPrice;

  const handlePixPayment = async () => {
    if (!user) {
      toast.error("Faça login para continuar");
      navigate("/auth");
      return;
    }
    if (!nick.trim()) {
      toast.error("Digite seu nick");
      return;
    }
    if (totalPrice <= 0) {
      toast.error("Selecione pelo menos um item para migrar");
      return;
    }

    setPurchasing(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-pix-payment", {
        body: {
          migrationOrder: true,
          nick: nick.trim(),
          weaponCount,
          ribbonCount,
          totalPrice,
        },
      });

      if (error) throw error;

      if (data?.qr_code) {
        setCurrentOrder({
          qrCode: data.qr_code,
          qrCodeBase64: data.qr_code_base64,
          orderId: data.order_id,
        });
        setPixDialog(true);
      }
    } catch (err: any) {
      toast.error(err.message || "Erro ao gerar pagamento");
    } finally {
      setPurchasing(false);
    }
  };

  const handleCardPayment = async () => {
    if (!user) {
      toast.error("Faça login para continuar");
      navigate("/auth");
      return;
    }
    if (!nick.trim()) {
      toast.error("Digite seu nick");
      return;
    }
    if (totalPrice <= 0) {
      toast.error("Selecione pelo menos um item para migrar");
      return;
    }

    setPurchasing(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-card-payment", {
        body: {
          migrationOrder: true,
          nick: nick.trim(),
          weaponCount,
          ribbonCount,
          totalPrice,
        },
      });

      if (error) throw error;
      if (data?.init_point) {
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
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isEnabled) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-24 text-center">
          <AlertTriangle className="w-16 h-16 mx-auto text-yellow-500 mb-4" />
          <h1 className="text-2xl font-bold mb-2">Migração de Contas Indisponível</h1>
          <p className="text-muted-foreground">Este serviço está temporariamente desativado.</p>
          <Button onClick={() => navigate("/")} className="mt-6">Voltar ao Início</Button>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto px-4 pt-24 pb-12">
        <Button variant="ghost" onClick={() => navigate("/")} className="mb-6 gap-2">
          <ArrowLeft className="w-4 h-4" />
          Voltar
        </Button>

        <div className="max-w-2xl mx-auto space-y-6">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold font-orbitron text-foreground mb-2">
              Migração de Conta
            </h1>
            <p className="text-muted-foreground">
              Transfira suas armas e fitas para o servidor Oberon
            </p>
          </div>

          {/* Discord Notice */}
          <Alert className="border-amber-500/50 bg-amber-500/10">
            <Info className="w-4 h-4 text-amber-500" />
            <AlertDescription className="text-amber-200">
              {discordNotice}
            </AlertDescription>
          </Alert>

          {/* Migration deadline notice */}
          <Alert className="border-blue-500/50 bg-blue-500/10">
            <Info className="w-4 h-4 text-blue-500" />
            <AlertDescription className="text-blue-200">
              O prazo para migração de contas é de <strong>{migrationDays} dias</strong> após o pagamento aprovado.
            </AlertDescription>
          </Alert>

          {/* Form */}
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="text-lg">Dados da Migração</CardTitle>
              <CardDescription>Informe os dados da conta que deseja migrar</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Nick */}
              <div className="space-y-2">
                <Label htmlFor="nick">Nick da Conta</Label>
                <Input
                  id="nick"
                  placeholder="Digite o nick da conta"
                  value={nick}
                  onChange={(e) => setNick(e.target.value)}
                  maxLength={50}
                />
              </div>

              {/* Weapons */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Sword className="w-4 h-4 text-primary" />
                  Quantidade de Armas
                </Label>
                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setWeaponCount(Math.max(0, weaponCount - 1))}
                    disabled={weaponCount <= 0}
                  >
                    -
                  </Button>
                  <Input
                    type="number"
                    min={0}
                    max={999}
                    value={weaponCount}
                    onChange={(e) => setWeaponCount(Math.max(0, Math.min(999, parseInt(e.target.value) || 0)))}
                    className="w-24 text-center"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setWeaponCount(Math.min(999, weaponCount + 1))}
                  >
                    +
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    × R$ {weaponPrice.toFixed(2)} = <span className="text-foreground font-medium">R$ {(weaponCount * weaponPrice).toFixed(2)}</span>
                  </span>
                </div>
              </div>

              {/* Ribbons */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Ribbon className="w-4 h-4 text-amber-500" />
                  Quantidade de Fitas
                </Label>
                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setRibbonCount(Math.max(0, ribbonCount - 1))}
                    disabled={ribbonCount <= 0}
                  >
                    -
                  </Button>
                  <Input
                    type="number"
                    min={0}
                    max={999}
                    value={ribbonCount}
                    onChange={(e) => setRibbonCount(Math.max(0, Math.min(999, parseInt(e.target.value) || 0)))}
                    className="w-24 text-center"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setRibbonCount(Math.min(999, ribbonCount + 1))}
                  >
                    +
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    × R$ {ribbonPrice.toFixed(2)} = <span className="text-foreground font-medium">R$ {(ribbonCount * ribbonPrice).toFixed(2)}</span>
                  </span>
                </div>
              </div>

              {/* Total */}
              <div className="border-t border-border/50 pt-4">
                <div className="flex justify-between items-center text-lg font-bold">
                  <span>Total:</span>
                  <Badge variant="secondary" className="text-lg px-4 py-2">
                    R$ {totalPrice.toFixed(2)}
                  </Badge>
                </div>
              </div>

              {/* Payment buttons */}
              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  className="flex-1 gap-2"
                  onClick={handlePixPayment}
                  disabled={purchasing || totalPrice <= 0 || !nick.trim()}
                >
                  {purchasing ? <Loader2 className="w-4 h-4 animate-spin" /> : <QrCode className="w-4 h-4" />}
                  Pagar com PIX
                </Button>
                {creditCardEnabled && (
                  <Button
                    variant="outline"
                    className="flex-1 gap-2"
                    onClick={handleCardPayment}
                    disabled={purchasing || totalPrice <= 0 || !nick.trim()}
                  >
                    {purchasing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
                    Cartão de Crédito
                  </Button>
                )}
              </div>

              {/* Post-payment info */}
              <Alert className="border-primary/30 bg-primary/5">
                <MessageCircle className="w-4 h-4 text-primary" />
                <AlertDescription className="text-sm">
                  Após o pagamento aprovado, você será direcionado ao atendimento via Discord para dar início à migração de conta.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* PIX Dialog */}
      <Dialog open={pixDialog} onOpenChange={setPixDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <QrCode className="w-5 h-5 text-primary" />
              Pagamento PIX
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {currentOrder?.qrCodeBase64 && (
              <div className="flex justify-center">
                <img
                  src={`data:image/png;base64,${currentOrder.qrCodeBase64}`}
                  alt="QR Code PIX"
                  className="w-48 h-48"
                />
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
            <p className="text-xs text-muted-foreground text-center">
              Aguardando confirmação do pagamento...
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Card Checkout Dialog */}
      <Dialog open={cardCheckoutDialog} onOpenChange={setCardCheckoutDialog}>
        <DialogContent className="max-w-[95vw] max-h-[90vh] p-0 overflow-hidden">
          <DialogHeader className="p-4 pb-0">
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-primary" />
              Pagamento com Cartão
            </DialogTitle>
          </DialogHeader>
          {cardCheckoutUrl && (
            <iframe
              src={cardCheckoutUrl}
              className="w-full h-[80vh] border-0"
              title="Checkout Cartão"
            />
          )}
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
};

export default Migration;
