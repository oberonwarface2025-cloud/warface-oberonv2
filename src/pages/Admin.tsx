import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Download, Newspaper, RefreshCw, Users, Palette, Ban, ShoppingCart, FileText, Settings, UserCog, Key, History, Trophy, Shield, BarChart3, Sword, Gift, Wifi, Sparkles } from "lucide-react";
import AdminDownloads from "@/components/admin/AdminDownloads";
import AdminNews from "@/components/admin/AdminNews";
import AdminUpdates from "@/components/admin/AdminUpdates";
import AdminCommunity from "@/components/admin/AdminCommunity";
import AdminTheme from "@/components/admin/AdminTheme";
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

const Admin = () => {
  const { isAdmin, hasFinancialAccess, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !isAdmin) {
      navigate("/");
    }
  }, [isAdmin, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-lg">Carregando...</div>
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background/95 to-background pt-20 pb-12">
      <div className="container mx-auto px-4">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-2">
              Painel Administrativo
            </h1>
            <p className="text-muted-foreground">
              Gerencie todo o conteúdo do site
            </p>
          </div>
          <Button variant="outline" onClick={() => navigate("/")} className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Voltar ao Site
          </Button>
        </div>

        <Tabs defaultValue="settings" className="w-full">
          <div className="overflow-x-auto pb-2 mb-6">
            <TabsList className="inline-flex h-auto flex-wrap gap-1 bg-muted/50 p-1">
              <TabsTrigger value="settings" className="gap-2 text-xs sm:text-sm">
                <Settings className="w-4 h-4" />
                <span className="hidden sm:inline">Config</span>
              </TabsTrigger>
              {hasFinancialAccess && (
                <>
                  <TabsTrigger value="financial" className="gap-2 text-xs sm:text-sm">
                    <BarChart3 className="w-4 h-4" />
                    <span className="hidden sm:inline">Financeiro</span>
                  </TabsTrigger>
                  <TabsTrigger value="shop" className="gap-2 text-xs sm:text-sm">
                    <ShoppingCart className="w-4 h-4" />
                    <span className="hidden sm:inline">Loja</span>
                  </TabsTrigger>
                  <TabsTrigger value="pins" className="gap-2 text-xs sm:text-sm">
                    <Key className="w-4 h-4" />
                    <span className="hidden sm:inline">PINs</span>
                  </TabsTrigger>
                  <TabsTrigger value="history" className="gap-2 text-xs sm:text-sm">
                    <History className="w-4 h-4" />
                    <span className="hidden sm:inline">Histórico</span>
                  </TabsTrigger>
                  <TabsTrigger value="raffles" className="gap-2 text-xs sm:text-sm">
                    <Gift className="w-4 h-4" />
                    <span className="hidden sm:inline">Sorteios</span>
                  </TabsTrigger>
                </>
              )}
              <TabsTrigger value="users" className="gap-2 text-xs sm:text-sm">
                <UserCog className="w-4 h-4" />
                <span className="hidden sm:inline">Usuários</span>
              </TabsTrigger>
              <TabsTrigger value="online" className="gap-2 text-xs sm:text-sm">
                <Wifi className="w-4 h-4" />
                <span className="hidden sm:inline">Online</span>
              </TabsTrigger>
              <TabsTrigger value="theme" className="gap-2 text-xs sm:text-sm">
                <Palette className="w-4 h-4" />
                <span className="hidden sm:inline">Tema</span>
              </TabsTrigger>
              <TabsTrigger value="bans" className="gap-2 text-xs sm:text-sm">
                <Ban className="w-4 h-4" />
                <span className="hidden sm:inline">Bans</span>
              </TabsTrigger>
              <TabsTrigger value="clans" className="gap-2 text-xs sm:text-sm">
                <Trophy className="w-4 h-4" />
                <span className="hidden sm:inline">Clãs</span>
              </TabsTrigger>
              <TabsTrigger value="eula" className="gap-2 text-xs sm:text-sm">
                <FileText className="w-4 h-4" />
                <span className="hidden sm:inline">EULA</span>
              </TabsTrigger>
              <TabsTrigger value="downloads" className="gap-2 text-xs sm:text-sm">
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">Downloads</span>
              </TabsTrigger>
              <TabsTrigger value="news" className="gap-2 text-xs sm:text-sm">
                <Newspaper className="w-4 h-4" />
                <span className="hidden sm:inline">Notícias</span>
              </TabsTrigger>
              <TabsTrigger value="updates" className="gap-2 text-xs sm:text-sm">
                <RefreshCw className="w-4 h-4" />
                <span className="hidden sm:inline">Updates</span>
              </TabsTrigger>
              <TabsTrigger value="community" className="gap-2 text-xs sm:text-sm">
                <Users className="w-4 h-4" />
                <span className="hidden sm:inline">Comunidade</span>
              </TabsTrigger>
              <TabsTrigger value="staff" className="gap-2 text-xs sm:text-sm">
                <Shield className="w-4 h-4" />
                <span className="hidden sm:inline">Staff</span>
              </TabsTrigger>
              <TabsTrigger value="weapons" className="gap-2 text-xs sm:text-sm">
                <Sword className="w-4 h-4" />
                <span className="hidden sm:inline">Armas</span>
              </TabsTrigger>
              <TabsTrigger value="featured" className="gap-2 text-xs sm:text-sm">
                <Sparkles className="w-4 h-4" />
                <span className="hidden sm:inline">Destaques</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="settings">
            <AdminSettings />
          </TabsContent>

          {hasFinancialAccess && (
            <>
              <TabsContent value="financial">
                <AdminFinancial />
              </TabsContent>

              <TabsContent value="shop">
                <AdminShop />
              </TabsContent>

              <TabsContent value="pins">
                <AdminPins />
              </TabsContent>

              <TabsContent value="history">
                <AdminHistory />
              </TabsContent>

              <TabsContent value="raffles">
                <AdminRaffles />
              </TabsContent>
            </>
          )}

          <TabsContent value="users">
            <AdminUsers />
          </TabsContent>

          <TabsContent value="online">
            <AdminOnlineUsers />
          </TabsContent>

          <TabsContent value="theme">
            <AdminTheme />
          </TabsContent>

          <TabsContent value="bans">
            <AdminBans />
          </TabsContent>

          <TabsContent value="clans">
            <AdminClans />
          </TabsContent>

          <TabsContent value="eula">
            <AdminEula />
          </TabsContent>

          <TabsContent value="downloads">
            <AdminDownloads />
          </TabsContent>

          <TabsContent value="news">
            <AdminNews />
          </TabsContent>

          <TabsContent value="updates">
            <AdminUpdates />
          </TabsContent>

          <TabsContent value="community">
            <AdminCommunity />
          </TabsContent>

          <TabsContent value="staff">
            <AdminStaff />
          </TabsContent>

          <TabsContent value="weapons">
            <AdminWeapons />
          </TabsContent>

          <TabsContent value="featured">
            <AdminFeaturedWeapons />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Admin;
