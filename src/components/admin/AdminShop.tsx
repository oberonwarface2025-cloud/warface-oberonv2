import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, Plus, Pencil, Trash2, Coins } from "lucide-react";
import { toast } from "sonner";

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
}

const AdminShop = () => {
  const [plans, setPlans] = useState<ShopPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<ShopPlan | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    cash_amount: "",
    crown_amount: "",
    gp_amount: "",
    price: "",
    description: "",
    is_active: true,
    order_index: "0",
  });

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      const { data, error } = await supabase
        .from("shop_plans")
        .select("*")
        .order("order_index", { ascending: true });

      if (error) throw error;
      setPlans(data || []);
    } catch (error) {
      console.error("Error fetching plans:", error);
      toast.error("Erro ao carregar planos");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.cash_amount || !formData.price) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }

    try {
      const planData = {
        name: formData.name,
        cash_amount: parseInt(formData.cash_amount),
        crown_amount: parseInt(formData.crown_amount) || 0,
        gp_amount: parseInt(formData.gp_amount) || 0,
        price: parseFloat(formData.price),
        description: formData.description || null,
        is_active: formData.is_active,
        order_index: parseInt(formData.order_index) || 0,
      };

      if (editingPlan) {
        const { error } = await supabase
          .from("shop_plans")
          .update({ ...planData, updated_at: new Date().toISOString() })
          .eq("id", editingPlan.id);

        if (error) throw error;
        toast.success("Plano atualizado com sucesso!");
      } else {
        const { error } = await supabase.from("shop_plans").insert(planData);
        if (error) throw error;
        toast.success("Plano criado com sucesso!");
      }

      setIsDialogOpen(false);
      resetForm();
      fetchPlans();
    } catch (error) {
      console.error("Error saving plan:", error);
      toast.error("Erro ao salvar plano");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza que deseja remover este plano?")) return;

    try {
      const { error } = await supabase.from("shop_plans").delete().eq("id", id);
      if (error) throw error;
      toast.success("Plano removido com sucesso!");
      fetchPlans();
    } catch (error) {
      console.error("Error deleting plan:", error);
      toast.error("Erro ao remover plano");
    }
  };

  const handleEdit = (plan: ShopPlan) => {
    setEditingPlan(plan);
    setFormData({
      name: plan.name,
      cash_amount: plan.cash_amount.toString(),
      crown_amount: plan.crown_amount.toString(),
      gp_amount: plan.gp_amount.toString(),
      price: plan.price.toString(),
      description: plan.description || "",
      is_active: plan.is_active,
      order_index: plan.order_index.toString(),
    });
    setIsDialogOpen(true);
  };

  const toggleActive = async (plan: ShopPlan) => {
    try {
      const { error } = await supabase
        .from("shop_plans")
        .update({ is_active: !plan.is_active, updated_at: new Date().toISOString() })
        .eq("id", plan.id);

      if (error) throw error;
      toast.success(`Plano ${!plan.is_active ? "ativado" : "desativado"}!`);
      fetchPlans();
    } catch (error) {
      console.error("Error toggling plan:", error);
      toast.error("Erro ao atualizar plano");
    }
  };

  const resetForm = () => {
    setEditingPlan(null);
    setFormData({
      name: "",
      cash_amount: "",
      crown_amount: "",
      gp_amount: "",
      price: "",
      description: "",
      is_active: true,
      order_index: "0",
    });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-primary" />
              <CardTitle>Gerenciar Loja</CardTitle>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={(open) => {
              setIsDialogOpen(open);
              if (!open) resetForm();
            }}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="w-4 h-4" />
                  Novo Plano
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>
                    {editingPlan ? "Editar Plano" : "Novo Plano de Cash"}
                  </DialogTitle>
                  <DialogDescription>
                    {editingPlan
                      ? "Atualize as informações do plano."
                      : "Crie um novo plano de cash para a loja."}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="name">Nome do Plano *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      placeholder="Ex: Pacote Iniciante"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="cash_amount">Quantidade de Cash *</Label>
                      <Input
                        id="cash_amount"
                        type="number"
                        value={formData.cash_amount}
                        onChange={(e) =>
                          setFormData({ ...formData, cash_amount: e.target.value })
                        }
                        placeholder="1000"
                      />
                    </div>
                    <div>
                      <Label htmlFor="price">Preço (R$) *</Label>
                      <Input
                        id="price"
                        type="number"
                        step="0.01"
                        value={formData.price}
                        onChange={(e) =>
                          setFormData({ ...formData, price: e.target.value })
                        }
                        placeholder="9.90"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="crown_amount">Quantidade de Crown</Label>
                      <Input
                        id="crown_amount"
                        type="number"
                        value={formData.crown_amount}
                        onChange={(e) =>
                          setFormData({ ...formData, crown_amount: e.target.value })
                        }
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <Label htmlFor="gp_amount">Quantidade de GP</Label>
                      <Input
                        id="gp_amount"
                        type="number"
                        value={formData.gp_amount}
                        onChange={(e) =>
                          setFormData({ ...formData, gp_amount: e.target.value })
                        }
                        placeholder="0"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="description">Descrição</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) =>
                        setFormData({ ...formData, description: e.target.value })
                      }
                      placeholder="Descrição do plano..."
                      rows={2}
                    />
                  </div>
                  <div>
                    <Label htmlFor="order_index">Ordem de Exibição</Label>
                    <Input
                      id="order_index"
                      type="number"
                      value={formData.order_index}
                      onChange={(e) =>
                        setFormData({ ...formData, order_index: e.target.value })
                      }
                      placeholder="0"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      id="is_active"
                      checked={formData.is_active}
                      onCheckedChange={(checked) =>
                        setFormData({ ...formData, is_active: checked })
                      }
                    />
                    <Label htmlFor="is_active">Plano Ativo</Label>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button onClick={handleSubmit}>
                    {editingPlan ? "Salvar" : "Criar Plano"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
          <CardDescription>
            Gerencie os planos de cash disponíveis na loja.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Carregando...
            </div>
          ) : plans.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Nenhum plano cadastrado
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>Cash</TableHead>
                    <TableHead>Crown</TableHead>
                    <TableHead>GP</TableHead>
                    <TableHead>Preço</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Ordem</TableHead>
                    <TableHead className="w-[120px]">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {plans.map((plan) => (
                    <TableRow key={plan.id}>
                      <TableCell className="font-medium">{plan.name}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Coins className="w-4 h-4 text-green-500" />
                          {plan.cash_amount.toLocaleString()}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Coins className="w-4 h-4 text-purple-500" />
                          {plan.crown_amount.toLocaleString()}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Coins className="w-4 h-4 text-yellow-500" />
                          {plan.gp_amount.toLocaleString()}
                        </div>
                      </TableCell>
                      <TableCell>R$ {Number(plan.price).toFixed(2)}</TableCell>
                      <TableCell>
                        <Badge variant={plan.is_active ? "default" : "secondary"}>
                          {plan.is_active ? "Ativo" : "Inativo"}
                        </Badge>
                      </TableCell>
                      <TableCell>{plan.order_index}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => toggleActive(plan)}
                            title={plan.is_active ? "Desativar" : "Ativar"}
                          >
                            <Switch checked={plan.is_active} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(plan)}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(plan.id)}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminShop;
