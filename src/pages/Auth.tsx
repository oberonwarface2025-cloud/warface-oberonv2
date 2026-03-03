import { useState, useEffect, useCallback, lazy, Suspense } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Crosshair, Shield, Target, Zap, User, Lock, Mail, Eye, EyeOff, 
  Gamepad2, Users, Trophy, Swords, Star, ArrowLeft, Sparkles,
  Play, ChevronRight
} from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import warfaceLogo from "@/assets/warface-logo.png";
import GlassmorphismLogin from "@/components/login-layouts/GlassmorphismLogin";

// Lazy load animations
const ParticlesAnimation = lazy(() => import("@/components/login-animations/ParticlesAnimation"));
const NeonGradientAnimation = lazy(() => import("@/components/login-animations/NeonGradientAnimation"));
const ParallaxShapesAnimation = lazy(() => import("@/components/login-animations/ParallaxShapesAnimation"));
const TypingSlideAnimation = lazy(() => import("@/components/login-animations/TypingSlideAnimation"));

type AnimationType = "none" | "particles" | "neon" | "parallax" | "typing";
type LoginLayout = "original" | "glassmorphism";

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nick, setNick] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [wallpaper, setWallpaper] = useState<string | null>(null);
  const [wallpaperLoading, setWallpaperLoading] = useState(true);
  const [animationType, setAnimationType] = useState<AnimationType>("particles");
  const [loginLayout, setLoginLayout] = useState<LoginLayout>("original");
  const [loginStats, setLoginStats] = useState([
    { icon: Users, label: "Comunidade Ativa", value: "10K+" },
    { icon: Swords, label: "Arsenal Completo", value: "500+" },
    { icon: Trophy, label: "Torneios", value: "24/7" },
    { icon: Star, label: "Eventos", value: "∞" },
  ]);
  
  const [tagline1, setTagline1] = useState("Entre na batalha.");
  const [tagline2, setTagline2] = useState("Domine o campo de guerra.");
  const [description, setDescription] = useState("Milhares de jogadores já estão online. Sua jornada épica começa aqui.");
  const [onlineCount, setOnlineCount] = useState("+2.500 jogadores online");
  const [onlineSubtext, setOnlineSubtext] = useState("Junte-se agora!");
  
  const navigate = useNavigate();
  const { theme, esportsColor } = useTheme();

  const validateEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) navigate("/");
    };
    checkUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && event === 'SIGNED_IN') navigate("/");
    });

    const fetchSettings = async () => {
      try {
        const { data } = await supabase.from("site_settings").select("key, value");
        if (data) {
          const loginWp = data.find(d => d.key === "login_wallpaper");
          const heroWp = data.find(d => d.key === "hero_wallpaper");
          if (loginWp?.value) setWallpaper(loginWp.value);
          else if (heroWp?.value) setWallpaper(heroWp.value);

          // Animation type
          const animSetting = data.find(d => d.key === "login_animation_type");
          if (animSetting?.value) setAnimationType(animSetting.value as AnimationType);

          // Login layout
          const layoutSetting = data.find(d => d.key === "login_layout");
          if (layoutSetting?.value) setLoginLayout(layoutSetting.value as LoginLayout);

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
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Login realizado com sucesso!");
      } else {
        if (!validateEmail(email)) { toast.error("Por favor, insira um email válido"); setLoading(false); return; }
        if (!nick.trim()) { toast.error("O nick do jogo é obrigatório"); setLoading(false); return; }
        const { error } = await supabase.auth.signUp({
          email, password,
          options: { data: { nick: nick.trim() }, emailRedirectTo: `${window.location.origin}/` }
        });
        if (error) throw error;
        toast.success("Conta criada com sucesso! Você já pode fazer login.");
      }
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const formItemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: (i: number) => ({
      opacity: 1, y: 0,
      transition: { delay: i * 0.1, duration: 0.4, ease: "easeOut" as const }
    }),
  };

  const renderAnimation = () => {
    if (animationType === "none") return null;
    return (
      <Suspense fallback={null}>
        {animationType === "particles" && <ParticlesAnimation />}
        {animationType === "neon" && <NeonGradientAnimation />}
        {animationType === "parallax" && <ParallaxShapesAnimation />}
        {animationType === "typing" && <TypingSlideAnimation>{null}</TypingSlideAnimation>}
      </Suspense>
    );
  };

  // If glassmorphism layout is selected, render that instead
  if (loginLayout === "glassmorphism") {
    return (
      <GlassmorphismLogin
        isLogin={isLogin}
        setIsLogin={setIsLogin}
        email={email}
        setEmail={setEmail}
        password={password}
        setPassword={setPassword}
        nick={nick}
        setNick={setNick}
        loading={loading}
        showPassword={showPassword}
        setShowPassword={setShowPassword}
        handleAuth={handleAuth}
      />
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden flex bg-background">
      {/* Background */}
      <div className="absolute inset-0">
        {wallpaper && !wallpaperLoading && (
          <motion.div 
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: `url(${wallpaper})` }}
            initial={{ scale: 1.1, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1.5, ease: "easeOut" }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-br from-background via-background/95 to-background/80" />
        
        <motion.div 
          className="absolute top-1/4 -left-20 w-96 h-96 bg-primary/20 rounded-full blur-3xl"
          animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.4, 0.2] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div 
          className="absolute bottom-1/4 -right-20 w-96 h-96 bg-primary/15 rounded-full blur-3xl"
          animate={{ scale: [1.2, 1, 1.2], opacity: [0.15, 0.35, 0.15] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      {/* Dynamic Animation Layer */}
      {renderAnimation()}

      {/* Grid */}
      <div className="absolute inset-0 opacity-[0.03]">
        <div className="absolute inset-0" style={{
          backgroundImage: `linear-gradient(hsl(var(--primary) / 0.3) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--primary) / 0.3) 1px, transparent 1px)`,
          backgroundSize: '50px 50px',
        }} />
      </div>

      {/* Main Content */}
      <div className="relative z-10 w-full flex flex-col lg:flex-row min-h-screen">
        
        {/* Left Side - Branding */}
        <div className="hidden lg:flex lg:w-1/2 flex-col justify-center items-center p-12 relative">
          <motion.div 
            className="absolute top-8 left-8 w-32 h-32 border-l-2 border-t-2 border-primary/30"
            animate={{ opacity: [0.3, 0.6, 0.3] }}
            transition={{ duration: 3, repeat: Infinity }}
          />
          <motion.div 
            className="absolute bottom-8 left-8 w-32 h-32 border-l-2 border-b-2 border-primary/30"
            animate={{ opacity: [0.5, 0.2, 0.5] }}
            transition={{ duration: 4, repeat: Infinity }}
          />
          
          <motion.div 
            className="max-w-lg"
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            {/* Logo */}
            <div className="flex items-center gap-4 mb-8">
              <motion.div 
                className="relative"
                animate={{ rotate: [0, 5, -5, 0] }}
                transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
              >
                <div className="absolute -inset-4 bg-primary/30 blur-2xl rounded-full" />
                <img src={warfaceLogo} alt="Logo" className="relative w-20 h-20" />
              </motion.div>
              <div>
                <motion.h1 
                  className="text-6xl font-black text-foreground tracking-tight"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.6 }}
                >
                  OBERON
                </motion.h1>
                <div className="flex items-center gap-2">
                  <motion.div 
                    className="h-1 w-8 bg-primary rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: 32 }}
                    transition={{ delay: 0.6, duration: 0.4 }}
                  />
                  <motion.span 
                    className="text-2xl font-bold text-primary tracking-widest"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.8 }}
                  >
                    PROJECT
                  </motion.span>
                </div>
              </div>
            </div>

            {/* Tagline */}
            <motion.div 
              className="space-y-4 mb-12"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.6 }}
            >
              <h2 className="text-4xl font-bold text-foreground leading-tight">
                {tagline1}<br />
                <span className="text-primary">{tagline2}</span>
              </h2>
              <p className="text-lg text-muted-foreground">{description}</p>
            </motion.div>

            {/* Stats Grid */}
            <div className="grid grid-cols-4 gap-4">
              {loginStats.map((stat, index) => (
                <motion.div 
                  key={index}
                  className="group p-4 rounded-2xl bg-card/50 backdrop-blur-sm border border-primary/20 hover:border-primary/50 hover:bg-primary/5 transition-all duration-300 text-center"
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.7 + index * 0.1, duration: 0.4 }}
                  whileHover={{ scale: 1.05, y: -5 }}
                >
                  <stat.icon className="w-6 h-6 text-primary mx-auto mb-2 group-hover:scale-110 transition-transform" />
                  <div className="text-2xl font-black text-primary">{stat.value}</div>
                  <div className="text-xs text-muted-foreground uppercase tracking-wider">{stat.label}</div>
                </motion.div>
              ))}
            </div>

            {/* Play Now CTA */}
            <motion.div 
              className="mt-12 flex items-center gap-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.2 }}
            >
              <div className="flex -space-x-3">
                {[...Array(4)].map((_, i) => (
                  <motion.div 
                    key={i} 
                    className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/60 to-primary/30 border-2 border-background flex items-center justify-center"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 1.3 + i * 0.1, type: "spring" }}
                  >
                    <User className="w-4 h-4 text-primary-foreground" />
                  </motion.div>
                ))}
              </div>
              <div>
                <div className="text-sm font-medium text-foreground">{onlineCount}</div>
                <div className="text-xs text-muted-foreground">{onlineSubtext}</div>
              </div>
            </motion.div>
          </motion.div>
        </div>

        {/* Right Side - Form */}
        <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
          <Link
            to="/"
            className="absolute top-6 left-6 lg:top-8 lg:left-auto lg:right-8 z-20 flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors group"
          >
            <motion.div 
              className="w-10 h-10 rounded-xl bg-card/80 backdrop-blur-sm border border-primary/20 flex items-center justify-center group-hover:border-primary/50 group-hover:bg-primary/10 transition-all"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
            >
              <ArrowLeft className="w-5 h-5" />
            </motion.div>
            <span className="hidden sm:inline text-sm font-medium">Voltar</span>
          </Link>

          <motion.div 
            className="w-full max-w-md"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            {/* Mobile Logo */}
            <div className="lg:hidden text-center mb-8">
              <motion.div 
                className="flex items-center justify-center gap-3 mb-4"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.5 }}
              >
                <img src={warfaceLogo} alt="Logo" className="w-12 h-12" />
                <div>
                  <h1 className="text-3xl font-black text-foreground">OBERON</h1>
                  <span className="text-sm font-bold text-primary tracking-widest">PROJECT</span>
                </div>
              </motion.div>
            </div>

            {/* Form Card */}
            <div className="relative group">
              <motion.div 
                className="absolute -inset-1 bg-gradient-to-r from-primary/30 via-primary/20 to-primary/30 rounded-3xl blur-xl opacity-50 group-hover:opacity-75 transition-opacity duration-500"
                animate={{ opacity: [0.3, 0.6, 0.3] }}
                transition={{ duration: 4, repeat: Infinity }}
              />
              
              <motion.div 
                className="relative bg-card/90 backdrop-blur-xl rounded-3xl border border-primary/20 overflow-hidden shadow-2xl"
                whileHover={{ borderColor: "hsl(var(--primary) / 0.4)" }}
                transition={{ duration: 0.3 }}
              >
                {/* Header Tabs */}
                <div className="flex border-b border-primary/10">
                  <button
                    onClick={() => setIsLogin(true)}
                    className={`flex-1 py-5 px-6 text-center font-bold uppercase tracking-wider transition-all relative ${
                      isLogin ? "text-primary" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span className="relative z-10 flex items-center justify-center gap-2">
                      <User className="w-4 h-4" />
                      Entrar
                    </span>
                    {isLogin && (
                      <motion.div 
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-primary to-transparent"
                        layoutId="tab-indicator"
                      />
                    )}
                  </button>
                  <button
                    onClick={() => setIsLogin(false)}
                    className={`flex-1 py-5 px-6 text-center font-bold uppercase tracking-wider transition-all relative ${
                      !isLogin ? "text-primary" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span className="relative z-10 flex items-center justify-center gap-2">
                      <Sparkles className="w-4 h-4" />
                      Criar Conta
                    </span>
                    {!isLogin && (
                      <motion.div 
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-primary to-transparent"
                        layoutId="tab-indicator"
                      />
                    )}
                  </button>
                </div>

                {/* Form Content */}
                <AnimatePresence mode="wait">
                  <motion.form 
                    key={isLogin ? "login" : "signup"}
                    onSubmit={handleAuth} 
                    className="p-6 lg:p-8 space-y-5"
                    initial={{ opacity: 0, x: isLogin ? -20 : 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: isLogin ? 20 : -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    {/* Welcome */}
                    <motion.div className="text-center mb-6" custom={0} variants={formItemVariants} initial="hidden" animate="visible">
                      <h2 className="text-2xl font-bold text-foreground mb-1">
                        {isLogin ? "Bem-vindo de volta!" : "Junte-se à batalha!"}
                      </h2>
                      <p className="text-sm text-muted-foreground">
                        {isLogin ? "Entre para continuar sua jornada" : "Crie sua conta e comece a jogar"}
                      </p>
                    </motion.div>

                    {/* Nick Field */}
                    {!isLogin && (
                      <motion.div className="space-y-2" custom={1} variants={formItemVariants} initial="hidden" animate="visible">
                        <Label className="text-sm font-medium text-foreground flex items-center gap-2">
                          <Gamepad2 className="w-4 h-4 text-primary" />
                          Nick do Jogo
                        </Label>
                        <Input
                          type="text" value={nick} onChange={(e) => setNick(e.target.value)}
                          required={!isLogin}
                          className="h-12 bg-background/50 border-primary/20 text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:ring-primary/20 rounded-xl pl-4"
                          placeholder="Seu nick no jogo"
                        />
                      </motion.div>
                    )}

                    {/* Email */}
                    <motion.div className="space-y-2" custom={isLogin ? 1 : 2} variants={formItemVariants} initial="hidden" animate="visible">
                      <Label className="text-sm font-medium text-foreground flex items-center gap-2">
                        <Mail className="w-4 h-4 text-primary" />
                        Email
                      </Label>
                      <Input
                        type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
                        className="h-12 bg-background/50 border-primary/20 text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:ring-primary/20 rounded-xl pl-4"
                        placeholder="seu@email.com"
                      />
                    </motion.div>

                    {/* Password */}
                    <motion.div className="space-y-2" custom={isLogin ? 2 : 3} variants={formItemVariants} initial="hidden" animate="visible">
                      <Label className="text-sm font-medium text-foreground flex items-center gap-2">
                        <Lock className="w-4 h-4 text-primary" />
                        Senha
                      </Label>
                      <div className="relative">
                        <Input
                          type={showPassword ? "text" : "password"} value={password}
                          onChange={(e) => setPassword(e.target.value)} required
                          className="h-12 bg-background/50 border-primary/20 text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:ring-primary/20 rounded-xl pl-4 pr-12"
                          placeholder="••••••••"
                        />
                        <button type="button" onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors">
                          {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                      </div>
                    </motion.div>

                    {isLogin && (
                      <motion.div className="text-right" custom={3} variants={formItemVariants} initial="hidden" animate="visible">
                        <Link to="/forgot-password" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                          Esqueceu sua senha?
                        </Link>
                      </motion.div>
                    )}

                    {/* Submit */}
                    <motion.div custom={isLogin ? 4 : 4} variants={formItemVariants} initial="hidden" animate="visible">
                      <Button
                        type="submit" disabled={loading}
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
                        <motion.div 
                          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                          initial={{ x: "-100%" }}
                          whileHover={{ x: "100%" }}
                          transition={{ duration: 0.7 }}
                        />
                      </Button>
                    </motion.div>
                  </motion.form>
                </AnimatePresence>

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
              </motion.div>
            </div>

            <p className="text-center text-muted-foreground text-xs mt-6">
              Ao continuar, você concorda com nossos{" "}
              <Link to="/eula" className="text-primary hover:underline">Termos de Uso</Link>
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
