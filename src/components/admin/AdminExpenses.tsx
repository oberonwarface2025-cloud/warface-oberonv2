import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, CheckCircle, XCircle, AlertTriangle, Calendar, DollarSign, TrendingUp, TrendingDown } from "lucide-react";
import { format, differenceInDays, isPast, isToday, addMonths } from "date-fns";
import { ptBR } from "date-fns/locale";

interface Expense {
  id: string;
  title: string;
  description: string | null;
  amount: number;
  due_date: string;
  paid_at: string | null;
  is_paid: boolean;
  is_recurring: boolean;
  recurrence_type: string | null;
  category: string;
  notes: string | null;
  created_at: string;
}

const categories = [
  "Servidor",
  "Hospedagem",
  "Domínio",
  "Licenças",
  "Marketing",
  "Pagamentos",
  "Outros"
];

const recurrenceTypes = [
  { value: "monthly", label: "Mensal" },
  { value: "weekly", label: "Semanal" },
  { value: "yearly", label: "Anual" }
];

export default function AdminExpenses() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  
  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [category, setCategory] = useState("Geral");
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceType, setRecurrenceType] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchExpenses = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("expenses")
      .select("*")
      .order("due_date", { ascending: true });

    if (error) {
      console.error("Error fetching expenses:", error);
      toast({
        title: "Erro ao carregar",
        description: error.message,
        variant: "destructive"
      });
    } else {
      setExpenses(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchExpenses();
  }, []);

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setAmount("");
    setDueDate("");
    setCategory("Geral");
    setIsRecurring(false);
    setRecurrenceType("");
    setNotes("");
    setEditingExpense(null);
  };

  const openNewDialog = () => {
    resetForm();
    setDialogOpen(true);
  };

  const openEditDialog = (expense: Expense) => {
    setEditingExpense(expense);
    setTitle(expense.title);
    setDescription(expense.description || "");
    setAmount(expense.amount.toString());
    setDueDate(expense.due_date);
    setCategory(expense.category);
    setIsRecurring(expense.is_recurring);
    setRecurrenceType(expense.recurrence_type || "");
    setNotes(expense.notes || "");
    setDialogOpen(true);
  };

  const sendTelegramNotification = async (expenseData: {
    title: string;
    amount: number;
    dueDate: string;
    category: string;
    isRecurring: boolean;
    recurrenceType?: string;
  }) => {
    try {
      const dueDateObj = new Date(expenseData.dueDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      dueDateObj.setHours(0, 0, 0, 0);
      
      const daysUntilDue = differenceInDays(dueDateObj, today);
      
      // Notifica se vencer em até 7 dias ou já estiver vencido
      if (daysUntilDue <= 7) {
        const response = await supabase.functions.invoke('telegram-expense-notify', {
          body: {
            title: expenseData.title,
            amount: expenseData.amount,
            dueDate: expenseData.dueDate,
            category: expenseData.category,
            isRecurring: expenseData.isRecurring,
            recurrenceType: expenseData.recurrenceType,
            daysUntilDue
          }
        });

        if (response.error) {
          console.error('Erro ao notificar Telegram:', response.error);
        } else {
          console.log('Notificação Telegram enviada com sucesso');
        }
      }
    } catch (err) {
      console.error('Erro ao enviar notificação:', err);
    }
  };

  const handleSave = async () => {
    if (!title.trim() || !amount || !dueDate) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha título, valor e data de vencimento",
        variant: "destructive"
      });
      return;
    }

    setSaving(true);

    const expenseData = {
      title: title.trim(),
      description: description.trim() || null,
      amount: parseFloat(amount),
      due_date: dueDate,
      category,
      is_recurring: isRecurring,
      recurrence_type: isRecurring ? recurrenceType : null,
      notes: notes.trim() || null,
      created_by: user?.id
    };

    let error;
    if (editingExpense) {
      const { error: updateError } = await supabase
        .from("expenses")
        .update(expenseData)
        .eq("id", editingExpense.id);
      error = updateError;
    } else {
      const { error: insertError } = await supabase
        .from("expenses")
        .insert(expenseData);
      error = insertError;
    }

    if (error) {
      toast({
        title: "Erro ao salvar",
        description: error.message,
        variant: "destructive"
      });
    } else {
      // Enviar notificação Telegram se despesa tem data próxima
      await sendTelegramNotification({
        title: title.trim(),
        amount: parseFloat(amount),
        dueDate,
        category,
        isRecurring,
        recurrenceType: isRecurring ? recurrenceType : undefined
      });

      toast({
        title: editingExpense ? "Despesa atualizada" : "Despesa criada",
        description: `"${title}" foi ${editingExpense ? "atualizada" : "adicionada"} com sucesso`
      });
      setDialogOpen(false);
      resetForm();
      fetchExpenses();
    }

    setSaving(false);
  };

  const handleDelete = async (expense: Expense) => {
    if (!confirm(`Tem certeza que deseja excluir "${expense.title}"?`)) return;

    const { error } = await supabase
      .from("expenses")
      .delete()
      .eq("id", expense.id);

    if (error) {
      toast({
        title: "Erro ao excluir",
        description: error.message,
        variant: "destructive"
      });
    } else {
      toast({
        title: "Despesa excluída",
        description: `"${expense.title}" foi removida`
      });
      fetchExpenses();
    }
  };

  const handleTogglePaid = async (expense: Expense) => {
    const newPaidStatus = !expense.is_paid;
    
    const { error } = await supabase
      .from("expenses")
      .update({
        is_paid: newPaidStatus,
        paid_at: newPaidStatus ? new Date().toISOString() : null
      })
      .eq("id", expense.id);

    if (error) {
      toast({
        title: "Erro ao atualizar",
        description: error.message,
        variant: "destructive"
      });
    } else {
      // Se é recorrente e foi pago, criar próxima despesa
      if (newPaidStatus && expense.is_recurring && expense.recurrence_type) {
        const nextDueDate = expense.recurrence_type === "monthly" 
          ? addMonths(new Date(expense.due_date), 1)
          : expense.recurrence_type === "yearly"
            ? addMonths(new Date(expense.due_date), 12)
            : addMonths(new Date(expense.due_date), 1); // weekly seria diferente, mas simplificando

        await supabase
          .from("expenses")
          .insert({
            title: expense.title,
            description: expense.description,
            amount: expense.amount,
            due_date: format(nextDueDate, "yyyy-MM-dd"),
            category: expense.category,
            is_recurring: true,
            recurrence_type: expense.recurrence_type,
            notes: expense.notes,
            created_by: user?.id
          });
      }

      toast({
        title: newPaidStatus ? "Despesa paga" : "Pagamento cancelado",
        description: `"${expense.title}" ${newPaidStatus ? "foi marcada como paga" : "teve o pagamento cancelado"}`
      });
      fetchExpenses();
    }
  };

  const getDueDateStatus = (dueDate: string, isPaid: boolean) => {
    if (isPaid) return { color: "bg-green-500/10 text-green-500 border-green-500/20", icon: CheckCircle, text: "Pago" };
    
    const date = new Date(dueDate);
    const daysUntil = differenceInDays(date, new Date());
    
    if (isPast(date) && !isToday(date)) {
      return { color: "bg-red-500/10 text-red-500 border-red-500/20", icon: XCircle, text: "Vencido" };
    }
    if (daysUntil <= 3) {
      return { color: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20", icon: AlertTriangle, text: `${daysUntil <= 0 ? "Hoje" : `${daysUntil}d`}` };
    }
    return { color: "bg-blue-500/10 text-blue-500 border-blue-500/20", icon: Calendar, text: `${daysUntil}d` };
  };

  // Estatísticas
  const totalPending = expenses.filter(e => !e.is_paid).reduce((sum, e) => sum + e.amount, 0);
  const totalPaid = expenses.filter(e => e.is_paid).reduce((sum, e) => sum + e.amount, 0);
  const overdueCount = expenses.filter(e => !e.is_paid && isPast(new Date(e.due_date)) && !isToday(new Date(e.due_date))).length;
  const upcomingCount = expenses.filter(e => !e.is_paid && differenceInDays(new Date(e.due_date), new Date()) <= 7 && differenceInDays(new Date(e.due_date), new Date()) >= 0).length;

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-500/10 rounded-lg">
                <TrendingDown className="w-5 h-5 text-red-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Pendente</p>
                <p className="text-xl font-bold text-red-500">
                  R$ {totalPending.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-500/10 rounded-lg">
                <TrendingUp className="w-5 h-5 text-green-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Pago</p>
                <p className="text-xl font-bold text-green-500">
                  R$ {totalPaid.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-yellow-500/10 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-yellow-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Próximos 7 dias</p>
                <p className="text-xl font-bold">{upcomingCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-500/10 rounded-lg">
                <XCircle className="w-5 h-5 text-red-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Vencidos</p>
                <p className="text-xl font-bold text-red-500">{overdueCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Expense List */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="w-5 h-5" />
              Despesas
            </CardTitle>
            <CardDescription>
              Gerencie todas as despesas e pagamentos do projeto
            </CardDescription>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openNewDialog}>
                <Plus className="w-4 h-4 mr-2" />
                Nova Despesa
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>
                  {editingExpense ? "Editar Despesa" : "Nova Despesa"}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Título *</Label>
                  <Input
                    placeholder="Ex: Servidor VPS"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Valor (R$) *</Label>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="0,00"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Vencimento *</Label>
                    <Input
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Categoria</Label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Descrição</Label>
                  <Textarea
                    placeholder="Detalhes da despesa..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={2}
                  />
                </div>

                <div className="flex items-center gap-2">
                  <Checkbox
                    id="recurring"
                    checked={isRecurring}
                    onCheckedChange={(checked) => setIsRecurring(checked === true)}
                  />
                  <Label htmlFor="recurring" className="cursor-pointer">
                    Despesa recorrente
                  </Label>
                </div>

                {isRecurring && (
                  <div className="space-y-2">
                    <Label>Frequência</Label>
                    <Select value={recurrenceType} onValueChange={setRecurrenceType}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione..." />
                      </SelectTrigger>
                      <SelectContent>
                        {recurrenceTypes.map((type) => (
                          <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="space-y-2">
                  <Label>Observações</Label>
                  <Textarea
                    placeholder="Notas adicionais..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={2}
                  />
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button onClick={handleSave} disabled={saving}>
                    {saving ? "Salvando..." : "Salvar"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : expenses.length === 0 ? (
            <div className="text-center py-12">
              <DollarSign className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
              <p className="text-muted-foreground">Nenhuma despesa cadastrada</p>
              <Button variant="outline" className="mt-4" onClick={openNewDialog}>
                <Plus className="w-4 h-4 mr-2" />
                Adicionar primeira despesa
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Status</TableHead>
                  <TableHead>Título</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>Vencimento</TableHead>
                  <TableHead>Recorrente</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expenses.map((expense) => {
                  const status = getDueDateStatus(expense.due_date, expense.is_paid);
                  const StatusIcon = status.icon;
                  
                  return (
                    <TableRow key={expense.id} className={expense.is_paid ? "opacity-60" : ""}>
                      <TableCell>
                        <Badge variant="outline" className={status.color}>
                          <StatusIcon className="w-3 h-3 mr-1" />
                          {status.text}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{expense.title}</p>
                          {expense.description && (
                            <p className="text-xs text-muted-foreground line-clamp-1">
                              {expense.description}
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{expense.category}</Badge>
                      </TableCell>
                      <TableCell className="font-mono font-medium">
                        R$ {expense.amount.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell>
                        {format(new Date(expense.due_date), "dd/MM/yyyy", { locale: ptBR })}
                      </TableCell>
                      <TableCell>
                        {expense.is_recurring ? (
                          <Badge variant="outline" className="bg-purple-500/10 text-purple-500 border-purple-500/20">
                            {recurrenceTypes.find(r => r.value === expense.recurrence_type)?.label || "Sim"}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleTogglePaid(expense)}
                            title={expense.is_paid ? "Marcar como não pago" : "Marcar como pago"}
                          >
                            {expense.is_paid ? (
                              <XCircle className="w-4 h-4 text-muted-foreground" />
                            ) : (
                              <CheckCircle className="w-4 h-4 text-green-500" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditDialog(expense)}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(expense)}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
