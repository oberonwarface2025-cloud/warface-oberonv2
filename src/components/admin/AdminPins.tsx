import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Key, Plus, Trash2, Package, Wand2, Download, CalendarIcon, CheckSquare, Search, Bell, Loader2, AlertTriangle, Gift } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import jsPDF from "jspdf";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface ShopPlan {
  id: string;
  name: string;
  cash_amount: number;
  crown_amount: number;
  gp_amount: number;
  price: number;
}

interface CashPin {
  id: string;
  shop_plan_id: string;
  pin_code: string;
  is_used: boolean;
  purchased_by: string | null;
  purchased_at: string | null;
  created_at: string;
  currency_type: string;
}

type CurrencyType = "GP" | "CASH" | "CROWN";

const CURRENCY_TYPES: { value: CurrencyType; label: string; color: string }[] = [
  { value: "GP", label: "GP", color: "bg-yellow-500" },
  { value: "CASH", label: "CASH", color: "bg-green-500" },
  { value: "CROWN", label: "CROWN", color: "bg-purple-500" },
];

const AdminPins = () => {
  const [shopPlans, setShopPlans] = useState<ShopPlan[]>([]);
  const [pins, setPins] = useState<CashPin[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<string>("");
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyType>("CASH");
  const [newPins, setNewPins] = useState("");
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);
  
  // Generator state
  const [generatorPlan, setGeneratorPlan] = useState<string>("");
  const [generatorQuantity, setGeneratorQuantity] = useState<string>("10");
  const [generating, setGenerating] = useState(false);
  
  // Export date filter state
  const [exportDate, setExportDate] = useState<Date | undefined>(undefined);
  
  // Selection state for bulk actions
  const [selectedPins, setSelectedPins] = useState<Set<string>>(new Set());
  
  // Search filter
  const [searchTerm, setSearchTerm] = useState("");
  
  // Low stock check
  const [checkingStock, setCheckingStock] = useState(false);
  
  // Bonus pin IDs
  const [bonusPinIds, setBonusPinIds] = useState<Set<string>>(new Set());
  
  const { toast } = useToast();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const { data: plans, error: plansError } = await supabase
        .from("shop_plans")
        .select("id, name, cash_amount, crown_amount, gp_amount, price")
        .order("order_index");

      if (plansError) throw plansError;
      setShopPlans(plans || []);

      const { data: pinsData, error: pinsError } = await supabase
        .from("cash_pins")
        .select("*")
        .order("created_at", { ascending: false });

      if (pinsError) throw pinsError;
      setPins(pinsData || []);
      
      // Fetch bonus pin IDs from bonus_logs
      const { data: bonusLogs } = await supabase
        .from("bonus_logs")
        .select("bonus_pin_id")
        .not("bonus_pin_id", "is", null);
      
      if (bonusLogs) {
        setBonusPinIds(new Set(bonusLogs.map(b => b.bonus_pin_id!).filter(Boolean)));
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os dados.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Generate a random 9-character alphanumeric PIN
  const generateRandomPin = (): string => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let pin = "";
    for (let i = 0; i < 9; i++) {
      pin += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return pin;
  };

  // Check if a PIN code already exists in ANY pin table in the database
  const checkPinExistsInDb = async (pinCode: string): Promise<boolean> => {
    const [cashResult, gmResult, bonusResult] = await Promise.all([
      supabase.from("cash_pins").select("id").eq("pin_code", pinCode).maybeSingle(),
      supabase.from("gm_package_pins").select("id").eq("pin_code", pinCode).maybeSingle(),
      supabase.from("registration_bonus_pins").select("id").eq("pin_code", pinCode).maybeSingle(),
    ]);
    return !!(cashResult.data || gmResult.data || bonusResult.data);
  };

  // Generate unique PINs that don't exist in ANY table in the database
  const generateUniquePins = async (quantity: number): Promise<string[]> => {
    const newPinCodes: string[] = [];
    let attempts = 0;
    const maxAttempts = quantity * 50; // More attempts to account for DB checks

    while (newPinCodes.length < quantity && attempts < maxAttempts) {
      const pin = generateRandomPin();
      if (newPinCodes.includes(pin)) {
        attempts++;
        continue;
      }
      const exists = await checkPinExistsInDb(pin);
      if (!exists) {
        newPinCodes.push(pin);
      }
      attempts++;
    }

    if (newPinCodes.length < quantity) {
      throw new Error(`Só foi possível gerar ${newPinCodes.length} de ${quantity} PINs únicos. Tente novamente.`);
    }

    return newPinCodes;
  };

  // Get currencies available for a plan based on its amounts
  const getPlanCurrencies = (plan: ShopPlan): CurrencyType[] => {
    const currencies: CurrencyType[] = [];
    if (plan.cash_amount > 0) currencies.push("CASH");
    if (plan.crown_amount > 0) currencies.push("CROWN");
    if (plan.gp_amount > 0) currencies.push("GP");
    return currencies;
  };

  const handleGeneratePins = async () => {
    if (!generatorPlan) {
      toast({
        title: "Erro",
        description: "Selecione um pacote para gerar os PINs.",
        variant: "destructive",
      });
      return;
    }

    const quantity = parseInt(generatorQuantity) || 0;
    if (quantity < 1 || quantity > 100) {
      toast({
        title: "Erro",
        description: "A quantidade deve ser entre 1 e 100.",
        variant: "destructive",
      });
      return;
    }

    const selectedPlanData = shopPlans.find(p => p.id === generatorPlan);
    if (!selectedPlanData) {
      toast({
        title: "Erro",
        description: "Pacote não encontrado.",
        variant: "destructive",
      });
      return;
    }

    const planCurrencies = getPlanCurrencies(selectedPlanData);
    if (planCurrencies.length === 0) {
      toast({
        title: "Erro",
        description: "Este pacote não possui nenhuma moeda configurada (Cash, Crown ou GP).",
        variant: "destructive",
      });
      return;
    }

    setGenerating(true);
    try {
      // Generate PINs for each currency type in the plan
      const totalPinsNeeded = quantity * planCurrencies.length;
      const generatedPins = await generateUniquePins(totalPinsNeeded);

      if (generatedPins.length < totalPinsNeeded) {
        toast({
          title: "Aviso",
          description: `Só foi possível gerar ${generatedPins.length} PINs únicos de ${totalPinsNeeded} necessários.`,
          variant: "destructive",
        });
      }

      if (generatedPins.length === 0) {
        toast({
          title: "Erro",
          description: "Não foi possível gerar PINs únicos.",
          variant: "destructive",
        });
        return;
      }

      // Distribute PINs among currencies
      const pinsToInsert: { shop_plan_id: string; pin_code: string; is_used: boolean; currency_type: CurrencyType }[] = [];
      let pinIndex = 0;
      
      for (let i = 0; i < quantity && pinIndex < generatedPins.length; i++) {
        for (const currency of planCurrencies) {
          if (pinIndex < generatedPins.length) {
            pinsToInsert.push({
              shop_plan_id: generatorPlan,
              pin_code: generatedPins[pinIndex],
              is_used: false,
              currency_type: currency,
            });
            pinIndex++;
          }
        }
      }

      const { data, error } = await supabase
        .from("cash_pins")
        .insert(pinsToInsert)
        .select();

      if (error) throw error;

      setPins([...(data || []), ...pins]);

      const currencyLabels = planCurrencies.join(", ");
      toast({
        title: "Sucesso!",
        description: `${quantity} conjunto(s) de PIN(s) gerado(s) (${currencyLabels}) - Total: ${pinsToInsert.length} PIN(s).`,
      });
    } catch (error: any) {
      toast({
        title: "Erro",
        description: error.message || "Não foi possível gerar os PINs.",
        variant: "destructive",
      });
    } finally {
      setGenerating(false);
    }
  };

  const addPins = async () => {
    if (!selectedPlan || !newPins.trim()) {
      toast({
        title: "Erro",
        description: "Selecione um pacote e insira os PINs.",
        variant: "destructive",
      });
      return;
    }

    setAdding(true);
    try {
      const pinCodes = newPins
        .split("\n")
        .map((p) => p.trim())
        .filter((p) => p.length > 0);

      if (pinCodes.length === 0) {
        toast({
          title: "Erro",
          description: "Nenhum PIN válido encontrado.",
          variant: "destructive",
        });
        return;
      }

      const pinsToInsert = pinCodes.map((pin_code) => ({
        shop_plan_id: selectedPlan,
        pin_code,
        is_used: false,
        currency_type: selectedCurrency,
      }));

      const { data, error } = await supabase
        .from("cash_pins")
        .insert(pinsToInsert)
        .select();

      if (error) throw error;

      setPins([...(data || []), ...pins]);
      setNewPins("");

      toast({
        title: "Sucesso!",
        description: `${pinCodes.length} PIN(s) de ${selectedCurrency} adicionado(s).`,
      });
    } catch (error: any) {
      toast({
        title: "Erro",
        description: error.message || "Não foi possível adicionar os PINs.",
        variant: "destructive",
      });
    } finally {
      setAdding(false);
    }
  };

  const deletePin = async (pinId: string) => {
    try {
      const { error } = await supabase
        .from("cash_pins")
        .delete()
        .eq("id", pinId);

      if (error) throw error;

      setPins(pins.filter((p) => p.id !== pinId));

      toast({
        title: "PIN excluído",
        description: "O PIN foi removido com sucesso.",
      });
    } catch (error: any) {
      toast({
        title: "Erro",
        description: error.message || "Não foi possível excluir o PIN.",
        variant: "destructive",
      });
    }
  };

  const deleteAllAvailablePins = async () => {
    setDeletingAll(true);
    try {
      const availablePinIds = pins.filter(p => !p.is_used).map(p => p.id);
      
      if (availablePinIds.length === 0) {
        toast({
          title: "Aviso",
          description: "Não há PINs disponíveis para excluir.",
          variant: "destructive",
        });
        return;
      }

      const { error } = await supabase
        .from("cash_pins")
        .delete()
        .in("id", availablePinIds);

      if (error) throw error;

      setPins(pins.filter(p => p.is_used));
      setSelectedPins(new Set());

      toast({
        title: "PINs excluídos",
        description: `${availablePinIds.length} PIN(s) disponíveis foram removidos.`,
      });
    } catch (error: any) {
      toast({
        title: "Erro",
        description: error.message || "Não foi possível excluir os PINs.",
        variant: "destructive",
      });
    } finally {
      setDeletingAll(false);
    }
  };

  const deleteSelectedPins = async () => {
    if (selectedPins.size === 0) {
      toast({
        title: "Aviso",
        description: "Selecione pelo menos um PIN.",
        variant: "destructive",
      });
      return;
    }

    setDeletingAll(true);
    try {
      const { error } = await supabase
        .from("cash_pins")
        .delete()
        .in("id", Array.from(selectedPins));

      if (error) throw error;

      setPins(pins.filter(p => !selectedPins.has(p.id)));
      toast({
        title: "PINs excluídos",
        description: `${selectedPins.size} PIN(s) foram removidos.`,
      });
      setSelectedPins(new Set());
    } catch (error: any) {
      toast({
        title: "Erro",
        description: error.message || "Não foi possível excluir os PINs.",
        variant: "destructive",
      });
    } finally {
      setDeletingAll(false);
    }
  };

  const togglePinSelection = (pinId: string) => {
    const newSelected = new Set(selectedPins);
    if (newSelected.has(pinId)) {
      newSelected.delete(pinId);
    } else {
      newSelected.add(pinId);
    }
    setSelectedPins(newSelected);
  };

  const toggleSelectAll = (available: CashPin[]) => {
    if (selectedPins.size === available.length) {
      setSelectedPins(new Set());
    } else {
      setSelectedPins(new Set(available.map(p => p.id)));
    }
  };

  const getPlanName = (planId: string) => {
    const plan = shopPlans.find((p) => p.id === planId);
    return plan ? plan.name : "Desconhecido";
  };

  const getPinValue = (planId: string, currencyType: string): string => {
    const plan = shopPlans.find((p) => p.id === planId);
    if (!plan) return "—";
    switch (currencyType) {
      case "CASH": return plan.cash_amount.toLocaleString();
      case "CROWN": return plan.crown_amount.toLocaleString();
      case "GP": return plan.gp_amount.toLocaleString();
      default: return "—";
    }
  };

  const getAvailableCount = (planId: string, currencyType?: CurrencyType) => {
    return pins.filter((p) => 
      p.shop_plan_id === planId && 
      !p.is_used && 
      (currencyType ? p.currency_type === currencyType : true)
    ).length;
  };

  const getCurrencyBadgeColor = (currency: string) => {
    const currencyInfo = CURRENCY_TYPES.find(c => c.value === currency);
    return currencyInfo?.color || "bg-gray-500";
  };

  const exportPinsToPDF = () => {
    // Filter pins by selected date
    let filteredPins = pins;
    if (exportDate) {
      const startOfDay = new Date(exportDate);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(exportDate);
      endOfDay.setHours(23, 59, 59, 999);
      
      filteredPins = pins.filter((pin) => {
        const pinDate = new Date(pin.created_at);
        return pinDate >= startOfDay && pinDate <= endOfDay;
      });
    }

    if (filteredPins.length === 0) {
      toast({
        title: "Aviso",
        description: exportDate 
          ? `Nenhum PIN encontrado para a data ${format(exportDate, "dd/MM/yyyy", { locale: ptBR })}.`
          : "Nenhum PIN disponível para exportar.",
        variant: "destructive",
      });
      return;
    }

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    let yPosition = 20;
    const lineHeight = 6;
    const marginLeft = 20;

    // Title
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text("Relatório de PINs - Oberon Project", pageWidth / 2, yPosition, { align: "center" });
    yPosition += 10;

    // Date filter info
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    if (exportDate) {
      doc.text(`PINs gerados em: ${format(exportDate, "dd/MM/yyyy", { locale: ptBR })}`, pageWidth / 2, yPosition, { align: "center" });
      yPosition += 6;
    }
    doc.text(`Exportado em: ${new Date().toLocaleString("pt-BR")}`, pageWidth / 2, yPosition, { align: "center" });
    yPosition += 15;

    // Helper function to get currency code for command
    const getCurrencyCode = (currencyType: string): string => {
      switch (currencyType) {
        case 'CASH': return 'cry';
        case 'GP': return 'game';
        case 'CROWN': return 'crown';
        default: return 'cry';
      }
    };

    // Helper function to get amount based on currency type
    const getAmountByCurrency = (plan: ShopPlan, currencyType: string): number => {
      switch (currencyType) {
        case 'CASH': return plan.cash_amount;
        case 'GP': return plan.gp_amount;
        case 'CROWN': return plan.crown_amount;
        default: return plan.cash_amount;
      }
    };

    // Group pins by package and currency
    shopPlans.forEach((plan) => {
      CURRENCY_TYPES.forEach((currency) => {
        const planPins = filteredPins.filter((p) => p.shop_plan_id === plan.id && p.currency_type === currency.value);
        const availablePins = planPins.filter((p) => !p.is_used);
        const usedPins = planPins.filter((p) => p.is_used);

        if (planPins.length === 0) return;

        // Check if we need a new page
        if (yPosition > 250) {
          doc.addPage();
          yPosition = 20;
        }

        // Get the correct amount based on currency type
        const currencyAmount = getAmountByCurrency(plan, currency.value);

        // Get creation date of first available PIN for header
        const firstAvailablePin = availablePins.length > 0 ? availablePins[0] : null;
        const headerDate = firstAvailablePin 
          ? new Date(firstAvailablePin.created_at).toLocaleString("pt-BR", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit"
            })
          : null;

        // Package header with date
        doc.setFillColor(220, 38, 38);
        doc.rect(marginLeft - 5, yPosition - 5, pageWidth - 30, 10, "F");
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(255, 255, 255);
        const headerText = headerDate 
          ? `${plan.name} - ${currency.value} (${currencyAmount} ${currency.value}) - ${headerDate}`
          : `${plan.name} - ${currency.value} (${currencyAmount} ${currency.value})`;
        doc.text(headerText, marginLeft, yPosition + 2);
        doc.setTextColor(0, 0, 0);
        yPosition += 12;

        // Stats
        doc.setFontSize(9);
        doc.setFont("helvetica", "normal");
        doc.text(`Total: ${planPins.length} | Disponíveis: ${availablePins.length} | Usados: ${usedPins.length}`, marginLeft, yPosition);
        yPosition += 8;

        // Available PINs section
        if (availablePins.length > 0) {
          doc.setFontSize(10);
          doc.setFont("helvetica", "bold");
          doc.setTextColor(34, 197, 94);
          doc.text("PINs Disponíveis:", marginLeft, yPosition);
          doc.setTextColor(0, 0, 0);
          yPosition += lineHeight;

          doc.setFontSize(7);
          doc.setFont("courier", "normal");
          doc.setTextColor(0, 0, 0);
          
          // Display PINs as commands, one per line
          availablePins.forEach((pin) => {
            if (yPosition > 280) {
              doc.addPage();
              yPosition = 20;
            }
            
            const currencyCode = getCurrencyCode(currency.value);
            const command = `/create_pin ${pin.pin_code} 1 /addmoney {0} ${currencyCode} ${currencyAmount}`;
            doc.text(command, marginLeft, yPosition);
            yPosition += lineHeight;
          });
          
          yPosition += 5;
        }

        // Used PINs section
        if (usedPins.length > 0) {
          doc.setFontSize(10);
          doc.setFont("helvetica", "bold");
          doc.setTextColor(249, 115, 22);
          doc.text("PINs Usados:", marginLeft, yPosition);
          doc.setTextColor(0, 0, 0);
          yPosition += lineHeight;

          doc.setFontSize(7);
          doc.setFont("courier", "normal");
          
          // Display used PINs as commands, one per line
          usedPins.forEach((pin) => {
            if (yPosition > 280) {
              doc.addPage();
              yPosition = 20;
            }
            
            const currencyCode = getCurrencyCode(currency.value);
            const command = `/create_pin ${pin.pin_code} 1 /addmoney {0} ${currencyCode} ${currencyAmount}`;
            doc.text(command, marginLeft, yPosition);
            yPosition += lineHeight;
          });
        }

        yPosition += 15;
      });
    });

    // Save the PDF
    doc.save(`pins-oberon-project-${new Date().toISOString().split("T")[0]}.pdf`);

    toast({
      title: "PDF Exportado!",
      description: "O relatório de PINs foi baixado com sucesso.",
    });
  };

  const handleCheckLowStock = async () => {
    setCheckingStock(true);
    try {
      const { data, error } = await supabase.functions.invoke("check-low-stock");
      
      if (error) throw error;
      
      if (data.success) {
        if (data.alerts && data.alerts.length > 0) {
          toast({
            title: "⚠️ Estoque Baixo Detectado!",
            description: `${data.alerts.length} alerta(s) enviado(s) via Telegram.`,
            variant: "destructive",
          });
        } else {
          toast({
            title: "✅ Estoque OK!",
            description: data.message,
          });
        }
      } else {
        toast({
          title: "Erro",
          description: data.message || "Erro ao verificar estoque.",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      console.error("Error checking low stock:", error);
      toast({
        title: "Erro",
        description: "Não foi possível verificar o estoque.",
        variant: "destructive",
      });
    } finally {
      setCheckingStock(false);
    }
  };

  if (loading) {
    return <div className="animate-pulse text-center py-8">Carregando...</div>;
  }

  const availablePinsCount = pins.filter(p => !p.is_used).length;

  return (
    <div className="space-y-6">
      {/* Low Stock Check Card */}
      <Card className="border-yellow-500/50 bg-yellow-500/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-yellow-600">
            <AlertTriangle className="w-5 h-5" />
            Verificação de Estoque
          </CardTitle>
          <CardDescription>
            Verifique pacotes com estoque baixo (≤3 PINs) e envie alerta via Telegram
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button 
            onClick={handleCheckLowStock} 
            disabled={checkingStock}
            variant="outline"
            className="gap-2 border-yellow-500/50 hover:bg-yellow-500/10"
          >
            {checkingStock ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Verificando...
              </>
            ) : (
              <>
                <Bell className="w-4 h-4" />
                Verificar Estoque Baixo e Notificar
              </>
            )}
          </Button>
        </CardContent>
      </Card>
      {/* PIN Generator Card */}
      <Card className="border-primary/50 bg-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-primary">
            <Wand2 className="w-5 h-5" />
            Gerador de PINs
          </CardTitle>
          <CardDescription>
            Gere PINs automaticamente com 9 caracteres alfanuméricos únicos
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label>Selecionar Pacote</Label>
              <Select value={generatorPlan} onValueChange={setGeneratorPlan}>
                <SelectTrigger>
                  <SelectValue placeholder="Escolha um pacote" />
                </SelectTrigger>
                <SelectContent>
                  {shopPlans.map((plan) => {
                    const currencies = getPlanCurrencies(plan);
                    return (
                      <SelectItem key={plan.id} value={plan.id}>
                        <div className="flex items-center gap-2">
                          <span>{plan.name}</span>
                          <span className="text-muted-foreground text-xs">
                            ({currencies.join(", ")})
                          </span>
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Quantidade de Conjuntos (1-100)</Label>
              <Input
                type="number"
                min="1"
                max="100"
                value={generatorQuantity}
                onChange={(e) => setGeneratorQuantity(e.target.value)}
                placeholder="10"
              />
            </div>
            <div className="flex items-end">
              <Button 
                onClick={handleGeneratePins} 
                disabled={generating || !generatorPlan}
                className="w-full"
              >
                <Wand2 className="w-4 h-4 mr-2" />
                {generating ? "Gerando..." : "Gerar PINs"}
              </Button>
            </div>
          </div>
          
          {/* Show what currencies will be generated */}
          {generatorPlan && (() => {
            const selectedPlanData = shopPlans.find(p => p.id === generatorPlan);
            if (!selectedPlanData) return null;
            const currencies = getPlanCurrencies(selectedPlanData);
            const qty = parseInt(generatorQuantity) || 0;
            const totalPins = qty * currencies.length;
            
            return (
              <div className="p-3 bg-muted/50 rounded-lg border">
                <p className="text-sm font-medium mb-2">Prévia da geração:</p>
                <div className="flex flex-wrap gap-2">
                  {currencies.map((currency) => {
                    const currencyInfo = CURRENCY_TYPES.find(c => c.value === currency);
                    const amount = currency === "CASH" ? selectedPlanData.cash_amount 
                      : currency === "CROWN" ? selectedPlanData.crown_amount 
                      : selectedPlanData.gp_amount;
                    return (
                      <Badge key={currency} className={`${currencyInfo?.color} text-white`}>
                        {qty}x {currency} ({amount.toLocaleString()})
                      </Badge>
                    );
                  })}
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Total: {totalPins} PIN(s) serão gerados
                </p>
              </div>
            );
          })()}
          
          <p className="text-xs text-muted-foreground">
            Os PINs são gerados automaticamente para todas as moedas do pacote (Cash, Crown, GP).
            Cada "conjunto" gera 1 PIN para cada moeda disponível no pacote.
          </p>
        </CardContent>
      </Card>

      {/* Add PINs Manually Card */}
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="w-5 h-5" />
            Adicionar PINs Manualmente
          </CardTitle>
          <CardDescription>
            Cole PINs existentes para adicionar ao sistema
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label>Tipo de Moeda</Label>
              <Select value={selectedCurrency} onValueChange={(v) => setSelectedCurrency(v as CurrencyType)}>
                <SelectTrigger>
                  <SelectValue placeholder="Escolha a moeda" />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCY_TYPES.map((currency) => (
                    <SelectItem key={currency.value} value={currency.value}>
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${currency.color}`}></span>
                        {currency.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Selecionar Pacote</Label>
              <Select value={selectedPlan} onValueChange={setSelectedPlan}>
                <SelectTrigger>
                  <SelectValue placeholder="Escolha um pacote" />
                </SelectTrigger>
                <SelectContent>
                  {shopPlans.map((plan) => (
                    <SelectItem key={plan.id} value={plan.id}>
                      {plan.name} ({plan.cash_amount} Cash) - R${plan.price}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>PINs (um por linha)</Label>
            <Textarea
              placeholder="Cole os PINs aqui, um por linha..."
              value={newPins}
              onChange={(e) => setNewPins(e.target.value)}
              rows={6}
              className="font-mono"
            />
          </div>

          <Button onClick={addPins} disabled={adding} variant="secondary">
            {adding ? "Adicionando..." : "Adicionar PINs"}
          </Button>
        </CardContent>
      </Card>

      {/* PINs Overview by Package */}
      <Card className="border-border/50">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Package className="w-5 h-5" />
              Resumo por Pacote e Moeda
            </CardTitle>
          </div>
          <div className="flex gap-2 flex-wrap items-center">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" className="gap-2" disabled={deletingAll || availablePinsCount === 0}>
                  <Trash2 className="w-4 h-4" />
                  Apagar Todos Disponíveis ({availablePinsCount})
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Apagar todos os PINs disponíveis?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta ação não pode ser desfeita. Todos os {availablePinsCount} PINs disponíveis (não usados) serão removidos permanentemente.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={deleteAllAvailablePins}>
                    {deletingAll ? "Excluindo..." : "Excluir Todos"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="gap-2 min-w-[180px] justify-start">
                  <CalendarIcon className="w-4 h-4" />
                  {exportDate ? format(exportDate, "dd/MM/yyyy", { locale: ptBR }) : "Filtrar por data"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  mode="single"
                  selected={exportDate}
                  onSelect={setExportDate}
                  locale={ptBR}
                  initialFocus
                />
                {exportDate && (
                  <div className="p-2 border-t">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="w-full"
                      onClick={() => setExportDate(undefined)}
                    >
                      Limpar filtro
                    </Button>
                  </div>
                )}
              </PopoverContent>
            </Popover>
            
            <Button onClick={exportPinsToPDF} variant="outline" className="gap-2">
              <Download className="w-4 h-4" />
              Exportar PDF {exportDate ? `(${format(exportDate, "dd/MM", { locale: ptBR })})` : "(Todos)"}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {shopPlans.map((plan) => {
              const total = pins.filter((p) => p.shop_plan_id === plan.id).length;
              const available = getAvailableCount(plan.id);
              const used = total - available;
              const planNameUpper = plan.name.toUpperCase();
              const isPremium = planNameUpper.includes("CASH LENDÁRIO") || planNameUpper.includes("OBERON CASH SUPREMO");
              
              return (
                <Card key={plan.id} className={`bg-muted/50 ${isPremium ? 'border-yellow-500/50' : ''}`}>
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold">{plan.name}</h4>
                      {isPremium && (
                        <Badge variant="outline" className="text-yellow-500 border-yellow-500">
                          3 PINs
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{plan.cash_amount} Cash - R${plan.price}</p>
                    <div className="mt-2 space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span>Total:</span>
                        <span>{total}</span>
                      </div>
                      <div className="flex justify-between text-green-500">
                        <span>Disponíveis:</span>
                        <span>{available}</span>
                      </div>
                      <div className="flex justify-between text-orange-500">
                        <span>Usados:</span>
                        <span>{used}</span>
                      </div>
                      <div className="mt-2 pt-2 border-t border-border/50">
                        <p className="text-xs text-muted-foreground mb-1">Por moeda (disponíveis):</p>
                        <div className="flex gap-2">
                          {CURRENCY_TYPES.map((currency) => (
                            <Badge key={currency.value} variant="secondary" className="text-xs">
                              <span className={`w-2 h-2 rounded-full ${currency.color} mr-1`}></span>
                              {currency.value}: {getAvailableCount(plan.id, currency.value)}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Search Filter */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Pesquisar por PIN, pacote ou moeda..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Available PINs */}
      <Card className="border-green-500/50">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-green-500">
              <Key className="w-5 h-5" />
              PINs Disponíveis ({pins.filter(p => !p.is_used && (
                searchTerm === "" ||
                p.pin_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
                getPlanName(p.shop_plan_id).toLowerCase().includes(searchTerm.toLowerCase()) ||
                p.currency_type.toLowerCase().includes(searchTerm.toLowerCase())
              )).length})
            </CardTitle>
            <CardDescription>
              PINs prontos para uso
            </CardDescription>
          </div>
          {selectedPins.size > 0 && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm" className="gap-2">
                  <Trash2 className="w-4 h-4" />
                  Excluir Selecionados ({selectedPins.size})
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Excluir PINs selecionados?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta ação não pode ser desfeita. {selectedPins.size} PIN(s) serão removidos permanentemente.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={deleteSelectedPins}>
                    {deletingAll ? "Excluindo..." : "Excluir Selecionados"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[400px] rounded-md border border-border">
            <Table>
              <TableHeader className="sticky top-0 bg-background z-10">
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={selectedPins.size === pins.filter(p => !p.is_used).length && pins.filter(p => !p.is_used).length > 0}
                      onCheckedChange={() => toggleSelectAll(pins.filter(p => !p.is_used))}
                    />
                  </TableHead>
                  <TableHead>Pacote</TableHead>
                  <TableHead>Moeda</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>PIN</TableHead>
                  <TableHead>Data de Criação</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pins.filter(p => !p.is_used && (
                  searchTerm === "" ||
                  p.pin_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  getPlanName(p.shop_plan_id).toLowerCase().includes(searchTerm.toLowerCase()) ||
                  p.currency_type.toLowerCase().includes(searchTerm.toLowerCase())
                )).length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      Nenhum PIN disponível
                    </TableCell>
                  </TableRow>
                ) : (
                  pins.filter(p => !p.is_used && (
                    searchTerm === "" ||
                    p.pin_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    getPlanName(p.shop_plan_id).toLowerCase().includes(searchTerm.toLowerCase()) ||
                    p.currency_type.toLowerCase().includes(searchTerm.toLowerCase())
                  )).map((pin) => (
                    <TableRow key={pin.id} className={selectedPins.has(pin.id) ? "bg-muted/50" : ""}>
                      <TableCell>
                        <Checkbox
                          checked={selectedPins.has(pin.id)}
                          onCheckedChange={() => togglePinSelection(pin.id)}
                        />
                      </TableCell>
                      <TableCell>{getPlanName(pin.shop_plan_id)}</TableCell>
                      <TableCell>
                        <Badge className={`${getCurrencyBadgeColor(pin.currency_type)} text-white`}>
                          {pin.currency_type}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono font-bold">
                        {getPinValue(pin.shop_plan_id, pin.currency_type)}
                      </TableCell>
                      <TableCell className="font-mono">{pin.pin_code}</TableCell>
                      <TableCell>
                        {new Date(pin.created_at).toLocaleDateString("pt-BR")}
                      </TableCell>
                      <TableCell className="text-right">
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button size="sm" variant="ghost" className="text-destructive">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Excluir PIN?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Esta ação não pode ser desfeita. O PIN será removido permanentemente.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction onClick={() => deletePin(pin.id)}>
                                Excluir
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Used PINs (Regular) */}
      <Card className="border-orange-500/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-orange-500">
            <CheckSquare className="w-5 h-5" />
            PINs Usados - Compras ({pins.filter(p => p.is_used && !bonusPinIds.has(p.id) && (
              searchTerm === "" ||
              p.pin_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
              getPlanName(p.shop_plan_id).toLowerCase().includes(searchTerm.toLowerCase()) ||
              p.currency_type.toLowerCase().includes(searchTerm.toLowerCase())
            )).length})
          </CardTitle>
          <CardDescription>
            PINs resgatados através de compras regulares
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[300px] rounded-md border border-border">
            <Table>
              <TableHeader className="sticky top-0 bg-background z-10">
                <TableRow>
                  <TableHead>Pacote</TableHead>
                  <TableHead>Moeda</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>PIN</TableHead>
                  <TableHead>Data de Criação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pins.filter(p => p.is_used && !bonusPinIds.has(p.id) && (
                  searchTerm === "" ||
                  p.pin_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  getPlanName(p.shop_plan_id).toLowerCase().includes(searchTerm.toLowerCase()) ||
                  p.currency_type.toLowerCase().includes(searchTerm.toLowerCase())
                )).length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      Nenhum PIN usado por compra
                    </TableCell>
                  </TableRow>
                ) : (
                  pins.filter(p => p.is_used && !bonusPinIds.has(p.id) && (
                    searchTerm === "" ||
                    p.pin_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    getPlanName(p.shop_plan_id).toLowerCase().includes(searchTerm.toLowerCase()) ||
                    p.currency_type.toLowerCase().includes(searchTerm.toLowerCase())
                  )).map((pin) => (
                    <TableRow key={pin.id} className="opacity-60">
                      <TableCell>{getPlanName(pin.shop_plan_id)}</TableCell>
                      <TableCell>
                        <Badge className={`${getCurrencyBadgeColor(pin.currency_type)} text-white`}>
                          {pin.currency_type}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono font-bold">
                        {getPinValue(pin.shop_plan_id, pin.currency_type)}
                      </TableCell>
                      <TableCell className="font-mono">{pin.pin_code}</TableCell>
                      <TableCell>
                        {new Date(pin.created_at).toLocaleDateString("pt-BR")}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Bonus PINs */}
      <Card className="border-purple-500/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-purple-500">
            <Gift className="w-5 h-5" />
            PINs Usados - Bonificação ({pins.filter(p => p.is_used && bonusPinIds.has(p.id) && (
              searchTerm === "" ||
              p.pin_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
              getPlanName(p.shop_plan_id).toLowerCase().includes(searchTerm.toLowerCase()) ||
              p.currency_type.toLowerCase().includes(searchTerm.toLowerCase())
            )).length})
          </CardTitle>
          <CardDescription>
            PINs atribuídos como bônus de primeira compra
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[300px] rounded-md border border-border">
            <Table>
              <TableHeader className="sticky top-0 bg-background z-10">
                <TableRow>
                  <TableHead>Pacote</TableHead>
                  <TableHead>Moeda</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>PIN</TableHead>
                  <TableHead>Data de Criação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pins.filter(p => p.is_used && bonusPinIds.has(p.id) && (
                  searchTerm === "" ||
                  p.pin_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  getPlanName(p.shop_plan_id).toLowerCase().includes(searchTerm.toLowerCase()) ||
                  p.currency_type.toLowerCase().includes(searchTerm.toLowerCase())
                )).length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      Nenhum PIN de bonificação usado
                    </TableCell>
                  </TableRow>
                ) : (
                  pins.filter(p => p.is_used && bonusPinIds.has(p.id) && (
                    searchTerm === "" ||
                    p.pin_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    getPlanName(p.shop_plan_id).toLowerCase().includes(searchTerm.toLowerCase()) ||
                    p.currency_type.toLowerCase().includes(searchTerm.toLowerCase())
                  )).map((pin) => (
                    <TableRow key={pin.id} className="opacity-60">
                      <TableCell>{getPlanName(pin.shop_plan_id)}</TableCell>
                      <TableCell>
                        <Badge className={`${getCurrencyBadgeColor(pin.currency_type)} text-white`}>
                          {pin.currency_type}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono font-bold">
                        {getPinValue(pin.shop_plan_id, pin.currency_type)}
                      </TableCell>
                      <TableCell className="font-mono">{pin.pin_code}</TableCell>
                      <TableCell>
                        {new Date(pin.created_at).toLocaleDateString("pt-BR")}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminPins;
