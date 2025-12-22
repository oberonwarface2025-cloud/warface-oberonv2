import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Download, Newspaper, RefreshCw, Users, Palette, Ban, ShoppingCart, FileText, Settings, UserCog, Key, History, Trophy, Shield, BarChart3 } from "lucide-react";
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

const Admin = () => {
  const { isAdmin, loading } = useAuth();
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
          <TabsList className="grid w-full grid-cols-5 lg:grid-cols-15 mb-8">
            <TabsTrigger value="settings" className="gap-2">
              <Settings className="w-4 h-4 hidden sm:inline" />
              Config
            </TabsTrigger>
            <TabsTrigger value="financial" className="gap-2">
              <BarChart3 className="w-4 h-4 hidden sm:inline" />
              Financeiro
            </TabsTrigger>
            <TabsTrigger value="users" className="gap-2">
              <UserCog className="w-4 h-4 hidden sm:inline" />
              Usuários
            </TabsTrigger>
            <TabsTrigger value="history" className="gap-2">
              <History className="w-4 h-4 hidden sm:inline" />
              Histórico
            </TabsTrigger>
            <TabsTrigger value="theme" className="gap-2">
              <Palette className="w-4 h-4 hidden sm:inline" />
              Tema
            </TabsTrigger>
            <TabsTrigger value="bans" className="gap-2">
              <Ban className="w-4 h-4 hidden sm:inline" />
              Bans
            </TabsTrigger>
            <TabsTrigger value="clans" className="gap-2">
              <Trophy className="w-4 h-4 hidden sm:inline" />
              Clãs
            </TabsTrigger>
            <TabsTrigger value="shop" className="gap-2">
              <ShoppingCart className="w-4 h-4 hidden sm:inline" />
              Loja
            </TabsTrigger>
            <TabsTrigger value="pins" className="gap-2">
              <Key className="w-4 h-4 hidden sm:inline" />
              PINs
            </TabsTrigger>
            <TabsTrigger value="eula" className="gap-2">
              <FileText className="w-4 h-4 hidden sm:inline" />
              EULA
            </TabsTrigger>
            <TabsTrigger value="downloads" className="gap-2">
              <Download className="w-4 h-4 hidden sm:inline" />
              Downloads
            </TabsTrigger>
            <TabsTrigger value="news" className="gap-2">
              <Newspaper className="w-4 h-4 hidden sm:inline" />
              Notícias
            </TabsTrigger>
            <TabsTrigger value="updates" className="gap-2">
              <RefreshCw className="w-4 h-4 hidden sm:inline" />
              Updates
            </TabsTrigger>
            <TabsTrigger value="community" className="gap-2">
              <Users className="w-4 h-4 hidden sm:inline" />
              Comunidade
            </TabsTrigger>
            <TabsTrigger value="staff" className="gap-2">
              <Shield className="w-4 h-4 hidden sm:inline" />
              Staff
            </TabsTrigger>
          </TabsList>

          <TabsContent value="settings">
            <AdminSettings />
          </TabsContent>

          <TabsContent value="financial">
            <AdminFinancial />
          </TabsContent>

          <TabsContent value="users">
            <AdminUsers />
          </TabsContent>

          <TabsContent value="history">
            <AdminHistory />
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

          <TabsContent value="shop">
            <AdminShop />
          </TabsContent>

          <TabsContent value="pins">
            <AdminPins />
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
        </Tabs>
      </div>
    </div>
  );
};

export default Admin;
