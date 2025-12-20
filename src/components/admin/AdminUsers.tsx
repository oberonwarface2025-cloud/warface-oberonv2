import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Users, Search, Shield, User, Trash2, Crown, Ban, CheckCircle, XCircle, DollarSign } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal } from "lucide-react";

interface UserProfile {
  id: string;
  email: string;
  nick: string | null;
  created_at: string;
  role?: string;
  financial_access?: boolean;
  terms_accepted_at?: string | null;
  terms_version?: string | null;
}

const SUPER_ADMIN_EMAIL = "weltomtavares01@gmail.com";

const AdminUsers = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const { toast } = useToast();
  const { user: currentUser, hasFinancialAccess } = useAuth();

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });

      if (profilesError) throw profilesError;

      const { data: roles, error: rolesError } = await supabase
        .from("user_roles")
        .select("user_id, role, financial_access");

      if (rolesError) throw rolesError;

      const usersWithRoles = profiles?.map((profile) => {
        const userRole = roles?.find((r) => r.user_id === profile.id);
        return {
          ...profile,
          role: userRole?.role || "user",
          financial_access: userRole?.financial_access || false,
        };
      });

      setUsers(usersWithRoles || []);
    } catch (error) {
      console.error("Error fetching users:", error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os usuários.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleAdminRole = async (userId: string, currentRole: string) => {
    try {
      const newRole = currentRole === "admin" ? "user" : "admin";

      const { error } = await supabase
        .from("user_roles")
        .update({ role: newRole })
        .eq("user_id", userId);

      if (error) throw error;

      setUsers(
        users.map((user) =>
          user.id === userId ? { ...user, role: newRole } : user
        )
      );

      toast({
        title: "Sucesso!",
        description: `Usuário ${newRole === "admin" ? "promovido a admin" : "rebaixado a usuário comum"}.`,
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível alterar o papel do usuário.",
        variant: "destructive",
      });
    }
  };

  const toggleFinancialAccess = async (userId: string, currentAccess: boolean) => {
    // Only super admin can toggle financial access
    if (currentUser?.email !== SUPER_ADMIN_EMAIL) {
      toast({
        title: "Acesso negado",
        description: "Apenas o administrador principal pode alterar o acesso financeiro.",
        variant: "destructive",
      });
      return;
    }

    try {
      const { error } = await supabase
        .from("user_roles")
        .update({ financial_access: !currentAccess })
        .eq("user_id", userId);

      if (error) throw error;

      setUsers(
        users.map((user) =>
          user.id === userId ? { ...user, financial_access: !currentAccess } : user
        )
      );

      toast({
        title: "Sucesso!",
        description: `Acesso financeiro ${!currentAccess ? "concedido" : "revogado"}.`,
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível alterar o acesso financeiro.",
        variant: "destructive",
      });
    }
  };

  const deleteUser = async (userId: string, userEmail: string) => {
    setActionLoading(userId);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await supabase.functions.invoke('delete-user', {
        body: { userId },
      });

      if (response.error) throw response.error;

      setUsers(users.filter((user) => user.id !== userId));

      toast({
        title: "Conta excluída!",
        description: `A conta de ${userEmail} foi removida permanentemente.`,
      });
    } catch (error: any) {
      toast({
        title: "Erro",
        description: error.message || "Não foi possível excluir a conta.",
        variant: "destructive",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const banUser = async (userId: string, userNick: string | null, userEmail: string) => {
    setActionLoading(userId);
    try {
      const displayName = userNick || userEmail;
      
      const { error } = await supabase.from("bans").insert({
        nick: displayName,
        reason: "BANIMENTO PERMANENTE DO SITE",
        status: "active",
        is_permanent: true,
        expires_at: null,
      });

      if (error) throw error;

      toast({
        title: "Usuário banido!",
        description: `${displayName} foi banido permanentemente do site.`,
      });
    } catch (error: any) {
      toast({
        title: "Erro",
        description: error.message || "Não foi possível banir o usuário.",
        variant: "destructive",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const filteredUsers = users.filter(
    (user) =>
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.nick?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return <div className="animate-pulse text-center py-8">Carregando...</div>;
  }

  return (
    <div className="space-y-6">
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Usuários Cadastrados ({users.length})
          </CardTitle>
          <CardDescription>
            Gerencie todos os usuários registrados no sistema
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Buscar por email ou nick..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          <div className="rounded-md border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nick</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Papel</TableHead>
                  <TableHead>Termos</TableHead>
                  <TableHead>Data de Cadastro</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      Nenhum usuário encontrado
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">
                        {user.nick || (
                          <span className="text-muted-foreground italic">Sem nick</span>
                        )}
                      </TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Badge
                            variant={user.role === "admin" ? "default" : "secondary"}
                            className="gap-1"
                          >
                            {user.role === "admin" ? (
                              <>
                                <Crown className="w-3 h-3" />
                                Admin
                              </>
                            ) : (
                              <>
                                <User className="w-3 h-3" />
                                Usuário
                              </>
                            )}
                          </Badge>
                          {user.role === "admin" && user.financial_access && (
                            <Badge variant="outline" className="gap-1 text-green-600 border-green-600/50 bg-green-500/10">
                              <DollarSign className="w-3 h-3" />
                              Financeiro
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {user.terms_accepted_at ? (
                          <Badge variant="outline" className="gap-1 text-green-600 border-green-600/50 bg-green-500/10">
                            <CheckCircle className="w-3 h-3" />
                            Aceitos
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="gap-1 text-muted-foreground border-muted-foreground/50">
                            <XCircle className="w-3 h-3" />
                            Pendente
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>{formatDate(user.created_at)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {/* Toggle Admin Button */}
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                size="sm"
                                variant={user.role === "admin" ? "outline" : "default"}
                                className="gap-1"
                              >
                                <Shield className="w-3 h-3" />
                                {user.role === "admin" ? "Remover Admin" : "Tornar Admin"}
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  {user.role === "admin"
                                    ? "Remover privilégios de admin?"
                                    : "Promover a administrador?"}
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  {user.role === "admin"
                                    ? `Você está prestes a remover os privilégios de administrador de ${user.nick || user.email}.`
                                    : `Você está prestes a dar privilégios de administrador para ${user.nick || user.email}. Esta pessoa terá acesso total ao painel administrativo.`}
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => toggleAdminRole(user.id, user.role || "user")}
                                >
                                  Confirmar
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>

                          {/* More Actions Dropdown */}
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={actionLoading === user.id}
                              >
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="bg-popover">
                              {/* Toggle Financial Access - Only for Super Admin and only for other admins */}
                              {currentUser?.email === SUPER_ADMIN_EMAIL && user.role === "admin" && user.email !== SUPER_ADMIN_EMAIL && (
                                <>
                                  <DropdownMenuItem
                                    onClick={() => toggleFinancialAccess(user.id, user.financial_access || false)}
                                    className={user.financial_access ? "text-orange-500 cursor-pointer" : "text-green-500 cursor-pointer"}
                                  >
                                    <DollarSign className="w-4 h-4 mr-2" />
                                    {user.financial_access ? "Revogar Acesso Financeiro" : "Conceder Acesso Financeiro"}
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                </>
                              )}

                              {/* Ban User */}
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <DropdownMenuItem
                                    onSelect={(e) => e.preventDefault()}
                                    className="text-orange-500 cursor-pointer"
                                  >
                                    <Ban className="w-4 h-4 mr-2" />
                                    Banir Permanentemente
                                  </DropdownMenuItem>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Banir usuário permanentemente?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Você está prestes a banir <strong>{user.nick || user.email}</strong> permanentemente do site. 
                                      Isso adicionará o usuário à lista de banidos.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction
                                      className="bg-orange-600 hover:bg-orange-700"
                                      onClick={() => banUser(user.id, user.nick, user.email)}
                                    >
                                      Banir
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>

                              {/* Delete Account */}
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <DropdownMenuItem
                                    onSelect={(e) => e.preventDefault()}
                                    className="text-destructive cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4 mr-2" />
                                    Excluir Conta
                                  </DropdownMenuItem>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Excluir conta permanentemente?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      <span className="text-destructive font-semibold">ATENÇÃO: Esta ação é irreversível!</span>
                                      <br /><br />
                                      Você está prestes a excluir permanentemente a conta de <strong>{user.nick || user.email}</strong>. 
                                      Todos os dados do usuário serão removidos.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction
                                      className="bg-destructive hover:bg-destructive/90"
                                      onClick={() => deleteUser(user.id, user.email)}
                                    >
                                      Excluir Permanentemente
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminUsers;