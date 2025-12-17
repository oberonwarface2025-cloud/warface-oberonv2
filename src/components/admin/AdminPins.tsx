import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Key, Plus, Trash2, Package, Wand2, Download } from "lucide-react";
import jsPDF from "jspdf";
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
}

interface CashPin {
  id: string;
  shop_plan_id: string;
  pin_code: string;
  is_used: boolean;
  purchased_by: string | null;
  purchased_at: string | null;
  created_at: string;
}

const AdminPins = () => {
  const [shopPlans, setShopPlans] = useState<ShopPlan[]>([]);
  const [pins, setPins] = useState<CashPin[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<string>("");
  const [newPins, setNewPins] = useState("");
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  
  // Generator state
  const [generatorPlan, setGeneratorPlan] = useState<string>("");
  const [generatorQuantity, setGeneratorQuantity] = useState<string>("10");
  const [generating, setGenerating] = useState(false);
  
  const { toast } = useToast();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const { data: plans, error: plansError } = await supabase
        .from("shop_plans")
        .select("id, name, cash_amount")
        .order("order_index");

      if (plansError) throw plansError;
      setShopPlans(plans || []);

      const { data: pinsData, error: pinsError } = await supabase
        .from("cash_pins")
        .select("*")
        .order("created_at", { ascending: false });

      if (pinsError) throw pinsError;
      setPins(pinsData || []);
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

  // Generate unique PINs that don't exist in the database
  const generateUniquePins = async (quantity: number): Promise<string[]> => {
    const existingPinCodes = new Set(pins.map(p => p.pin_code));
    const newPinCodes: string[] = [];
    let attempts = 0;
    const maxAttempts = quantity * 10; // Prevent infinite loops

    while (newPinCodes.length < quantity && attempts < maxAttempts) {
      const pin = generateRandomPin();
      if (!existingPinCodes.has(pin) && !newPinCodes.includes(pin)) {
        newPinCodes.push(pin);
      }
      attempts++;
    }

    return newPinCodes;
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

    setGenerating(true);
    try {
      const generatedPins = await generateUniquePins(quantity);

      if (generatedPins.length < quantity) {
        toast({
          title: "Aviso",
          description: `Só foi possível gerar ${generatedPins.length} PINs únicos.`,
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

      const pinsToInsert = generatedPins.map((pin_code) => ({
        shop_plan_id: generatorPlan,
        pin_code,
        is_used: false,
      }));

      const { data, error } = await supabase
        .from("cash_pins")
        .insert(pinsToInsert)
        .select();

      if (error) throw error;

      setPins([...(data || []), ...pins]);

      toast({
        title: "Sucesso!",
        description: `${generatedPins.length} PIN(s) gerado(s) automaticamente.`,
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
        description: `${pinCodes.length} PIN(s) adicionado(s).`,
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

  const getPlanName = (planId: string) => {
    const plan = shopPlans.find((p) => p.id === planId);
    return plan ? plan.name : "Desconhecido";
  };

  const getAvailableCount = (planId: string) => {
    return pins.filter((p) => p.shop_plan_id === planId && !p.is_used).length;
  };

  const exportPinsToPDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    let yPosition = 20;
    const lineHeight = 6;
    const marginLeft = 20;
    const columnWidth = 45;

    // Title
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text("Relatório de PINs - Warface Oberon", pageWidth / 2, yPosition, { align: "center" });
    yPosition += 10;

    // Date
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Gerado em: ${new Date().toLocaleString("pt-BR")}`, pageWidth / 2, yPosition, { align: "center" });
    yPosition += 15;

    // Group pins by package
    shopPlans.forEach((plan) => {
      const planPins = pins.filter((p) => p.shop_plan_id === plan.id);
      const availablePins = planPins.filter((p) => !p.is_used);
      const usedPins = planPins.filter((p) => p.is_used);

      if (planPins.length === 0) return;

      // Check if we need a new page
      if (yPosition > 250) {
        doc.addPage();
        yPosition = 20;
      }

      // Package header
      doc.setFillColor(220, 38, 38);
      doc.rect(marginLeft - 5, yPosition - 5, pageWidth - 30, 10, "F");
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(255, 255, 255);
      doc.text(`${plan.name} (${plan.cash_amount} Cash)`, marginLeft, yPosition + 2);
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

        doc.setFontSize(9);
        doc.setFont("courier", "normal");
        
        // Display PINs in columns
        let colIndex = 0;
        availablePins.forEach((pin, index) => {
          if (yPosition > 280) {
            doc.addPage();
            yPosition = 20;
          }
          
          const xPos = marginLeft + (colIndex * columnWidth);
          doc.text(pin.pin_code, xPos, yPosition);
          colIndex++;
          
          if (colIndex >= 4) {
            colIndex = 0;
            yPosition += lineHeight;
          }
        });
        
        if (colIndex !== 0) yPosition += lineHeight;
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

        doc.setFontSize(9);
        doc.setFont("courier", "normal");
        
        let colIndex = 0;
        usedPins.forEach((pin) => {
          if (yPosition > 280) {
            doc.addPage();
            yPosition = 20;
          }
          
          const xPos = marginLeft + (colIndex * columnWidth);
          doc.text(pin.pin_code, xPos, yPosition);
          colIndex++;
          
          if (colIndex >= 4) {
            colIndex = 0;
            yPosition += lineHeight;
          }
        });
        
        if (colIndex !== 0) yPosition += lineHeight;
      }

      yPosition += 15;
    });

    // Save the PDF
    doc.save(`pins-warface-oberon-${new Date().toISOString().split("T")[0]}.pdf`);

    toast({
      title: "PDF Exportado!",
      description: "O relatório de PINs foi baixado com sucesso.",
    });
  };

  if (loading) {
    return <div className="animate-pulse text-center py-8">Carregando...</div>;
  }

  return (
    <div className="space-y-6">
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
                  {shopPlans.map((plan) => (
                    <SelectItem key={plan.id} value={plan.id}>
                      {plan.name} ({plan.cash_amount} Cash)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Quantidade (1-100)</Label>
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
                disabled={generating}
                className="w-full"
              >
                <Wand2 className="w-4 h-4 mr-2" />
                {generating ? "Gerando..." : "Gerar PINs"}
              </Button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Os PINs gerados são únicos e não se repetem com os existentes no sistema.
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
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Selecionar Pacote</Label>
              <Select value={selectedPlan} onValueChange={setSelectedPlan}>
                <SelectTrigger>
                  <SelectValue placeholder="Escolha um pacote" />
                </SelectTrigger>
                <SelectContent>
                  {shopPlans.map((plan) => (
                    <SelectItem key={plan.id} value={plan.id}>
                      {plan.name} ({plan.cash_amount} Cash) - {getAvailableCount(plan.id)} disponíveis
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
              Resumo por Pacote
            </CardTitle>
          </div>
          <Button onClick={exportPinsToPDF} variant="outline" className="gap-2">
            <Download className="w-4 h-4" />
            Exportar PDF
          </Button>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {shopPlans.map((plan) => {
              const total = pins.filter((p) => p.shop_plan_id === plan.id).length;
              const available = getAvailableCount(plan.id);
              const used = total - available;
              
              return (
                <Card key={plan.id} className="bg-muted/50">
                  <CardContent className="pt-4">
                    <h4 className="font-semibold">{plan.name}</h4>
                    <p className="text-sm text-muted-foreground">{plan.cash_amount} Cash</p>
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
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* PINs List */}
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="w-5 h-5" />
            Lista de PINs ({pins.length})
          </CardTitle>
          <CardDescription>
            Todos os PINs cadastrados no sistema
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pacote</TableHead>
                  <TableHead>PIN</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Data de Criação</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pins.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      Nenhum PIN cadastrado
                    </TableCell>
                  </TableRow>
                ) : (
                  pins.slice(0, 50).map((pin) => (
                    <TableRow key={pin.id}>
                      <TableCell>{getPlanName(pin.shop_plan_id)}</TableCell>
                      <TableCell className="font-mono">{pin.pin_code}</TableCell>
                      <TableCell>
                        <Badge variant={pin.is_used ? "secondary" : "default"}>
                          {pin.is_used ? "Usado" : "Disponível"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {new Date(pin.created_at).toLocaleDateString("pt-BR")}
                      </TableCell>
                      <TableCell className="text-right">
                        {!pin.is_used && (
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
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            {pins.length > 50 && (
              <div className="p-4 text-center text-sm text-muted-foreground">
                Mostrando os primeiros 50 de {pins.length} PINs
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminPins;
