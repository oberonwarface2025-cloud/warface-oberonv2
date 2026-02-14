import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Save, Image, Video, BarChart3, Upload, Loader2, Server, CreditCard, Eye, EyeOff, Lock, ShieldCheck, Package, Cpu, Bot } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

interface SiteSettings {
  hero_wallpaper: string;
  hero_wallpaper_type: string;
  hero_wallpaper_video: string;
  login_wallpaper: string;
  trailer_url: string;
  stat_players: string;
  stat_battles: string;
  stat_years: string;
  server_status: string;
  mercadopago_access_token: string;
  download_features: string;
  download_requirements: string;
  credit_card_enabled: string;
  telegram_activate_bot_token: string;
  telegram_activate_chat_id: string;
  telegram_activate_bot_username: string;
  telegram_mtproto_enabled: string;
}

const AdminSettings = () => {
  const [settings, setSettings] = useState<SiteSettings>({
    hero_wallpaper: "",
    hero_wallpaper_type: "image",
    hero_wallpaper_video: "",
    login_wallpaper: "",
    trailer_url: "",
    stat_players: "50K+",
    stat_battles: "1M+",
    stat_years: "10+",
    server_status: "online",
    mercadopago_access_token: "",
    download_features: "Todos os mapas e modos\nConteúdo exclusivo\nSuporte para mods\nMultiplayer e offline",
    download_requirements: "Windows 10 64-bit\nIntel Core i5-6600K\n8 GB RAM\nNVIDIA GTX 1060 6GB",
    credit_card_enabled: "false",
    telegram_activate_bot_token: "",
    telegram_activate_chat_id: "",
    telegram_activate_bot_username: "",
    telegram_mtproto_enabled: "false",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingLogin, setUploadingLogin] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [showTelegramToken, setShowTelegramToken] = useState(false);
  const [credentialsUnlocked, setCredentialsUnlocked] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [passwordError, setPasswordError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const loginFileInputRef = useRef<HTMLInputElement>(null);
  const videoFileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const CREDENTIALS_PASSWORD = "3598264835982648";

  const handleUnlockCredentials = () => {
    if (passwordInput === CREDENTIALS_PASSWORD) {
      setCredentialsUnlocked(true);
      setShowPasswordModal(false);
      setPasswordInput("");
      setPasswordError(false);
      toast({
        title: "Acesso Liberado",
        description: "Você pode visualizar e editar as credenciais.",
      });
    } else {
      setPasswordError(true);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from("site_settings")
        .select("*");

      if (error) throw error;

      const settingsMap: SiteSettings = {
        hero_wallpaper: "",
        hero_wallpaper_type: "image",
        hero_wallpaper_video: "",
        login_wallpaper: "",
        trailer_url: "",
        stat_players: "50K+",
        stat_battles: "1M+",
        stat_years: "10+",
        server_status: "online",
        mercadopago_access_token: "",
        download_features: "Todos os mapas e modos\nConteúdo exclusivo\nSuporte para mods\nMultiplayer e offline",
        download_requirements: "Windows 10 64-bit\nIntel Core i5-6600K\n8 GB RAM\nNVIDIA GTX 1060 6GB",
        credit_card_enabled: "false",
        telegram_activate_bot_token: "",
        telegram_activate_chat_id: "",
        telegram_activate_bot_username: "",
        telegram_mtproto_enabled: "false",
      };

      data?.forEach((item) => {
        if (item.key in settingsMap) {
          settingsMap[item.key as keyof SiteSettings] = item.value;
        }
      });

      setSettings(settingsMap);
    } catch (error) {
      console.error("Error fetching settings:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast({
        title: "Erro",
        description: "Por favor, selecione uma imagem válida.",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);
    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `hero-wallpaper-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("site-assets")
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("site-assets")
        .getPublicUrl(fileName);

      // Save to settings
      await saveSetting("hero_wallpaper", publicUrl);
      setSettings({ ...settings, hero_wallpaper: publicUrl });

      toast({
        title: "Sucesso!",
        description: "Wallpaper enviado com sucesso.",
      });
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Erro",
        description: "Não foi possível enviar a imagem.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleLoginFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({
        title: "Erro",
        description: "Por favor, selecione uma imagem válida.",
        variant: "destructive",
      });
      return;
    }

    setUploadingLogin(true);
    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `login-wallpaper-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("site-assets")
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("site-assets")
        .getPublicUrl(fileName);

      await saveSetting("login_wallpaper", publicUrl);
      setSettings({ ...settings, login_wallpaper: publicUrl });

      toast({
        title: "Sucesso!",
        description: "Wallpaper de login enviado com sucesso.",
      });
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Erro",
        description: "Não foi possível enviar a imagem.",
        variant: "destructive",
      });
    } finally {
      setUploadingLogin(false);
      if (loginFileInputRef.current) {
        loginFileInputRef.current.value = "";
      }
    }
  };

  const saveSetting = async (key: string, value: string) => {
    try {
      const { data: existing } = await supabase
        .from("site_settings")
        .select("id")
        .eq("key", key)
        .single();

      if (existing) {
        const { error } = await supabase
          .from("site_settings")
          .update({ value, updated_at: new Date().toISOString() })
          .eq("key", key);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("site_settings")
          .insert({ key, value });
        if (error) throw error;
      }
    } catch (error) {
      throw error;
    }
  };

  const saveAllSettings = async () => {
    setSaving(true);
    try {
      for (const [key, value] of Object.entries(settings)) {
        if (key === "hero_wallpaper" || key === "login_wallpaper" || key === "hero_wallpaper_video") continue; // Skip, handled by upload
        await saveSetting(key, value);
      }

      toast({
        title: "Salvo!",
        description: "Todas as configurações foram atualizadas.",
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível salvar as configurações.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="animate-pulse text-center py-8">Carregando...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Server Status Card - First! */}
      <Card className="border-primary/50 bg-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Server className="w-5 h-5" />
            Status do Servidor
          </CardTitle>
          <CardDescription>
            Defina se o servidor está online ou offline
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${settings.server_status === "online" ? "bg-green-500 animate-pulse" : "bg-red-500"}`} />
              <span className="font-medium">
                {settings.server_status === "online" ? "Servidor Online" : "Servidor Offline"}
              </span>
            </div>
            <Switch
              checked={settings.server_status === "online"}
              onCheckedChange={async (checked) => {
                const newStatus = checked ? "online" : "offline";
                setSettings({ ...settings, server_status: newStatus });
                await saveSetting("server_status", newStatus);
                toast({
                  title: "Status atualizado!",
                  description: `Servidor agora está ${checked ? "online" : "offline"}.`,
                });
              }}
            />
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Image className="w-5 h-5" />
            Wallpaper do Site
          </CardTitle>
          <CardDescription>
            Imagem ou vídeo/GIF de fundo da seção hero
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Type Toggle */}
          <div className="space-y-2">
            <Label>Tipo de Wallpaper</Label>
            <div className="flex gap-2">
              <Button
                variant={settings.hero_wallpaper_type !== "video" ? "default" : "outline"}
                size="sm"
                onClick={async () => {
                  setSettings({ ...settings, hero_wallpaper_type: "image" });
                  await saveSetting("hero_wallpaper_type", "image");
                }}
              >
                <Image className="w-4 h-4 mr-2" />
                Imagem
              </Button>
              <Button
                variant={settings.hero_wallpaper_type === "video" ? "default" : "outline"}
                size="sm"
                onClick={async () => {
                  setSettings({ ...settings, hero_wallpaper_type: "video" });
                  await saveSetting("hero_wallpaper_type", "video");
                }}
              >
                <Video className="w-4 h-4 mr-2" />
                Vídeo / GIF
              </Button>
            </div>
          </div>

          {/* Image Upload */}
          {settings.hero_wallpaper_type !== "video" && (
            <>
              <div className="space-y-2">
                <Label htmlFor="wallpaper">Upload de Wallpaper (Imagem)</Label>
                <div className="flex gap-2">
                  <Input
                    ref={fileInputRef}
                    id="wallpaper"
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    disabled={uploading}
                    className="file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
                  />
                  {uploading && (
                    <Button disabled className="gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Enviando...
                    </Button>
                  )}
                </div>
              </div>
              {settings.hero_wallpaper && (
                <div className="mt-4">
                  <p className="text-sm text-muted-foreground mb-2">Wallpaper atual:</p>
                  <img
                    src={settings.hero_wallpaper}
                    alt="Preview"
                    className="max-h-40 rounded-lg border border-border object-cover"
                  />
                </div>
              )}
            </>
          )}

          {/* Video/GIF Upload */}
          {settings.hero_wallpaper_type === "video" && (
            <>
              <div className="space-y-2">
                <Label htmlFor="wallpaper-video">Upload de Vídeo/GIF (sem limite de tamanho)</Label>
                <div className="flex gap-2">
                  <Input
                    ref={videoFileInputRef}
                    id="wallpaper-video"
                    type="file"
                    accept="video/*,image/gif"
                    onChange={async (event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      
                      const isVideo = file.type.startsWith("video/");
                      const isGif = file.type === "image/gif";
                      
                      if (!isVideo && !isGif) {
                        toast({
                          title: "Erro",
                          description: "Selecione um vídeo (MP4, WebM) ou GIF.",
                          variant: "destructive",
                        });
                        return;
                      }

                      setUploadingVideo(true);
                      try {
                        const fileExt = file.name.split(".").pop();
                        const fileName = `hero-wallpaper-video-${Date.now()}.${fileExt}`;

                        const { error: uploadError } = await supabase.storage
                          .from("site-assets")
                          .upload(fileName, file, { upsert: true });

                        if (uploadError) throw uploadError;

                        const { data: { publicUrl } } = supabase.storage
                          .from("site-assets")
                          .getPublicUrl(fileName);

                        await saveSetting("hero_wallpaper_video", publicUrl);
                        setSettings(s => ({ ...s, hero_wallpaper_video: publicUrl }));

                        toast({
                          title: "Sucesso!",
                          description: "Wallpaper animado enviado com sucesso.",
                        });
                      } catch (error) {
                        console.error("Upload error:", error);
                        toast({
                          title: "Erro",
                          description: "Não foi possível enviar o arquivo.",
                          variant: "destructive",
                        });
                      } finally {
                        setUploadingVideo(false);
                        if (videoFileInputRef.current) {
                          videoFileInputRef.current.value = "";
                        }
                      }
                    }}
                    disabled={uploadingVideo}
                    className="file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
                  />
                  {uploadingVideo && (
                    <Button disabled className="gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Enviando...
                    </Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Formatos aceitos: MP4, WebM, GIF. O vídeo será reproduzido em loop automaticamente.
                </p>
              </div>
              {settings.hero_wallpaper_video && (
                <div className="mt-4">
                  <p className="text-sm text-muted-foreground mb-2">Wallpaper animado atual:</p>
                  {settings.hero_wallpaper_video.endsWith(".gif") ? (
                    <img
                      src={settings.hero_wallpaper_video}
                      alt="Preview GIF"
                      className="max-h-40 rounded-lg border border-border object-cover"
                    />
                  ) : (
                    <video
                      src={settings.hero_wallpaper_video}
                      className="max-h-40 rounded-lg border border-border object-cover"
                      autoPlay
                      loop
                      muted
                      playsInline
                    />
                  )}
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Login Wallpaper Card */}
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="w-5 h-5" />
            Wallpaper da Tela de Login
          </CardTitle>
          <CardDescription>
            Imagem de fundo da página de login/cadastro
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="login-wallpaper">Upload de Wallpaper</Label>
            <div className="flex gap-2">
              <Input
                ref={loginFileInputRef}
                id="login-wallpaper"
                type="file"
                accept="image/*"
                onChange={handleLoginFileUpload}
                disabled={uploadingLogin}
                className="file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
              />
              {uploadingLogin && (
                <Button disabled className="gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Enviando...
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Se não configurado, será usado o wallpaper do site como fallback.
            </p>
          </div>
          {settings.login_wallpaper && (
            <div className="mt-4">
              <p className="text-sm text-muted-foreground mb-2">Wallpaper de login atual:</p>
              <img
                src={settings.login_wallpaper}
                alt="Preview Login"
                className="max-h-40 rounded-lg border border-border object-cover"
              />
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Video className="w-5 h-5" />
            Trailer do Jogo
          </CardTitle>
          <CardDescription>
            Link do vídeo do trailer (YouTube embed)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="trailer">URL do Trailer (YouTube)</Label>
            <Input
              id="trailer"
              value={settings.trailer_url}
              onChange={(e) =>
                setSettings({ ...settings, trailer_url: e.target.value })
              }
              placeholder="https://www.youtube.com/embed/VIDEO_ID"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            Estatísticas da Tela Inicial
          </CardTitle>
          <CardDescription>
            Números exibidos na seção hero
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="players">Jogadores Ativos</Label>
              <Input
                id="players"
                value={settings.stat_players}
                onChange={(e) =>
                  setSettings({ ...settings, stat_players: e.target.value })
                }
                placeholder="50K+"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="battles">Batalhas Diárias</Label>
              <Input
                id="battles"
                value={settings.stat_battles}
                onChange={(e) =>
                  setSettings({ ...settings, stat_battles: e.target.value })
                }
                placeholder="1M+"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="years">Anos de História</Label>
              <Input
                id="years"
                value={settings.stat_years}
                onChange={(e) =>
                  setSettings({ ...settings, stat_years: e.target.value })
                }
                placeholder="10+"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="w-5 h-5" />
            Conteúdo Incluso (Download)
          </CardTitle>
          <CardDescription>
            Lista de recursos inclusos no download (um item por linha)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="download_features">Itens Inclusos</Label>
            <Textarea
              id="download_features"
              value={settings.download_features}
              onChange={(e) =>
                setSettings({ ...settings, download_features: e.target.value })
              }
              placeholder="Todos os mapas e modos&#10;Conteúdo exclusivo&#10;..."
              rows={5}
            />
            <p className="text-xs text-muted-foreground">
              Digite um item por linha. Cada linha será exibida como um item na lista.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Cpu className="w-5 h-5" />
            Requisitos Mínimos (Download)
          </CardTitle>
          <CardDescription>
            Requisitos mínimos do sistema (um item por linha)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="download_requirements">Requisitos do Sistema</Label>
            <Textarea
              id="download_requirements"
              value={settings.download_requirements}
              onChange={(e) =>
                setSettings({ ...settings, download_requirements: e.target.value })
              }
              placeholder="Windows 10 64-bit&#10;Intel Core i5-6600K&#10;..."
              rows={5}
            />
            <p className="text-xs text-muted-foreground">
              Digite um requisito por linha. Cada linha será exibida como um item na lista.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="border-yellow-500/50 bg-yellow-500/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="w-5 h-5" />
            Mercado Pago - Credenciais
            {credentialsUnlocked ? (
              <span className="ml-2 px-2 py-1 text-xs rounded-full bg-green-500/20 text-green-500 font-normal flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                Acesso Liberado
              </span>
            ) : (
              <span className="ml-2 px-2 py-1 text-xs rounded-full bg-red-500/20 text-red-500 font-normal flex items-center gap-1">
                <Lock className="w-3 h-3" />
                Bloqueado
              </span>
            )}
          </CardTitle>
          <CardDescription>
            Token de acesso para pagamentos PIX. Requer senha para acessar.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!credentialsUnlocked ? (
            <div className="text-center py-8 space-y-4">
              <Lock className="w-16 h-16 mx-auto text-yellow-500/50" />
              <div>
                <h3 className="text-lg font-semibold mb-2">Área Protegida</h3>
                <p className="text-muted-foreground text-sm mb-4">
                  Por segurança, as credenciais de pagamento estão protegidas por senha.
                </p>
                <Button 
                  variant="outline" 
                  className="border-yellow-500/50 hover:bg-yellow-500/10"
                  onClick={() => setShowPasswordModal(true)}
                >
                  <Lock className="w-4 h-4 mr-2" />
                  Desbloquear Credenciais
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="mp_token">Access Token</Label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Input
                      id="mp_token"
                      type={showToken ? "text" : "password"}
                      value={settings.mercadopago_access_token}
                      onChange={(e) =>
                        setSettings({ ...settings, mercadopago_access_token: e.target.value })
                      }
                      placeholder="APP_USR-xxxx..."
                      className="pr-10 font-mono text-sm"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                      onClick={() => setShowToken(!showToken)}
                    >
                      {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </Button>
                  </div>
                  <Button 
                    variant="outline" 
                    className="border-yellow-500/50 hover:bg-yellow-500/10"
                    onClick={async () => {
                      if (!settings.mercadopago_access_token) {
                        toast({
                          title: "Erro",
                          description: "Digite um Access Token válido.",
                          variant: "destructive",
                        });
                        return;
                      }
                      setSaving(true);
                      try {
                        await saveSetting("mercadopago_access_token", settings.mercadopago_access_token);
                        toast({
                          title: "Sucesso!",
                          description: "Token do Mercado Pago salvo. Os pagamentos agora usarão este token.",
                        });
                      } catch (error) {
                        toast({
                          title: "Erro",
                          description: "Não foi possível salvar o token.",
                          variant: "destructive",
                        });
                      } finally {
                        setSaving(false);
                      }
                    }}
                    disabled={saving}
                  >
                    <Save className="w-4 h-4 mr-2" />
                    Salvar Token
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Obtenha o Access Token em: Mercado Pago → Seu negócio → Configurações → Credenciais
                </p>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Credit Card Payment Toggle */}
      <Card className="border-green-500/50 bg-green-500/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="w-5 h-5" />
            Pagamento via Cartão de Crédito
          </CardTitle>
          <CardDescription>
            Habilite ou desabilite vendas por cartão de crédito na loja
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${settings.credit_card_enabled === "true" ? "bg-green-500 animate-pulse" : "bg-gray-500"}`} />
              <span className="font-medium">
                {settings.credit_card_enabled === "true" ? "Cartão de Crédito Ativado" : "Cartão de Crédito Desativado"}
              </span>
            </div>
            <Switch
              checked={settings.credit_card_enabled === "true"}
              onCheckedChange={async (checked) => {
                const newValue = checked ? "true" : "false";
                setSettings({ ...settings, credit_card_enabled: newValue });
                await saveSetting("credit_card_enabled", newValue);
                toast({
                  title: "Configuração atualizada!",
                  description: `Pagamento via cartão ${checked ? "ativado" : "desativado"}.`,
                });
              }}
            />
          </div>
          <p className="text-xs text-muted-foreground mt-4">
            Quando ativado, os usuários poderão escolher entre PIX e Cartão de Crédito na loja.
          </p>
        </CardContent>
      </Card>

      {/* Password Modal */}
      <Dialog open={showPasswordModal} onOpenChange={(open) => {
        setShowPasswordModal(open);
        if (!open) {
          setPasswordInput("");
          setPasswordError(false);
        }
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lock className="w-5 h-5 text-yellow-500" />
              Acesso às Credenciais
            </DialogTitle>
            <DialogDescription>
              Digite a senha para acessar as configurações de pagamento.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="credentials_password">Senha</Label>
              <Input
                id="credentials_password"
                type="password"
                value={passwordInput}
                onChange={(e) => {
                  setPasswordInput(e.target.value);
                  setPasswordError(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleUnlockCredentials();
                  }
                }}
                placeholder="Digite a senha..."
                className={passwordError ? "border-red-500" : ""}
              />
              {passwordError && (
                <p className="text-sm text-red-500">Senha incorreta. Tente novamente.</p>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowPasswordModal(false)}>
                Cancelar
              </Button>
              <Button onClick={handleUnlockCredentials}>
                <ShieldCheck className="w-4 h-4 mr-2" />
                Desbloquear
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Telegram Activate Bot Settings */}
      <Card className="border-blue-500/50 bg-blue-500/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="w-5 h-5" />
            Telegram - Ativação de PINs
            {credentialsUnlocked ? (
              <span className="ml-2 px-2 py-1 text-xs rounded-full bg-green-500/20 text-green-500 font-normal flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                Acesso Liberado
              </span>
            ) : (
              <span className="ml-2 px-2 py-1 text-xs rounded-full bg-red-500/20 text-red-500 font-normal flex items-center gap-1">
                <Lock className="w-3 h-3" />
                Bloqueado
              </span>
            )}
          </CardTitle>
          <CardDescription>
            Configure o envio de comandos de ativação ao bot do Telegram
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!credentialsUnlocked ? (
            <div className="text-center py-6 space-y-3">
              <Lock className="w-12 h-12 mx-auto text-blue-500/50" />
              <p className="text-muted-foreground text-sm">
                Desbloqueie as credenciais acima para editar.
              </p>
            </div>
          ) : (
            <>
              {/* MTProto Toggle */}
              <div className="flex items-center justify-between p-4 rounded-lg border border-blue-500/30 bg-blue-500/5">
                <div>
                  <h4 className="font-medium text-sm">Modo MTProto (Client API)</h4>
                  <p className="text-xs text-muted-foreground mt-1">
                    Envia comandos como usuário real, garantindo que o bot de ativação receba e execute o comando.
                  </p>
                </div>
                <Switch
                  checked={settings.telegram_mtproto_enabled === "true"}
                  onCheckedChange={async (checked) => {
                    const newValue = checked ? "true" : "false";
                    setSettings({ ...settings, telegram_mtproto_enabled: newValue });
                    await saveSetting("telegram_mtproto_enabled", newValue);
                    toast({
                      title: checked ? "MTProto Ativado" : "MTProto Desativado",
                      description: checked 
                        ? "Os comandos serão enviados como usuário real via Client API." 
                        : "Os comandos serão enviados via Bot API (método antigo).",
                    });
                  }}
                />
              </div>

              {/* MTProto-specific fields */}
              {settings.telegram_mtproto_enabled === "true" && (
                <div className="space-y-4 p-4 rounded-lg border border-blue-500/20 bg-blue-500/5">
                  <h4 className="font-medium text-sm flex items-center gap-2">
                    <Cpu className="w-4 h-4" />
                    Configurações MTProto
                  </h4>
                  <div className="space-y-2">
                    <Label htmlFor="tg_bot_username">Username do Bot de Ativação</Label>
                    <Input
                      id="tg_bot_username"
                      value={settings.telegram_activate_bot_username}
                      onChange={(e) =>
                        setSettings({ ...settings, telegram_activate_bot_username: e.target.value })
                      }
                      placeholder="@ActivatePinBot"
                      className="font-mono text-sm"
                    />
                    <p className="text-xs text-muted-foreground">
                      Username do bot que executa o comando /activatepin. Exemplo: @MeuBotDeAtivacao
                    </p>
                  </div>
                  <div className="p-3 rounded bg-muted/50 text-xs text-muted-foreground space-y-1">
                    <p>✅ Os secrets <strong>TELEGRAM_API_ID</strong>, <strong>TELEGRAM_API_HASH</strong> e <strong>TELEGRAM_SESSION_STRING</strong> já estão configurados.</p>
                    <p>📡 O site enviará <code>/activatepin nick pin</code> diretamente ao bot como se fosse um usuário real.</p>
                  </div>
                </div>
              )}

              {/* Legacy Bot API fields */}
              <div className={`space-y-4 ${settings.telegram_mtproto_enabled === "true" ? "opacity-60" : ""}`}>
                <h4 className="font-medium text-sm">
                  Bot API (Método Legado)
                  {settings.telegram_mtproto_enabled === "true" && (
                    <span className="ml-2 text-xs text-muted-foreground font-normal">— usado como fallback</span>
                  )}
                </h4>
                <div className="space-y-2">
                  <Label htmlFor="tg_bot_token">Bot Token</Label>
                  <div className="relative">
                    <Input
                      id="tg_bot_token"
                      type={showTelegramToken ? "text" : "password"}
                      value={settings.telegram_activate_bot_token}
                      onChange={(e) =>
                        setSettings({ ...settings, telegram_activate_bot_token: e.target.value })
                      }
                      placeholder="123456:ABC-DEF..."
                      className="pr-10 font-mono text-sm"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                      onClick={() => setShowTelegramToken(!showTelegramToken)}
                    >
                      {showTelegramToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tg_chat_id">Chat ID</Label>
                  <Input
                    id="tg_chat_id"
                    value={settings.telegram_activate_chat_id}
                    onChange={(e) =>
                      setSettings({ ...settings, telegram_activate_chat_id: e.target.value })
                    }
                    placeholder="-1001234567890"
                    className="font-mono text-sm"
                  />
                </div>
              </div>

              <div className="flex gap-2 flex-wrap">
                <Button
                  variant="outline"
                  className="border-blue-500/50 hover:bg-blue-500/10"
                  onClick={async () => {
                    setSaving(true);
                    try {
                      await saveSetting("telegram_activate_bot_token", settings.telegram_activate_bot_token);
                      await saveSetting("telegram_activate_chat_id", settings.telegram_activate_chat_id);
                      await saveSetting("telegram_activate_bot_username", settings.telegram_activate_bot_username);
                      await saveSetting("telegram_mtproto_enabled", settings.telegram_mtproto_enabled);
                      toast({
                        title: "Sucesso!",
                        description: "Configurações de ativação salvas.",
                      });
                    } catch (error) {
                      toast({
                        title: "Erro",
                        description: "Não foi possível salvar.",
                        variant: "destructive",
                      });
                    } finally {
                      setSaving(false);
                    }
                  }}
                  disabled={saving}
                >
                  <Save className="w-4 h-4 mr-2" />
                  Salvar Configurações de Ativação
                </Button>

                <Button
                  variant="outline"
                  className="border-green-500/50 hover:bg-green-500/10 text-green-600"
                  onClick={async () => {
                    try {
                      const { data: { session } } = await supabase.auth.getSession();
                      if (!session) {
                        toast({ title: "Erro", description: "Sessão expirada.", variant: "destructive" });
                        return;
                      }
                      toast({ title: "Enviando...", description: "Enviando comando /help ao Telegram..." });
                      const response = await fetch(
                        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/telegram-send-command`,
                        {
                          method: 'POST',
                          headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${session.access_token}`,
                          },
                          body: JSON.stringify({ command: '/help' }),
                        }
                      );
                      const result = await response.json();
                      if (result.success) {
                        toast({ title: "Enviado!", description: "Comando /help enviado com sucesso ao Telegram." });
                      } else {
                        toast({ title: "Erro", description: result.error || "Falha ao enviar comando.", variant: "destructive" });
                      }
                    } catch (error) {
                      toast({ title: "Erro", description: "Falha ao enviar comando.", variant: "destructive" });
                    }
                  }}
                >
                  <Bot className="w-4 h-4 mr-2" />
                  Enviar /help
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                {settings.telegram_mtproto_enabled === "true" 
                  ? "O MTProto envia comandos como usuário real. O Bot API é usado como fallback."
                  : "Crie o bot via @BotFather no Telegram. O Chat ID é o grupo onde o bot envia os comandos de ativação."}
              </p>
            </>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={saveAllSettings} disabled={saving} className="gap-2">
          <Save className="w-4 h-4" />
          {saving ? "Salvando..." : "Salvar Configurações"}
        </Button>
      </div>
    </div>
  );
};

export default AdminSettings;