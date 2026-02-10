import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "sonner";

// Simple device fingerprint generator
const generateFingerprint = (): string => {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.textBaseline = "top";
    ctx.font = "14px Arial";
    ctx.fillText("fingerprint", 2, 2);
  }
  const canvasHash = canvas.toDataURL().slice(-50);
  
  const components = [
    navigator.userAgent,
    navigator.language,
    screen.width + "x" + screen.height,
    screen.colorDepth,
    new Date().getTimezoneOffset(),
    navigator.hardwareConcurrency || 0,
    canvasHash,
  ].join("|");
  
  // Simple hash
  let hash = 0;
  for (let i = 0; i < components.length; i++) {
    const char = components.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36);
};
import { 
  Crosshair, Shield, Target, Zap, User, Lock, Mail, Eye, EyeOff, 
  Gamepad2, Users, Trophy, Swords, Star, ArrowLeft, Sparkles,
  Play, ChevronRight
} from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import warfaceLogo from "@/assets/warface-logo.png";

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nick, setNick] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [wallpaper, setWallpaper] = useState<string | null>(null);
  const [wallpaperLoading, setWallpaperLoading] = useState(true);
  const [loginStats, setLoginStats] = useState([
    { icon: Users, label: "Comunidade Ativa", value: "10K+" },
    { icon: Swords, label: "Arsenal Completo", value: "500+" },
    { icon: Trophy, label: "Torneios", value: "24/7" },
    { icon: Star, label: "Eventos", value: "∞" },
  ]);
  
  // Configurable texts
  const [tagline1, setTagline1] = useState("Entre na batalha.");
  const [tagline2, setTagline2] = useState("Domine o campo de guerra.");
  const [description, setDescription] = useState("Milhares de jogadores já estão online. Sua jornada épica começa aqui.");
  const [onlineCount, setOnlineCount] = useState("+2.500 jogadores online");
  const [onlineSubtext, setOnlineSubtext] = useState("Junte-se agora!");
  
  const navigate = useNavigate();
  const { theme, esportsColor } = useTheme();

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        navigate("/");
      }
    };
    checkUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      // Only navigate on actual sign-in, not on sign-up (which needs email confirmation)
      if (session && event === 'SIGNED_IN') {
        navigate("/");
      }
    });

    const fetchSettings = async () => {
      try {
        const { data } = await supabase
          .from("site_settings")
          .select("key, value");
        
        if (data) {
          // Find login wallpaper or hero wallpaper
          const loginWallpaperSetting = data.find(d => d.key === "login_wallpaper");
          const heroWallpaperSetting = data.find(d => d.key === "hero_wallpaper");
          
          if (loginWallpaperSetting?.value) {
            setWallpaper(loginWallpaperSetting.value);
          } else if (heroWallpaperSetting?.value) {
            setWallpaper(heroWallpaperSetting.value);
          }
          
          // Load login stats from database
          const stat1 = data.find(d => d.key === "login_stat_1");
          const stat2 = data.find(d => d.key === "login_stat_2");
          const stat3 = data.find(d => d.key === "login_stat_3");
          const stat4 = data.find(d => d.key === "login_stat_4");
          
          setLoginStats([
            { icon: Users, label: stat1?.value?.split("|")[0] || "Comunidade Ativa", value: stat1?.value?.split("|")[1] || "10K+" },
            { icon: Swords, label: stat2?.value?.split("|")[0] || "Arsenal Completo", value: stat2?.value?.split("|")[1] || "500+" },
            { icon: Trophy, label: stat3?.value?.split("|")[0] || "Torneios", value: stat3?.value?.split("|")[1] || "24/7" },
            { icon: Star, label: stat4?.value?.split("|")[0] || "Eventos", value: stat4?.value?.split("|")[1] || "∞" },
          ]);
          
          // Load configurable texts
          data.forEach(item => {
            if (item.key === "login_tagline_1" && item.value) setTagline1(item.value);
            if (item.key === "login_tagline_2" && item.value) setTagline2(item.value);
            if (item.key === "login_description" && item.value) setDescription(item.value);
            if (item.key === "login_online_count" && item.value) setOnlineCount(item.value);
            if (item.key === "login_online_subtext" && item.value) setOnlineSubtext(item.value);
          });
        }
      } catch (error) {
        console.error("Error fetching settings:", error);
      } finally {
        setWallpaperLoading(false);
      }
    };
    fetchSettings();

    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const { error, data: loginData } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        
        // Check if user is approved
        if (loginData?.user?.id) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("is_approved")
            .eq("id", loginData.user.id)
            .maybeSingle();
          
          if (profile && !profile.is_approved) {
            await supabase.auth.signOut();
            toast.error("Sua conta ainda não foi aprovada por um administrador. Aguarde a aprovação.");
            setLoading(false);
            return;
          }
        }
        
        // Register IP/fingerprint for existing users on login
        try {
          const fingerprint = generateFingerprint();
          if (loginData?.user?.id) {
            await supabase.functions.invoke("check-registration-security", {
              body: { 
                user_id: loginData.user.id, 
                device_fingerprint: fingerprint,
                mode: "login"
              },
            });
          }
        } catch (secError) {
          console.error("Security check on login error:", secError);
        }
        
        toast.success("Login realizado com sucesso!");
      } else {
        if (!validateEmail(email)) {
          toast.error("Por favor, insira um email válido");
          setLoading(false);
          return;
        }

        if (!nick.trim()) {
          toast.error("O nick do jogo é obrigatório");
          setLoading(false);
          return;
        }
        
        // PRE-CHECK: verify IP/fingerprint BEFORE creating account
        const fingerprint = generateFingerprint();
        const { data: securityCheck, error: secError } = await supabase.functions.invoke("check-registration-security", {
          body: { 
            device_fingerprint: fingerprint,
            mode: "pre-check"
          },
        });

        if (secError) {
          console.error("Security pre-check error:", secError);
        }

        if (securityCheck && securityCheck.allowed === false) {
          toast.error("Não foi possível criar a conta. Seu IP ou dispositivo já está associado a outra conta. Entre em contato com o suporte.");
          setLoading(false);
          return;
        }

        const { data: signUpData, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              nick: nick.trim()
            },
            emailRedirectTo: `${window.location.origin}/`
          }
        });
        if (error) throw error;
        
        // Save security record after account creation
        if (signUpData?.user?.id) {
          try {
            await supabase.functions.invoke("check-registration-security", {
              body: { 
                user_id: signUpData.user.id, 
                device_fingerprint: fingerprint 
              },
            });
          } catch (regSecError) {
            console.error("Security registration error:", regSecError);
          }
        }
        
        toast.success("Conta criada com sucesso! Aguarde a aprovação de um administrador para acessar o site.");
      }
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  // loginStats is now loaded from database in useEffect

  return (
    <div className="min-h-screen relative overflow-hidden flex bg-background">
      {/* Animated Background */}
      <div className="absolute inset-0">
        {wallpaper && !wallpaperLoading && (
          <div 
            className="absolute inset-0 bg-cover bg-center bg-no-repeat animate-fade-in"
            style={{ backgroundImage: `url(${wallpaper})` }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-br from-background via-background/95 to-background/80" />
        
        {/* Animated gradient orbs */}
        <div className="absolute top-1/4 -left-20 w-96 h-96 bg-primary/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-primary/15 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "1s" }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl" />
      </div>

      {/* Grid Pattern */}
      <div className="absolute inset-0 opacity-[0.03]">
        <div 
          className="absolute inset-0"
          style={{
            backgroundImage: `
              linear-gradient(hsl(var(--primary) / 0.3) 1px, transparent 1px),
              linear-gradient(90deg, hsl(var(--primary) / 0.3) 1px, transparent 1px)
            `,
            backgroundSize: '50px 50px',
          }}
        />
      </div>

      {/* Main Content */}
      <div className="relative z-10 w-full flex flex-col lg:flex-row min-h-screen">
        
        {/* Left Side - Branding (Desktop) */}
        <div className="hidden lg:flex lg:w-1/2 flex-col justify-center items-center p-12 relative">
          {/* Decorative corners */}
          <div className="absolute top-8 left-8 w-32 h-32 border-l-2 border-t-2 border-primary/30" />
          <div className="absolute bottom-8 left-8 w-32 h-32 border-l-2 border-b-2 border-primary/30" />
          
          <div className="max-w-lg">
            {/* Logo */}
            <div className="flex items-center gap-4 mb-8">
              <div className="relative">
                <div className="absolute -inset-4 bg-primary/30 blur-2xl rounded-full" />
                <img src={warfaceLogo} alt="Logo" className="relative w-20 h-20" />
              </div>
              <div>
                <h1 className="text-6xl font-black text-foreground tracking-tight">
                  OBERON
                </h1>
                <div className="flex items-center gap-2">
                  <div className="h-1 w-8 bg-primary rounded-full" />
                  <span className="text-2xl font-bold text-primary tracking-widest">PROJECT</span>
                </div>
              </div>
            </div>

            {/* Tagline */}
            <div className="space-y-4 mb-12">
              <h2 className="text-4xl font-bold text-foreground leading-tight">
                {tagline1}
                <br />
                <span className="text-primary">{tagline2}</span>
              </h2>
              <p className="text-lg text-muted-foreground">
                {description}
              </p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-4 gap-4">
              {loginStats.map((stat, index) => (
                <div 
                  key={index}
                  className="group p-4 rounded-2xl bg-card/50 backdrop-blur-sm border border-primary/20 hover:border-primary/50 hover:bg-primary/5 transition-all duration-300 text-center"
                >
                  <stat.icon className="w-6 h-6 text-primary mx-auto mb-2 group-hover:scale-110 transition-transform" />
                  <div className="text-2xl font-black text-primary">{stat.value}</div>
                  <div className="text-xs text-muted-foreground uppercase tracking-wider">{stat.label}</div>
                </div>
              ))}
            </div>

            {/* Play Now CTA */}
            <div className="mt-12 flex items-center gap-4">
              <div className="flex -space-x-3">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/60 to-primary/30 border-2 border-background flex items-center justify-center">
                    <User className="w-4 h-4 text-primary-foreground" />
                  </div>
                ))}
              </div>
              <div>
                <div className="text-sm font-medium text-foreground">{onlineCount}</div>
                <div className="text-xs text-muted-foreground">{onlineSubtext}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side - Form */}
        <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
          {/* Back Button */}
          <Link
            to="/"
            className="absolute top-6 left-6 lg:top-8 lg:left-auto lg:right-8 z-20 flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors group"
          >
            <div className="w-10 h-10 rounded-xl bg-card/80 backdrop-blur-sm border border-primary/20 flex items-center justify-center group-hover:border-primary/50 group-hover:bg-primary/10 transition-all">
              <ArrowLeft className="w-5 h-5" />
            </div>
            <span className="hidden sm:inline text-sm font-medium">Voltar</span>
          </Link>

          {/* Form Container */}
          <div className="w-full max-w-md">
            {/* Mobile Logo */}
            <div className="lg:hidden text-center mb-8">
              <div className="flex items-center justify-center gap-3 mb-4">
                <img src={warfaceLogo} alt="Logo" className="w-12 h-12" />
                <div>
                  <h1 className="text-3xl font-black text-foreground">OBERON</h1>
                  <span className="text-sm font-bold text-primary tracking-widest">PROJECT</span>
                </div>
              </div>
            </div>

            {/* Form Card */}
            <div className="relative group">
              {/* Glow Effect */}
              <div className="absolute -inset-1 bg-gradient-to-r from-primary/30 via-primary/20 to-primary/30 rounded-3xl blur-xl opacity-50 group-hover:opacity-75 transition-opacity duration-500" />
              
              <div className="relative bg-card/90 backdrop-blur-xl rounded-3xl border border-primary/20 overflow-hidden shadow-2xl">
                {/* Header Tabs */}
                <div className="flex border-b border-primary/10">
                  <button
                    onClick={() => setIsLogin(true)}
                    className={`flex-1 py-5 px-6 text-center font-bold uppercase tracking-wider transition-all relative ${
                      isLogin 
                        ? "text-primary" 
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span className="relative z-10 flex items-center justify-center gap-2">
                      <User className="w-4 h-4" />
                      Entrar
                    </span>
                    {isLogin && (
                      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-primary to-transparent" />
                    )}
                  </button>
                  <button
                    onClick={() => setIsLogin(false)}
                    className={`flex-1 py-5 px-6 text-center font-bold uppercase tracking-wider transition-all relative ${
                      !isLogin 
                        ? "text-primary" 
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span className="relative z-10 flex items-center justify-center gap-2">
                      <Sparkles className="w-4 h-4" />
                      Criar Conta
                    </span>
                    {!isLogin && (
                      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-primary to-transparent" />
                    )}
                  </button>
                </div>

                {/* Form Content */}
                <form onSubmit={handleAuth} className="p-6 lg:p-8 space-y-5">
                  {/* Welcome Message */}
                  <div className="text-center mb-6">
                    <h2 className="text-2xl font-bold text-foreground mb-1">
                      {isLogin ? "Bem-vindo de volta!" : "Junte-se à batalha!"}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      {isLogin ? "Entre para continuar sua jornada" : "Crie sua conta e comece a jogar"}
                    </p>
                  </div>

                  {/* Nick Field - Signup only */}
                  {!isLogin && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium text-foreground flex items-center gap-2">
                        <Gamepad2 className="w-4 h-4 text-primary" />
                        Nick do Jogo
                      </Label>
                      <div className="relative">
                        <Input
                          type="text"
                          value={nick}
                          onChange={(e) => setNick(e.target.value)}
                          required={!isLogin}
                          className="h-12 bg-background/50 border-primary/20 text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:ring-primary/20 rounded-xl pl-4"
                          placeholder="Seu nick no jogo"
                        />
                      </div>
                    </div>
                  )}

                  {/* Email */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-foreground flex items-center gap-2">
                      <Mail className="w-4 h-4 text-primary" />
                      Email
                    </Label>
                    <div className="relative">
                      <Input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className="h-12 bg-background/50 border-primary/20 text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:ring-primary/20 rounded-xl pl-4"
                        placeholder="seu@email.com"
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-foreground flex items-center gap-2">
                      <Lock className="w-4 h-4 text-primary" />
                      Senha
                    </Label>
                    <div className="relative">
                      <Input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className="h-12 bg-background/50 border-primary/20 text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:ring-primary/20 rounded-xl pl-4 pr-12"
                        placeholder="••••••••"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>

                  {/* Forgot Password */}
                  {isLogin && (
                    <div className="text-right">
                      <Link
                        to="/forgot-password"
                        className="text-sm text-muted-foreground hover:text-primary transition-colors"
                      >
                        Esqueceu sua senha?
                      </Link>
                    </div>
                  )}

                  {/* Submit Button */}
                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full h-14 relative overflow-hidden group/btn bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-lg uppercase tracking-wider rounded-xl transition-all duration-300 shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:scale-[1.02]"
                  >
                    <span className="relative z-10 flex items-center justify-center gap-3">
                      {loading ? (
                        <>
                          <div className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                          Processando...
                        </>
                      ) : (
                        <>
                          {isLogin ? <Zap className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
                          {isLogin ? "Entrar" : "Criar Conta"}
                          <ChevronRight className="w-5 h-5 group-hover/btn:translate-x-1 transition-transform" />
                        </>
                      )}
                    </span>
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-700" />
                  </Button>
                </form>

                {/* Footer */}
                <div className="px-6 lg:px-8 pb-6 lg:pb-8">
                  <div className="flex items-center gap-4">
                    <div className="flex-1 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
                    <span className="text-xs text-muted-foreground uppercase tracking-wider">Seguro</span>
                    <div className="flex-1 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
                  </div>
                  <div className="mt-4 flex items-center justify-center gap-4 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Shield className="w-3 h-3 text-primary" />
                      Dados criptografados
                    </div>
                    <div className="w-1 h-1 rounded-full bg-primary/50" />
                    <div className="flex items-center gap-1">
                      <Lock className="w-3 h-3 text-primary" />
                      Conexão SSL
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Text */}
            <p className="text-center text-muted-foreground text-xs mt-6">
              Ao continuar, você concorda com nossos{" "}
              <Link to="/eula" className="text-primary hover:underline">Termos de Uso</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
