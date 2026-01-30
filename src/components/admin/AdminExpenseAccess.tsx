import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { UserPlus, Trash2, Shield, Users } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface ExpenseAccessUser {
  id: string;
  user_id: string;
  granted_at: string;
  granted_by: string | null;
  user_email?: string;
  granter_email?: string;
}

export default function AdminExpenseAccess() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [accessList, setAccessList] = useState<ExpenseAccessUser[]>([]);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  const fetchAccess = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("expense_access")
      .select("*")
      .order("granted_at", { ascending: false });

    if (error) {
      console.error("Error fetching access:", error);
      setAccessList([]);
    } else {
      // Buscar emails dos usuários
      const userIds = [...new Set([
        ...data.map(a => a.user_id),
        ...data.filter(a => a.granted_by).map(a => a.granted_by!)
      ])];

      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, email")
        .in("id", userIds);

      const emailMap = new Map(profiles?.map(p => [p.id, p.email]) || []);

      setAccessList(data.map(a => ({
        ...a,
        user_email: emailMap.get(a.user_id) || "Email não encontrado",
        granter_email: a.granted_by ? emailMap.get(a.granted_by) : undefined
      })));
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchAccess();
  }, []);

  const handleAddAccess = async () => {
    if (!email.trim()) {
      toast({
        title: "Email obrigatório",
        description: "Digite um email válido",
        variant: "destructive"
      });
      return;
    }

    setAdding(true);

    // Buscar usuário pelo email
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id")
      .eq("email", email.trim().toLowerCase())
      .maybeSingle();

    if (profileError || !profile) {
      toast({
        title: "Usuário não encontrado",
        description: "Nenhum usuário cadastrado com esse email",
        variant: "destructive"
      });
      setAdding(false);
      return;
    }

    // Verificar se já tem acesso
    const { data: existing } = await supabase
      .from("expense_access")
      .select("id")
      .eq("user_id", profile.id)
      .maybeSingle();

    if (existing) {
      toast({
        title: "Acesso já concedido",
        description: "Este usuário já possui acesso às despesas",
        variant: "destructive"
      });
      setAdding(false);
      return;
    }

    // Adicionar acesso
    const { error } = await supabase
      .from("expense_access")
      .insert({
        user_id: profile.id,
        granted_by: user?.id
      });

    if (error) {
      toast({
        title: "Erro ao adicionar",
        description: error.message,
        variant: "destructive"
      });
    } else {
      toast({
        title: "Acesso concedido",
        description: `${email} agora tem acesso às despesas`
      });
      setEmail("");
      fetchAccess();
    }

    setAdding(false);
  };

  const handleRemoveAccess = async (accessId: string, userEmail: string) => {
    const { error } = await supabase
      .from("expense_access")
      .delete()
      .eq("id", accessId);

    if (error) {
      toast({
        title: "Erro ao remover",
        description: error.message,
        variant: "destructive"
      });
    } else {
      toast({
        title: "Acesso removido",
        description: `${userEmail} não tem mais acesso às despesas`
      });
      fetchAccess();
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserPlus className="w-5 h-5" />
            Adicionar Acesso
          </CardTitle>
          <CardDescription>
            Adicione usuários que poderão visualizar e gerenciar as despesas
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Input
              type="email"
              placeholder="Email do usuário"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="flex-1"
            />
            <Button onClick={handleAddAccess} disabled={adding}>
              {adding ? "Adicionando..." : "Adicionar"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Usuários com Acesso ({accessList.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : accessList.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              Nenhum usuário com acesso ainda
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Concedido por</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead className="w-[100px]">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {accessList.map((access) => (
                  <TableRow key={access.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {access.user_email}
                        {access.user_id === user?.id && (
                          <Badge variant="secondary" className="text-xs">
                            <Shield className="w-3 h-3 mr-1" />
                            Você
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {access.granter_email || "-"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(access.granted_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemoveAccess(access.id, access.user_email || "")}
                        disabled={access.user_id === user?.id}
                        title={access.user_id === user?.id ? "Você não pode remover seu próprio acesso" : "Remover acesso"}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
