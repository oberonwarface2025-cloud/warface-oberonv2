import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useExpenseAccess } from "@/hooks/useExpenseAccess";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Menu } from "lucide-react";
import { cn } from "@/lib/utils";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import AdminDownloads from "@/components/admin/AdminDownloads";
import AdminNews from "@/components/admin/AdminNews";
import AdminUpdates from "@/components/admin/AdminUpdates";
import AdminCommunity from "@/components/admin/AdminCommunity";
import AdminTheme from "@/components/admin/AdminTheme";
import AdminLoginStats from "@/components/admin/AdminLoginStats";
import AdminBans from "@/components/admin/AdminBans";

import AdminShop from "@/components/admin/AdminShop";
import AdminEula from "@/components/admin/AdminEula";
import AdminSettings from "@/components/admin/AdminSettings";
import AdminUsers from "@/components/admin/AdminUsers";
import AdminPins from "@/components/admin/AdminPins";
import { AdminHistory } from "@/components/admin/AdminHistory";
import { AdminFinancial } from "@/components/admin/AdminFinancial";
import AdminClans from "@/components/admin/AdminClans";
import AdminStaff from "@/components/admin/AdminStaff";
import AdminWeapons from "@/components/admin/AdminWeapons";
import AdminRaffles from "@/components/admin/AdminRaffles";
import AdminOnlineUsers from "@/components/admin/AdminOnlineUsers";
import AdminFeaturedWeapons from "@/components/admin/AdminFeaturedWeapons";
import AdminNotificationLogs from "@/components/admin/AdminNotificationLogs";
import AdminWeaponVoting from "@/components/admin/AdminWeaponVoting";
import AdminExpenses from "@/components/admin/AdminExpenses";
import AdminExpenseAccess from "@/components/admin/AdminExpenseAccess";
import AdminSponsor from "@/components/admin/AdminSponsor";
import AdminVipPlan from "@/components/admin/AdminVipPlan";
import AdminChatbot from "@/components/admin/AdminChatbot";
import AdminRegistrationBonus from "@/components/admin/AdminRegistrationBonus";
import AdminSecurityBonus from "@/components/admin/AdminSecurityBonus";
import AdminGmShop from "@/components/admin/AdminGmShop";
import AdminMigration from "@/components/admin/AdminMigration";
import AdminGmPackage from "@/components/admin/AdminGmPackage";

const tabTitles: Record<string, { title: string; description: string }> = {
  settings: { title: "Configurações", description: "Configurações gerais do sistema" },
  theme: { title: "Tema", description: "Personalize a aparência do site" },
  "login-stats": { title: "Estatísticas do Login", description: "Configure as estatísticas da página de login" },
  financial: { title: "Financeiro", description: "Relatórios e métricas financeiras" },
  shop: { title: "Loja", description: "Gerencie planos e produtos" },
  sponsor: { title: "Patrocinador", description: "Configure o plano de assinatura mensal" },
  "vip-plan": { title: "Plano VIP", description: "Configure o plano VIP lite mensal" },
  pins: { title: "PINs de Cash", description: "Gerencie códigos de ativação" },
  history: { title: "Histórico", description: "Histórico de transações e atividades" },
  raffles: { title: "Sorteios", description: "Gerencie sorteios e prêmios" },
  notifications: { title: "Notificações", description: "Logs de notificações do Telegram" },
  expenses: { title: "Despesas", description: "Controle de despesas e pagamentos do projeto" },
  "expense-access": { title: "Acesso Despesas", description: "Gerencie quem pode ver as despesas" },
  users: { title: "Usuários", description: "Gerencie contas de usuários" },
  online: { title: "Usuários Online", description: "Monitore usuários conectados" },
  bans: { title: "Banimentos", description: "Gerencie banimentos e histórico de jogadores" },
  staff: { title: "Equipe", description: "Gerencie membros da equipe" },
  news: { title: "Notícias", description: "Publique e edite notícias" },
  updates: { title: "Atualizações", description: "Gerencie changelogs e updates" },
  downloads: { title: "Downloads", description: "Gerencie arquivos para download" },
  eula: { title: "EULA", description: "Edite termos de uso" },
  community: { title: "Comunidade", description: "Links e recursos da comunidade" },
  clans: { title: "Clãs", description: "Gerencie ranking de clãs" },
  weapons: { title: "Armas", description: "Catálogo completo de armas" },
  featured: { title: "Destaques", description: "Armas em destaque na home" },
  "weapon-voting": { title: "Votação de Armas", description: "Gerenciar votações de novas armas" },
  chatbot: { title: "Chatbot IA", description: "Configure o assistente virtual de suporte" },
  "security-bonus": { title: "Segurança Anti-Multiconta", description: "Controle de IP e dispositivo para bonificação" },
  "gm-shop": { title: "Loja dos GMs", description: "Teste compras sem precisar pagar" },
  migration: { title: "Migração de Contas", description: "Configure preços e gerencie pedidos de migração" },
  "gm-package": { title: "Pacote Eddyinho", description: "Gerencie PINs do pacote exclusivo do GM EDDY" },
  
};

const Admin = () => {
  const { isAdmin, hasFinancialAccess, hasRaffleAccess, allowedCategories, loading } = useAuth();
  const { hasExpenseAccess } = useExpenseAccess();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("settings");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    if (!loading && !isAdmin) {
      navigate("/");
    }
    // Set default tab to the first allowed tab for the admin
    if (!loading && isAdmin) {
      const allMenuItems = [
        { id: "settings", requiresFinancial: true, requiresExpenseAccess: false, requiresRaffleAccess: false },
        { id: "registration-bonus", requiresFinancial: false, requiresExpenseAccess: false, requiresRaffleAccess: false },
        { id: "users", requiresFinancial: false, requiresExpenseAccess: false, requiresRaffleAccess: false },
        { id: "online", requiresFinancial: false, requiresExpenseAccess: false, requiresRaffleAccess: false },
        { id: "bans", requiresFinancial: false, requiresExpenseAccess: false, requiresRaffleAccess: false },
        { id: "news", requiresFinancial: false, requiresExpenseAccess: false, requiresRaffleAccess: false },
        { id: "raffles", requiresFinancial: false, requiresExpenseAccess: false, requiresRaffleAccess: true },
        { id: "expenses", requiresFinancial: false, requiresExpenseAccess: true, requiresRaffleAccess: false },
      ];
      
      const firstAllowed = allMenuItems.find(item => {
        if (item.requiresFinancial && !hasFinancialAccess) return false;
        if (item.requiresRaffleAccess && !hasRaffleAccess) return false;
        if (item.requiresExpenseAccess && !hasExpenseAccess) return false;
        if (allowedCategories && allowedCategories.length > 0 && !allowedCategories.includes(item.id)) return false;
        return true;
      });
      
      if (firstAllowed) {
        setActiveTab(firstAllowed.id);
      }
    }
  }, [isAdmin, hasFinancialAccess, hasRaffleAccess, hasExpenseAccess, allowedCategories, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-muted-foreground">Carregando painel...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  const currentTab = tabTitles[activeTab] || { title: "Admin", description: "" };

  const renderContent = () => {
    // Financial-only tabs
    const financialTabs = ["settings", "theme", "login-stats", "security-bonus", "financial", "shop", "sponsor", "vip-plan", "pins", "history", "notifications", "weapons", "featured", "weapon-voting", "chatbot", "gm-shop", "migration"];
    if (financialTabs.includes(activeTab) && !hasFinancialAccess) {
      return <div className="text-center text-muted-foreground py-12">Sem permissão para acessar esta seção.</div>;
    }

    switch (activeTab) {
      case "settings":
        return <AdminSettings />;
      case "theme":
        return <AdminTheme />;
      case "login-stats":
        return <AdminLoginStats />;
      case "registration-bonus":
        return <AdminRegistrationBonus />;
      case "security-bonus":
        return <AdminSecurityBonus />;
      case "financial":
        return <AdminFinancial />;
      case "shop":
        return <AdminShop />;
      case "sponsor":
        return <AdminSponsor />;
      case "vip-plan":
        return <AdminVipPlan />;
      case "pins":
        return <AdminPins />;
      case "history":
        return <AdminHistory />;
      case "raffles":
        return hasRaffleAccess ? <AdminRaffles /> : null;
      case "notifications":
        return <AdminNotificationLogs />;
      case "expenses":
        return hasExpenseAccess ? <AdminExpenses /> : null;
      case "expense-access":
        return hasExpenseAccess ? <AdminExpenseAccess /> : null;
      case "users":
        return <AdminUsers />;
      case "online":
        return <AdminOnlineUsers />;
      case "bans":
        return <AdminBans />;
      case "staff":
        return <AdminStaff />;
      case "news":
        return <AdminNews />;
      case "updates":
        return <AdminUpdates />;
      case "downloads":
        return <AdminDownloads />;
      case "eula":
        return <AdminEula />;
      case "community":
        return <AdminCommunity />;
      case "clans":
        return <AdminClans />;
      case "weapons":
        return <AdminWeapons />;
      case "featured":
        return <AdminFeaturedWeapons />;
      case "weapon-voting":
        return <AdminWeaponVoting />;
      case "chatbot":
        return <AdminChatbot />;
      case "gm-shop":
        return <AdminGmShop />;
      case "migration":
        return <AdminMigration />;
      case "gm-package":
        return <AdminGmPackage />;
      default:
        return <AdminSettings />;
    }
  };

  return (
    <div className="h-screen overflow-hidden bg-background pt-16">
      {/* Mobile Sidebar Overlay */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Sidebar - Desktop */}
      <div className="hidden lg:block">
        <AdminSidebar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          hasFinancialAccess={hasFinancialAccess}
          hasRaffleAccess={hasRaffleAccess}
          hasExpenseAccess={hasExpenseAccess}
          allowedCategories={allowedCategories}
          collapsed={sidebarCollapsed}
          onCollapsedChange={setSidebarCollapsed}
        />
      </div>

      {/* Sidebar - Mobile */}
      <div
        className={cn(
          "lg:hidden fixed top-16 bottom-0 right-0 z-40 transition-transform duration-300",
          mobileSidebarOpen ? "translate-x-0" : "translate-x-full"
        )}
      >
        <AdminSidebar
          activeTab={activeTab}
          onTabChange={(tab) => {
            setActiveTab(tab);
            setMobileSidebarOpen(false);
          }}
          hasFinancialAccess={hasFinancialAccess}
          hasRaffleAccess={hasRaffleAccess}
          hasExpenseAccess={hasExpenseAccess}
          allowedCategories={allowedCategories}
          collapsed={false}
          onCollapsedChange={() => {}}
          isMobile={true}
          onClose={() => setMobileSidebarOpen(false)}
        />
      </div>

      {/* Main Content */}
      <main
        className={cn(
          "h-[calc(100vh-4rem)] flex flex-col transition-all duration-300",
          sidebarCollapsed ? "lg:mr-16" : "lg:mr-64"
        )}
      >
        {/* Top Bar - Fixed */}
        <header className="flex-shrink-0 bg-background/95 backdrop-blur-sm border-b border-border/50">
          <div className="flex items-center justify-between px-3 sm:px-6 py-3 sm:py-4 gap-2">
            <div className="flex items-center gap-2 sm:gap-4 min-w-0">
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden shrink-0"
                onClick={() => setMobileSidebarOpen(true)}
              >
                <Menu className="w-5 h-5" />
              </Button>
              <div className="min-w-0">
                <h1 className="text-lg sm:text-2xl font-bold text-foreground truncate">
                  {currentTab.title}
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground truncate">
                  {currentTab.description}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/")}
              className="gap-2 shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Voltar ao Site</span>
            </Button>
          </div>
        </header>

        {/* Content Area - Scrollable */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6">
          <div className="max-w-7xl mx-auto">
            {renderContent()}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Admin;
