import { useState } from "react";
import jsPDF from "jspdf";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { Plus, Trash2, Send, Package, Users, Copy, Download } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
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

const ALLOWED_EMAILS = ["weltomtavares01@gmail.com", "ispro.gds@gmail.com"];
const GENERATOR_EMAIL = "weltomtavares01@gmail.com";

interface GmPackagePin {
  id: string;
  pin_code: string;
  currency_type: string;
  value: number;
  winner_name: string | null;
  sent_at: string | null;
  created_at: string;
  created_by: string | null;
}

const AdminGmPackage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [newCurrencyType, setNewCurrencyType] = useState("CASH");
  const [quantity, setQuantity] = useState(1);
  const [winnerInputs, setWinnerInputs] = useState<Record<string, string>>({});
  const [exportAmount, setExportAmount] = useState(1000);
  const [lastGeneratedCodes, setLastGeneratedCodes] = useState<string[]>([]);

  const generateRandomPin = (): string => {
    // Removed confusing characters: I, L, O, 0, 1
    const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    let pin = "";
    for (let i = 0; i < 9; i++) {
      pin += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return pin;
  };

  const isAllowed = user?.email && ALLOWED_EMAILS.includes(user.email);
  const canGenerate = user?.email === GENERATOR_EMAIL;

  const { data: pins = [], isLoading } = useQuery({
    queryKey: ["gm-package-pins"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("gm_package_pins")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as GmPackagePin[];
    },
    enabled: !!isAllowed,
  });

  const availablePins = pins.filter((p) => !p.sent_at);
  const sentPins = pins.filter((p) => !!p.sent_at);

  // Count winners
  const winnerCounts: Record<string, number> = {};
  sentPins.forEach((p) => {
    const name = p.winner_name || "Desconhecido";
    winnerCounts[name] = (winnerCounts[name] || 0) + 1;
  });
  const sortedWinners = Object.entries(winnerCounts).sort((a, b) => b[1] - a[1]);

  // Check if a PIN code already exists in ANY pin table
  const checkPinExistsInDb = async (pinCode: string): Promise<boolean> => {
    const [cashResult, gmResult, bonusResult] = await Promise.all([
      supabase.from("cash_pins").select("id").eq("pin_code", pinCode).maybeSingle(),
      supabase.from("gm_package_pins").select("id").eq("pin_code", pinCode).maybeSingle(),
      supabase.from("registration_bonus_pins").select("id").eq("pin_code", pinCode).maybeSingle(),
    ]);
    return !!(cashResult.data || gmResult.data || bonusResult.data);
  };

  const generatePins = useMutation({
    mutationFn: async () => {
      const newCodes: string[] = [];
      let attempts = 0;
      while (newCodes.length < quantity && attempts < quantity * 50) {
        const pin = generateRandomPin();
        if (newCodes.includes(pin)) {
          attempts++;
          continue;
        }
        const exists = await checkPinExistsInDb(pin);
        if (!exists) {
          newCodes.push(pin);
        }
        attempts++;
      }
      if (newCodes.length < quantity) {
        throw new Error(`Só foi possível gerar ${newCodes.length} de ${quantity} PINs únicos.`);
      }
      const rows = newCodes.map((code) => ({
        pin_code: code,
        currency_type: newCurrencyType,
        value: exportAmount,
        created_by: user?.id,
      }));
      const { error } = await supabase.from("gm_package_pins").insert(rows);
      if (error) throw error;
      return { count: newCodes.length, codes: newCodes, currency: newCurrencyType };
    },
    onSuccess: ({ count, codes, currency }) => {
      setLastGeneratedCodes(codes);
      queryClient.invalidateQueries({ queryKey: ["gm-package-pins"] });
      toast({ title: `${count} PIN${count > 1 ? "s" : ""} gerado${count > 1 ? "s" : ""}!` });
    },
    onError: (e: any) => toast({ title: "Erro", description: e.message, variant: "destructive" }),
  });

  const assignWinner = useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      const { error } = await supabase
        .from("gm_package_pins")
        .update({ winner_name: name.trim(), sent_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["gm-package-pins"] });
      setWinnerInputs((prev) => {
        const copy = { ...prev };
        delete copy[vars.id];
        return copy;
      });
      toast({ title: "PIN enviado!", description: `Atribuído a ${vars.name}` });
    },
    onError: (e: any) => toast({ title: "Erro", description: e.message, variant: "destructive" }),
  });

  const deletePin = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("gm_package_pins").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["gm-package-pins"] });
      toast({ title: "PIN removido!" });
    },
    onError: (e: any) => toast({ title: "Erro", description: e.message, variant: "destructive" }),
  });

  if (!isAllowed) {
    return (
      <div className="text-center text-muted-foreground py-12">
        Você não tem permissão para acessar esta página.
      </div>
    );
  }

  const copyPin = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({ title: "PIN copiado!" });
  };

  const getCurrencyCode = (type: string): string => {
    switch (type) {
      case 'CASH': return 'cry';
      case 'GP': return 'game';
      case 'CROWN': return 'crown';
      default: return 'cry';
    }
  };

  const exportPins = (pinsToExport: GmPackagePin[], label: string = "Pacote Eddyinho") => {
    const doc = new jsPDF();
    const marginLeft = 10;
    const lineHeight = 7;
    let yPosition = 20;

    doc.setFontSize(14);
    doc.text(`${label} - ${pinsToExport.length} PIN(s)`, marginLeft, yPosition);
    yPosition += 10;
    doc.setFontSize(8);
    doc.text(`Exportado em: ${new Date().toLocaleString("pt-BR")}`, marginLeft, yPosition);
    yPosition += 10;

    doc.setFontSize(9);
    pinsToExport.forEach((pin) => {
      if (yPosition > 280) {
        doc.addPage();
        yPosition = 20;
      }
      const code = getCurrencyCode(pin.currency_type);
      const pinValue = pin.value ?? 5000;
      const command = `/create_pin ${pin.pin_code} 1 /addmoney {0} ${code} ${pinValue}`;
      doc.text(command, marginLeft, yPosition);
      yPosition += lineHeight;
    });

    doc.save(`pacote-eddyinho-${Date.now()}.pdf`);
    toast({ title: `PDF exportado com ${pinsToExport.length} PIN(s)!` });
  };

  return (
    <div className="space-y-6">
      {/* Gerar PINs - apenas para conta principal */}
      {canGenerate ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5" />
              Gerar PINs - Pacote Eddyinho
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-3">
              <div className="w-28">
                <label className="text-sm font-medium mb-1 block">Quantidade</label>
                <Input
                  type="number"
                  min={1}
                  max={100}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                />
              </div>
              <div className="w-32">
                <label className="text-sm font-medium mb-1 block">Moeda</label>
                <Select value={newCurrencyType} onValueChange={setNewCurrencyType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CASH">Cash</SelectItem>
                    <SelectItem value="GP">GP</SelectItem>
                    <SelectItem value="CROWN">Crown</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="w-32">
                <label className="text-sm font-medium mb-1 block">Valor (export)</label>
                <Input
                  type="number"
                  min={1}
                  value={exportAmount}
                  onChange={(e) => setExportAmount(Math.max(1, parseInt(e.target.value) || 1))}
                />
              </div>
              <Button
                onClick={() => generatePins.mutate()}
                disabled={generatePins.isPending}
              >
                <Plus className="w-4 h-4 mr-1" /> Gerar {quantity > 1 ? `${quantity} PINs` : "PIN"}
              </Button>
              {lastGeneratedCodes.length > 0 && (
                <Button
                  variant="outline"
                  onClick={() => {
                    const lastPins = pins.filter((p) => lastGeneratedCodes.includes(p.pin_code));
                    exportPins(lastPins.length > 0 ? lastPins : lastGeneratedCodes.map(code => {
                      const found = pins.find(p => p.pin_code === code);
                      return found || { pin_code: code, currency_type: newCurrencyType } as GmPackagePin;
                    }));
                  }}
                >
                  <Download className="w-4 h-4 mr-1" /> Exportar Últimos ({lastGeneratedCodes.length})
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="py-6">
            <p className="text-muted-foreground text-center">Você tem acesso somente para visualização. A geração de PINs é restrita.</p>
          </CardContent>
        </Card>
      )}

      {/* Tabs */}
      <Tabs defaultValue="available">
        <TabsList>
          <TabsTrigger value="available" className="gap-2">
            <Package className="w-4 h-4" />
            Disponíveis ({availablePins.length})
          </TabsTrigger>
          <TabsTrigger value="sent" className="gap-2">
            <Send className="w-4 h-4" />
            Enviados ({sentPins.length})
          </TabsTrigger>
          <TabsTrigger value="ranking" className="gap-2">
            <Users className="w-4 h-4" />
            Ranking
          </TabsTrigger>
        </TabsList>

        <TabsContent value="available">
          <Card>
            <CardContent className="pt-6">
              {availablePins.length > 0 && (
                <div className="flex items-end gap-3 mb-4">
                  <Button variant="outline" onClick={() => exportPins(availablePins)}>
                    <Download className="w-4 h-4 mr-1" /> Exportar Todos em PDF ({availablePins.length})
                  </Button>
                </div>
              )}
              {isLoading ? (
                <p className="text-muted-foreground text-center py-4">Carregando...</p>
              ) : availablePins.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">Nenhum PIN disponível</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>PIN</TableHead>
                      <TableHead>Moeda</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>Criado em</TableHead>
                      <TableHead>Ganhador</TableHead>
                      <TableHead className="w-24">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {availablePins.map((pin) => (
                      <TableRow key={pin.id}>
                        <TableCell className="font-mono flex items-center gap-2">
                          {pin.pin_code}
                          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => copyPin(pin.pin_code)}>
                            <Copy className="w-3 h-3" />
                          </Button>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{pin.currency_type}</Badge>
                        </TableCell>
                        <TableCell className="font-mono font-bold">
                          {(pin.value ?? 5000).toLocaleString()}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {new Date(pin.created_at).toLocaleDateString("pt-BR")}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Input
                              placeholder="Nome do ganhador"
                              className="h-8 w-40"
                              value={winnerInputs[pin.id] || ""}
                              onChange={(e) =>
                                setWinnerInputs((prev) => ({ ...prev, [pin.id]: e.target.value }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter" && winnerInputs[pin.id]?.trim()) {
                                  assignWinner.mutate({ id: pin.id, name: winnerInputs[pin.id] });
                                }
                              }}
                            />
                            <Button
                              size="sm"
                              variant="default"
                              disabled={!winnerInputs[pin.id]?.trim() || assignWinner.isPending}
                              onClick={() =>
                                assignWinner.mutate({ id: pin.id, name: winnerInputs[pin.id] })
                              }
                            >
                              <Send className="w-3 h-3" />
                            </Button>
                          </div>
                        </TableCell>
                        <TableCell>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive">
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Excluir PIN?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  O PIN {pin.pin_code} será removido permanentemente.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={() => deletePin.mutate(pin.id)}>
                                  Excluir
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sent">
          <Card>
            <CardContent className="pt-6">
              {sentPins.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">Nenhum PIN enviado ainda</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>PIN</TableHead>
                      <TableHead>Moeda</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>Ganhador</TableHead>
                      <TableHead>Enviado em</TableHead>
                      <TableHead className="w-24">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sentPins.map((pin) => (
                      <TableRow key={pin.id}>
                        <TableCell className="font-mono">{pin.pin_code}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{pin.currency_type}</Badge>
                        </TableCell>
                        <TableCell className="font-mono font-bold">
                          {(pin.value ?? 5000).toLocaleString()}
                        </TableCell>
                        <TableCell className="font-medium">{pin.winner_name}</TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {pin.sent_at
                            ? new Date(pin.sent_at).toLocaleDateString("pt-BR", {
                                day: "2-digit",
                                month: "2-digit",
                                year: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : "-"}
                        </TableCell>
                        <TableCell>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive">
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Excluir registro?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  O registro de envio para {pin.winner_name} será removido.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={() => deletePin.mutate(pin.id)}>
                                  Excluir
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ranking">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Ranking de Bonificações</CardTitle>
            </CardHeader>
            <CardContent>
              {sortedWinners.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">Nenhum envio registrado</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-16">#</TableHead>
                      <TableHead>Jogador</TableHead>
                      <TableHead className="text-right">PINs recebidos</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedWinners.map(([name, count], i) => (
                      <TableRow key={name}>
                        <TableCell className="font-bold">{i + 1}</TableCell>
                        <TableCell className="font-medium">{name}</TableCell>
                        <TableCell className="text-right">
                          <Badge>{count}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminGmPackage;
