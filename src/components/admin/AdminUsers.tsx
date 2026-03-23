import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Users, Search, Shield, User, Trash2, Crown, Ban, CheckCircle, XCircle, DollarSign, Pencil, Key, MailCheck, LayoutGrid } from "lucide-react";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  raffle_access?: boolean;
  allowed_categories?: string[] | null;
  terms_accepted_at?: string | null;
  terms_version?: string | null;
  email_confirmed?: boolean;
  is_approved?: boolean;
}

const ALL_MENU_ITEMS = [
  // Sistema
  { id: "settings", label: "Configurações", category: "Sistema", requiresFinancial: true },
  { id: "theme", label: "Tema", category: "Sistema", requiresFinancial: true },
  { id: "login-stats", label: "Login Stats", category: "Sistema", requiresFinancial: true },
  { id: "registration-bonus", label: "Bônus Registro", category: "Sistema" },
  { id: "security-bonus", label: "Anti-Multiconta", category: "Sistema", requiresFinancial: true },
  // Financeiro
  { id: "financial", label: "Financeiro", category: "Financeiro", requiresFinancial: true },
  { id: "shop", label: "Loja", category: "Financeiro", requiresFinancial: true },
  { id: "sponsor", label: "Patrocinador", category: "Financeiro", requiresFinancial: true },
  { id: "vip-plan", label: "Plano VIP", category: "Financeiro", requiresFinancial: true },
  { id: "pins", label: "PINs", category: "Financeiro", requiresFinancial: true },
  { id: "history", label: "Histórico", category: "Financeiro", requiresFinancial: true },
  { id: "raffles", label: "Sorteios", category: "Financeiro", requiresRaffle: true },
  { id: "notifications", label: "Notificações", category: "Financeiro", requiresFinancial: true },
  // Despesas
  { id: "expenses", label: "Despesas", category: "Despesas", requiresExpense: true },
  { id: "expense-access", label: "Acesso", category: "Despesas", requiresExpense: true },
  // Usuários
  { id: "users", label: "Usuários", category: "Usuários" },
  { id: "online", label: "Online", category: "Usuários" },
  { id: "bans", label: "Banimentos", category: "Usuários" },
  { id: "staff", label: "Staff", category: "Usuários" },
  // Conteúdo
  { id: "news", label: "Notícias", category: "Conteúdo" },
  { id: "updates", label: "Atualizações", category: "Conteúdo" },
  { id: "downloads", label: "Downloads", category: "Conteúdo" },
  { id: "eula", label: "EULA", category: "Conteúdo" },
  // Comunidade
  { id: "community", label: "Comunidade", category: "Comunidade" },
  { id: "clans", label: "Clãs", category: "Comunidade" },
  // Arsenal
  { id: "weapons", label: "Armas", category: "Arsenal", requiresFinancial: true },
  { id: "featured", label: "Destaques", category: "Arsenal", requiresFinancial: true },
  { id: "weapon-voting", label: "Votação", category: "Arsenal", requiresFinancial: true },
  // Suporte
  { id: "chatbot", label: "Chatbot IA", category: "Suporte", requiresFinancial: true },
  // GM
  { id: "gm-shop", label: "Loja dos GMs", category: "GM", requiresFinancial: true },
  // Serviços
  { id: "migration", label: "Migração", category: "Serviços", requiresFinancial: true },
];

const ALL_MENU_CATEGORIES = [...new Set(ALL_MENU_ITEMS.map(i => i.category))];

const SUPER_ADMIN_EMAIL = "weltomtavares01@gmail.com";
const DEVELOPER_EMAILS = ["weltomtavares01@gmail.com", "warfaceoberon2025@gmail.com"];

const AdminUsers = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [editNickDialog, setEditNickDialog] = useState<{ open: boolean; user: UserProfile | null }>({ open: false, user: null });
  const [changePasswordDialog, setChangePasswordDialog] = useState<{ open: boolean; user: UserProfile | null }>({ open: false, user: null });
  const [categoriesDialog, setCategoriesDialog] = useState<{ open: boolean; user: UserProfile | null }>({ open: false, user: null });
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [newNick, setNewNick] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const { toast } = useToast();
  const { user: currentUser, hasFinancialAccess } = useAuth();

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      // Fetch all profiles with pagination to bypass 1000 row limit
      let allProfiles: any[] = [];
      let from = 0;
      const pageSize = 1000;
      while (true) {
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .order("created_at", { ascending: false })
          .range(from, from + pageSize - 1);
        if (error) throw error;
        if (!data || data.length === 0) break;
        allProfiles = allProfiles.concat(data);
        if (data.length < pageSize) break;
        from += pageSize;
      }

      // Fetch all roles with pagination
      let allRoles: any[] = [];
      from = 0;
      while (true) {
        const { data, error } = await supabase
          .from("user_roles")
          .select("user_id, role, financial_access, raffle_access, allowed_categories")
          .range(from, from + pageSize - 1);
        if (error) throw error;
        if (!data || data.length === 0) break;
        allRoles = allRoles.concat(data);
        if (data.length < pageSize) break;
        from += pageSize;
      }

      const usersWithRoles = allProfiles?.map((profile) => {
        const userRole = allRoles?.find((r) => r.user_id === profile.id);
        return {
          ...profile,
          role: userRole?.role || "user",
          financial_access: userRole?.financial_access || false,
          raffle_access: userRole?.raffle_access || false,
          allowed_categories: (userRole as any)?.allowed_categories || null,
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

  const toggleAdminRole = async (userId: string, currentRole: string, userEmail: string) => {
    // Only the super admin can grant or remove admin roles
    if (currentUser?.email !== SUPER_ADMIN_EMAIL) {
      toast({
        title: "Ação não permitida",
        description: "Apenas o super administrador pode conceder ou remover privilégios de admin.",
        variant: "destructive",
      });
      return;
    }

    // Cannot remove super admin's own role
    if (currentRole === "admin" && userEmail === SUPER_ADMIN_EMAIL) {
      toast({
        title: "Ação não permitida",
        description: "Você não pode remover seu próprio status de admin.",
        variant: "destructive",
      });
      return;
    }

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

  const getEffectiveAccess = (user: UserProfile): string[] => {
    // Compute which items this user can actually access based on their permission flags
    return ALL_MENU_ITEMS
      .filter(item => {
        if ((item as any).requiresFinancial && !user.financial_access) return false;
        if ((item as any).requiresRaffle && !(user.raffle_access || user.financial_access)) return false;
        // expense access we can't check here easily, so include by default
        return true;
      })
      .map(i => i.id);
  };

  const openCategoriesDialog = (user: UserProfile) => {
    setCategoriesDialog({ open: true, user });
    if (user.allowed_categories && user.allowed_categories.length > 0) {
      setSelectedCategories(user.allowed_categories);
    } else {
      // No specific restrictions saved - show effective access based on permission flags
      setSelectedCategories(getEffectiveAccess(user));
    }
  };

  const handleSaveCategories = async () => {
    if (!categoriesDialog.user) return;
    setActionLoading(categoriesDialog.user.id);
    try {
      const valuToSave = selectedCategories.length === 0 || selectedCategories.length === ALL_MENU_ITEMS.length ? null : selectedCategories;
      const { error } = await supabase
        .from("user_roles")
        .update({ allowed_categories: valuToSave } as any)
        .eq("user_id", categoriesDialog.user.id);

      if (error) throw error;

      setUsers(users.map(u =>
        u.id === categoriesDialog.user?.id ? { ...u, allowed_categories: valuToSave } : u
      ));

      toast({
        title: "Sucesso!",
        description: "Categorias atualizadas com sucesso.",
      });
      setCategoriesDialog({ open: false, user: null });
    } catch (error: any) {
      toast({
        title: "Erro",
        description: error.message || "Não foi possível atualizar as categorias.",
        variant: "destructive",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const deleteUser = async (userId: string, userEmail: string) => {
    setActionLoading(userId);
    try {
      // Refresh session before calling edge function
      await supabase.auth.refreshSession();
      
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

  const confirmUserEmail = async (userId: string, userEmail: string) => {
    setActionLoading(userId);
    try {
      const response = await supabase.functions.invoke('confirm-user-email', {
        body: { userId },
      });

      if (response.error) throw response.error;

      setUsers(users.map(u => u.id === userId ? { ...u, email_confirmed: true } : u));

      toast({
        title: "Email confirmado!",
        description: `O email de ${userEmail} foi confirmado manualmente.`,
      });
    } catch (error: any) {
      toast({
        title: "Erro",
        description: error.message || "Não foi possível confirmar o email.",
        variant: "destructive",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const toggleApproval = async (userId: string, currentApproval: boolean, userEmail: string) => {
    setActionLoading(userId);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ is_approved: !currentApproval, updated_at: new Date().toISOString() })
        .eq("id", userId);

      if (error) throw error;

      setUsers(users.map(u => u.id === userId ? { ...u, is_approved: !currentApproval } : u));

      toast({
        title: !currentApproval ? "Conta aprovada!" : "Conta desaprovada!",
        description: `A conta de ${userEmail} foi ${!currentApproval ? "aprovada" : "desaprovada"}.`,
      });
    } catch (error: any) {
      toast({
        title: "Erro",
        description: error.message || "Não foi possível alterar a aprovação.",
        variant: "destructive",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const openEditNickDialog = (user: UserProfile) => {
    setEditNickDialog({ open: true, user });
    setNewNick(user.nick || "");
  };

  const handleUpdateNick = async () => {
    if (!editNickDialog.user) return;
    
    setActionLoading(editNickDialog.user.id);
    try {
      const sanitizedNick = newNick.trim() || null;

      const { data, error } = await supabase
        .from("profiles")
        .update({ nick: sanitizedNick, updated_at: new Date().toISOString() })
        .eq("id", editNickDialog.user.id)
        .select("id")
        .maybeSingle();

      if (error) throw error;
      if (!data) throw new Error("Sem permissão para atualizar este nick.");

      setUsers(users.map(u => 
        u.id === editNickDialog.user?.id ? { ...u, nick: sanitizedNick } : u
      ));

      toast({
        title: "Sucesso!",
        description: "Nick atualizado com sucesso.",
      });
      setEditNickDialog({ open: false, user: null });
    } catch (error: any) {
      toast({
        title: "Erro",
        description: error.message || "Não foi possível atualizar o nick.",
        variant: "destructive",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const openChangePasswordDialog = (user: UserProfile) => {
    setChangePasswordDialog({ open: true, user });
    setNewPassword("");
    setConfirmPassword("");
  };

  const handleChangePassword = async () => {
    if (!changePasswordDialog.user) return;
    
    if (newPassword.length < 6) {
      toast({
        title: "Erro",
        description: "A senha deve ter pelo menos 6 caracteres.",
        variant: "destructive",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      toast({
        title: "Erro",
        description: "As senhas não coincidem.",
        variant: "destructive",
      });
      return;
    }

    setActionLoading(changePasswordDialog.user.id);
    try {
      const response = await supabase.functions.invoke('update-user-password', {
        body: { userId: changePasswordDialog.user.id, newPassword },
      });

      if (response.error) throw response.error;

      toast({
        title: "Sucesso!",
        description: `Senha de ${changePasswordDialog.user.nick || changePasswordDialog.user.email} alterada com sucesso.`,
      });
      setChangePasswordDialog({ open: false, user: null });
      setNewPassword("");
      setConfirmPassword("");
    } catch (error: any) {
      toast({
        title: "Erro",
        description: error.message || "Não foi possível alterar a senha.",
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
                  <TableHead>Status</TableHead>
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
                        <div className="flex items-center gap-2">
                          {user.nick || (
                            <span className="text-muted-foreground italic">Sem nick</span>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => openEditNickDialog(user)}
                          >
                            <Pencil className="w-3 h-3" />
                          </Button>
                        </div>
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
                        {user.is_approved ? (
                          <Badge variant="outline" className="gap-1 text-green-600 border-green-600/50 bg-green-500/10">
                            <CheckCircle className="w-3 h-3" />
                            Aprovado
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="gap-1 text-orange-500 border-orange-500/50 bg-orange-500/10 animate-pulse">
                            <XCircle className="w-3 h-3" />
                            Pendente
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>{formatDate(user.created_at)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {/* Toggle Admin Button - Hide remove option for developers unless they are removing themselves */}
                          {!(user.role === "admin" && DEVELOPER_EMAILS.includes(user.email) && currentUser?.email !== user.email) && (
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
                                    onClick={() => toggleAdminRole(user.id, user.role || "user", user.email)}
                                  >
                                    Confirmar
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          )}
                          {/* Show badge for protected developers */}
                          {user.role === "admin" && DEVELOPER_EMAILS.includes(user.email) && currentUser?.email !== user.email && (
                            <Badge variant="outline" className="gap-1 text-blue-600 border-blue-600/50 bg-blue-500/10">
                              <Crown className="w-3 h-3" />
                              Desenvolvedor
                            </Badge>
                          )}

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

                              {/* Configure Categories - Only for Super Admin and only for other admins */}
                              {currentUser?.email === SUPER_ADMIN_EMAIL && user.role === "admin" && user.email !== SUPER_ADMIN_EMAIL && (
                                <>
                                  <DropdownMenuItem
                                    onClick={() => openCategoriesDialog(user)}
                                    className="cursor-pointer"
                                  >
                                    <LayoutGrid className="w-4 h-4 mr-2" />
                                    Configurar Categorias
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                </>
                              )}

                              {/* Approve/Disapprove User */}
                              <DropdownMenuItem
                                onClick={() => toggleApproval(user.id, user.is_approved || false, user.email)}
                                className={user.is_approved ? "text-orange-500 cursor-pointer" : "text-green-500 cursor-pointer"}
                              >
                                {user.is_approved ? (
                                  <><XCircle className="w-4 h-4 mr-2" /> Desaprovar Conta</>
                                ) : (
                                  <><CheckCircle className="w-4 h-4 mr-2" /> Aprovar Conta</>
                                )}
                              </DropdownMenuItem>

                              {/* Change Password */}
                              <DropdownMenuItem
                                onClick={() => openChangePasswordDialog(user)}
                                className="cursor-pointer"
                              >
                                <Key className="w-4 h-4 mr-2" />
                                Alterar Senha
                              </DropdownMenuItem>
                              
                              <DropdownMenuSeparator />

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

      {/* Edit Nick Dialog */}
      <Dialog open={editNickDialog.open} onOpenChange={(open) => !open && setEditNickDialog({ open: false, user: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Nick</DialogTitle>
            <DialogDescription>
              Altere o nick do usuário {editNickDialog.user?.email}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="nick">Nick</Label>
              <Input
                id="nick"
                value={newNick}
                onChange={(e) => setNewNick(e.target.value)}
                placeholder="Digite o novo nick..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditNickDialog({ open: false, user: null })}>
              Cancelar
            </Button>
            <Button onClick={handleUpdateNick} disabled={actionLoading === editNickDialog.user?.id}>
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Change Password Dialog */}
      <Dialog open={changePasswordDialog.open} onOpenChange={(open) => !open && setChangePasswordDialog({ open: false, user: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Alterar Senha</DialogTitle>
            <DialogDescription>
              Defina uma nova senha para {changePasswordDialog.user?.nick || changePasswordDialog.user?.email}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="newPassword">Nova Senha</Label>
              <Input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Digite a nova senha..."
                minLength={6}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirmar Senha</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirme a nova senha..."
                minLength={6}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setChangePasswordDialog({ open: false, user: null })}>
              Cancelar
            </Button>
            <Button onClick={handleChangePassword} disabled={actionLoading === changePasswordDialog.user?.id}>
              Alterar Senha
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Categories Dialog */}
      <Dialog open={categoriesDialog.open} onOpenChange={(open) => !open && setCategoriesDialog({ open: false, user: null })}>
        <DialogContent className="max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Configurar Permissões</DialogTitle>
            <DialogDescription>
              Selecione as funções que {categoriesDialog.user?.nick || categoriesDialog.user?.email} poderá acessar no painel admin. Deixe vazio para acesso total.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {ALL_MENU_CATEGORIES.map((category) => {
              const items = ALL_MENU_ITEMS.filter(i => i.category === category);
              const allSelected = items.every(i => selectedCategories.includes(i.id));
              const someSelected = items.some(i => selectedCategories.includes(i.id));
              return (
                <div key={category} className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id={`cat-group-${category}`}
                      checked={allSelected}
                      className={someSelected && !allSelected ? "opacity-60" : ""}
                      onCheckedChange={(checked) => {
                        const itemIds = items.map(i => i.id);
                        if (checked) {
                          setSelectedCategories(prev => [...new Set([...prev, ...itemIds])]);
                        } else {
                          setSelectedCategories(prev => prev.filter(id => !itemIds.includes(id)));
                        }
                      }}
                    />
                    <Label htmlFor={`cat-group-${category}`} className="cursor-pointer font-semibold text-sm uppercase tracking-wider text-muted-foreground">
                      {category}
                    </Label>
                  </div>
                  <div className="ml-6 space-y-1">
                    {items.map((item) => (
                      <div key={item.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={`item-${item.id}`}
                          checked={selectedCategories.includes(item.id)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedCategories(prev => [...prev, item.id]);
                            } else {
                              setSelectedCategories(prev => prev.filter(id => id !== item.id));
                            }
                          }}
                        />
                        <Label htmlFor={`item-${item.id}`} className="cursor-pointer text-sm">{item.label}</Label>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
            <div className="pt-2 flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setSelectedCategories(ALL_MENU_ITEMS.map(i => i.id))}>
                Selecionar Todas
              </Button>
              <Button variant="outline" size="sm" onClick={() => setSelectedCategories([])}>
                Limpar (Acesso Total)
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCategoriesDialog({ open: false, user: null })}>
              Cancelar
            </Button>
            <Button onClick={handleSaveCategories} disabled={actionLoading === categoriesDialog.user?.id}>
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminUsers;