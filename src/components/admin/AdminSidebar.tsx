import { cn } from "@/lib/utils";
import {
  Download,
  Newspaper,
  RefreshCw,
  Users,
  Palette,
  Ban,
  LogIn,
  ShoppingCart,
  FileText,
  Settings,
  UserCog,
  Key,
  History,
  Trophy,
  Crown,
  Shield,
  BarChart3,
  Sword,
  Gift,
  Wifi,
  Sparkles,
  Star,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  X,
  Bell,
  Vote,
  ClipboardList,
  Wallet,
  UserCheck,
  Bot,
  PartyPopper,
  ShieldAlert,
  ArrowRightLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

interface MenuItem {
  id: string;
  label: string;
  icon: React.ElementType;
  category: string;
  requiresFinancial?: boolean;
  requiresExpenseAccess?: boolean;
  requiresRaffleAccess?: boolean;
}

const menuItems: MenuItem[] = [
  // Sistema
  { id: "settings", label: "Configurações", icon: Settings, category: "Sistema", requiresFinancial: true },
  { id: "theme", label: "Tema", icon: Palette, category: "Sistema", requiresFinancial: true },
  { id: "login-stats", label: "Login Stats", icon: LogIn, category: "Sistema", requiresFinancial: true },
  { id: "registration-bonus", label: "Bônus Registro", icon: PartyPopper, category: "Sistema" },
  { id: "security-bonus", label: "Anti-Multiconta", icon: ShieldAlert, category: "Sistema", requiresFinancial: true },
  
  // Financeiro
  { id: "financial", label: "Financeiro", icon: BarChart3, category: "Financeiro", requiresFinancial: true },
  { id: "shop", label: "Loja", icon: ShoppingCart, category: "Financeiro", requiresFinancial: true },
  { id: "sponsor", label: "Patrocinador", icon: Crown, category: "Financeiro", requiresFinancial: true },
  { id: "vip-plan", label: "Plano VIP", icon: Star, category: "Financeiro", requiresFinancial: true },
  { id: "pins", label: "PINs", icon: Key, category: "Financeiro", requiresFinancial: true },
  { id: "history", label: "Histórico", icon: History, category: "Financeiro", requiresFinancial: true },
  { id: "raffles", label: "Sorteios", icon: Gift, category: "Financeiro", requiresRaffleAccess: true },
  { id: "notifications", label: "Notificações", icon: Bell, category: "Financeiro", requiresFinancial: true },
  
  // Despesas (requer expense_access)
  { id: "expenses", label: "Despesas", icon: Wallet, category: "Despesas", requiresExpenseAccess: true },
  { id: "expense-access", label: "Acesso", icon: UserCheck, category: "Despesas", requiresExpenseAccess: true },
  
  // Usuários
  { id: "users", label: "Usuários", icon: UserCog, category: "Usuários" },
  { id: "online", label: "Online", icon: Wifi, category: "Usuários" },
  { id: "bans", label: "Banimentos", icon: Ban, category: "Usuários" },
  { id: "staff", label: "Staff", icon: Shield, category: "Usuários" },
  
  // Conteúdo
  { id: "news", label: "Notícias", icon: Newspaper, category: "Conteúdo" },
  { id: "updates", label: "Atualizações", icon: RefreshCw, category: "Conteúdo" },
  { id: "downloads", label: "Downloads", icon: Download, category: "Conteúdo" },
  { id: "eula", label: "EULA", icon: FileText, category: "Conteúdo" },
  
  // Comunidade
  { id: "community", label: "Comunidade", icon: Users, category: "Comunidade" },
  { id: "clans", label: "Clãs", icon: Trophy, category: "Comunidade" },
  
  // Armas
  { id: "weapons", label: "Armas", icon: Sword, category: "Arsenal", requiresFinancial: true },
  { id: "featured", label: "Destaques", icon: Sparkles, category: "Arsenal", requiresFinancial: true },
  { id: "weapon-voting", label: "Votação", icon: Vote, category: "Arsenal", requiresFinancial: true },
  
  // Suporte
  { id: "chatbot", label: "Chatbot IA", icon: Bot, category: "Suporte", requiresFinancial: true },
  
  // GM
  { id: "gm-shop", label: "Loja dos GMs", icon: ShoppingCart, category: "GM", requiresFinancial: true },
  { id: "gm-package", label: "Pacote Eddyinho", icon: Gift, category: "GM", requiresFinancial: true },
  
  // Migração
  { id: "migration", label: "Migração", icon: ArrowRightLeft, category: "Serviços", requiresFinancial: true },
];

interface AdminSidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  hasFinancialAccess: boolean;
  hasRaffleAccess: boolean;
  hasExpenseAccess: boolean;
  allowedCategories: string[] | null;
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
  isMobile?: boolean;
  onClose?: () => void;
}

export function AdminSidebar({
  activeTab,
  onTabChange,
  hasFinancialAccess,
  hasRaffleAccess,
  hasExpenseAccess,
  allowedCategories,
  collapsed,
  onCollapsedChange,
  isMobile = false,
  onClose,
}: AdminSidebarProps) {
  const filteredItems = menuItems.filter(
    (item) => {
      if (item.requiresFinancial && !hasFinancialAccess) return false;
      if (item.requiresRaffleAccess && !hasRaffleAccess) return false;
      if (item.requiresExpenseAccess && !hasExpenseAccess) return false;
      // If allowedCategories is set (not null), it stores allowed item IDs
      if (allowedCategories && allowedCategories.length > 0 && !allowedCategories.includes(item.id)) return false;
      return true;
    }
  );

  const categories = [...new Set(filteredItems.map((item) => item.category))];

  return (
    <aside
      className={cn(
        "bg-card/95 backdrop-blur-sm border-l border-border/50 transition-all duration-300 z-40 flex flex-col overflow-hidden",
        isMobile 
          ? "h-full w-64" 
          : "fixed right-0 top-16 h-[calc(100vh-4rem)]",
        !isMobile && (collapsed ? "w-16" : "w-64")
      )}
    >
      {/* Header */}
      <div className="p-4 border-b border-border/50 flex items-center justify-between">
        {(!collapsed || isMobile) && (
          <div className="flex items-center gap-2">
            <LayoutDashboard className="w-5 h-5 text-primary" />
            <span className="font-semibold text-sm">Painel Admin</span>
          </div>
        )}
        {isMobile ? (
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8"
          >
            <X className="w-4 h-4" />
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onCollapsedChange(!collapsed)}
            className={cn("h-8 w-8", collapsed && "mx-auto")}
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </Button>
        )}
      </div>

      {/* Menu */}
      <ScrollArea className="flex-1 py-4">
        <div className="space-y-6 px-3">
          {categories.map((category) => {
            const categoryItems = filteredItems.filter(
              (item) => item.category === category
            );

            return (
              <div key={category}>
                {!collapsed && (
                  <h3 className="px-3 mb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    {category}
                  </h3>
                )}
                <div className="space-y-1">
                  {categoryItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;

                    return (
                      <Button
                        key={item.id}
                        variant={isActive ? "secondary" : "ghost"}
                        className={cn(
                          "w-full justify-start gap-3 h-10 transition-all",
                          collapsed && "justify-center px-2",
                          isActive && "bg-primary/10 text-primary border-l-2 border-primary rounded-l-none"
                        )}
                        onClick={() => onTabChange(item.id)}
                        title={collapsed ? item.label : undefined}
                      >
                        <Icon className={cn("w-4 h-4 shrink-0", isActive && "text-primary")} />
                        {!collapsed && (
                          <span className="truncate">{item.label}</span>
                        )}
                      </Button>
                    );
                  })}
                </div>
                {category !== categories[categories.length - 1] && !collapsed && (
                  <Separator className="mt-4" />
                )}
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </aside>
  );
}
