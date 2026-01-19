import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "sonner";
import { Crosshair, Shield, Target, Zap, User, Lock, Mail, Eye, EyeOff, Gamepad2, Users, Trophy, Swords, Star, ArrowLeft } from "lucide-react";

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nick, setNick] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [wallpaper, setWallpaper] = useState<string | null>(null);
  const [wallpaperLoading, setWallpaperLoading] = useState(true);
  const navigate = useNavigate();

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  useEffect(() => {
    let isMounted = true;
    
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session && isMounted) {
        navigate("/", { replace: true });
      }
    };
    checkUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      // Only redirect on actual sign-in events, not on initial load
      if (session && isMounted && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED')) {
        navigate("/", { replace: true });
      }
    });

    const fetchWallpaper = async () => {
      try {
        const { data: loginWallpaper } = await supabase
          .from("site_settings")
          .select("value")
          .eq("key", "login_wallpaper")
          .maybeSingle();
        
        if (loginWallpaper?.value) {
          setWallpaper(loginWallpaper.value);
          setWallpaperLoading(false);
          return;
        }

        const { data: heroWallpaper } = await supabase
          .from("site_settings")
          .select("value")
          .eq("key", "hero_wallpaper")
          .maybeSingle();
        
        if (heroWallpaper?.value) {
          setWallpaper(heroWallpaper.value);
        }
      } catch (error) {
        console.error("Error fetching wallpaper:", error);
      } finally {
        setWallpaperLoading(false);
      }
    };
    fetchWallpaper();

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [navigate]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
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
        
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              nick: nick.trim()
            }
          }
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

  const features = [
    { icon: Users, label: "Comunidade Ativa", desc: "Milhares de jogadores online" },
    { icon: Trophy, label: "Ranqueadas", desc: "Competições e torneios" },
    { icon: Swords, label: "Arsenal Completo", desc: "Centenas de armas" },
    { icon: Star, label: "Eventos", desc: "Recompensas exclusivas" },
  ];

  return (
    <div className="min-h-screen relative overflow-hidden flex bg-black">
      {/* ========== LEFT SIDE - Game Info (Desktop Only) ========== */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-3/5 relative flex-col justify-center items-center p-12">
        {/* Background Image */}
        {wallpaper && !wallpaperLoading && (
          <div 
            className="absolute inset-0 bg-cover bg-center bg-no-repeat animate-fade-in"
            style={{ backgroundImage: `url(${wallpaper})` }}
          />
        )}
        
        {/* Overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/40 via-black/60 to-black" />
        
        {/* Animated Grid */}
        <div className="absolute inset-0 opacity-10">
          <div 
            className="absolute inset-0"
            style={{
              backgroundImage: `
                linear-gradient(rgba(220,38,38,0.3) 1px, transparent 1px),
                linear-gradient(90deg, rgba(220,38,38,0.3) 1px, transparent 1px)
              `,
              backgroundSize: '60px 60px',
            }}
          />
        </div>

        {/* Content */}
        <div className="relative z-10 max-w-lg text-left">
          {/* Logo */}
          <div className="mb-8">
            <div className="flex items-center gap-4 mb-6">
              <div className="relative">
                <div className="absolute -inset-3 bg-red-500/30 blur-xl rounded-full" />
                <Target className="relative w-16 h-16 text-red-500" />
              </div>
              <div>
                <h1 className="text-5xl xl:text-6xl font-black text-white tracking-tight">
                  WARFACE
                </h1>
                <h2 className="text-4xl xl:text-5xl font-black text-red-500 tracking-tight -mt-1">
                  OBERON
                </h2>
              </div>
            </div>
            <p className="text-xl text-gray-300 leading-relaxed">
              Entre na batalha. Domine o campo de guerra. 
              <span className="text-red-400"> Sua jornada começa aqui.</span>
            </p>
          </div>

          {/* Features Grid */}
          <div className="grid grid-cols-2 gap-4 mt-10">
            {features.map((feature, index) => (
              <div 
                key={index}
                className="group p-4 bg-black/40 backdrop-blur-sm border border-red-500/20 rounded-xl hover:border-red-500/50 transition-all duration-300"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <feature.icon className="w-8 h-8 text-red-500 mb-2 group-hover:scale-110 transition-transform" />
                <h3 className="text-white font-bold text-sm">{feature.label}</h3>
                <p className="text-gray-400 text-xs mt-1">{feature.desc}</p>
              </div>
            ))}
          </div>

          {/* Stats */}
          <div className="flex gap-8 mt-10 pt-8 border-t border-red-500/20">
            <div>
              <div className="text-3xl font-black text-red-500">10K+</div>
              <div className="text-xs text-gray-400 uppercase tracking-wider">Jogadores</div>
            </div>
            <div>
              <div className="text-3xl font-black text-red-500">500+</div>
              <div className="text-xs text-gray-400 uppercase tracking-wider">Armas</div>
            </div>
            <div>
              <div className="text-3xl font-black text-red-500">24/7</div>
              <div className="text-xs text-gray-400 uppercase tracking-wider">Online</div>
            </div>
          </div>
        </div>

        {/* Decorative Elements */}
        <div className="absolute top-8 left-8 w-24 h-24 border-l-2 border-t-2 border-red-500/40" />
        <div className="absolute bottom-8 left-8 w-24 h-24 border-l-2 border-b-2 border-red-500/40" />
      </div>

      {/* ========== RIGHT SIDE - Login Form ========== */}
      <div className="w-full lg:w-1/2 xl:w-2/5 relative flex items-center justify-center p-6 lg:p-12">
        {/* Background for mobile */}
        <div className="lg:hidden absolute inset-0">
          {wallpaper && !wallpaperLoading && (
            <div 
              className="absolute inset-0 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${wallpaper})` }}
            />
          )}
          <div className="absolute inset-0 bg-black/85" />
        </div>

        {/* Desktop dark background */}
        <div className="hidden lg:block absolute inset-0 bg-gradient-to-br from-gray-950 via-black to-gray-950" />
        
        {/* Subtle pattern - tactical grid */}
        <div className="absolute inset-0 opacity-[0.03]">
          <div 
            className="absolute inset-0"
            style={{
              backgroundImage: `radial-gradient(circle at 1px 1px, rgba(127,29,29,0.8) 1px, transparent 0)`,
              backgroundSize: '20px 20px',
            }}
          />
        </div>

        {/* Floating Particles - darker red */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {[...Array(12)].map((_, i) => (
            <div
              key={i}
              className="absolute w-1 h-1 bg-red-900/40 rounded-full"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animation: `float ${3 + Math.random() * 4}s ease-in-out infinite`,
                animationDelay: `${Math.random() * 2}s`
              }}
            />
          ))}
        </div>

        {/* Corner Decorations - darker tactical red */}
        <div className="absolute top-6 right-6 w-20 h-20 border-r-2 border-t-2 border-red-900/40" />
        <div className="absolute bottom-6 right-6 w-20 h-20 border-r-2 border-b-2 border-red-900/40" />

        {/* Back Button */}
        <Link
          to="/"
          className="absolute top-6 left-6 lg:top-8 lg:left-8 z-20 flex items-center gap-2 text-gray-400 hover:text-red-500 transition-colors group"
        >
          <div className="w-10 h-10 rounded-lg bg-black/50 border border-red-900/40 flex items-center justify-center group-hover:border-red-800/60 group-hover:bg-red-950/20 transition-all">
            <ArrowLeft className="w-5 h-5" />
          </div>
          <span className="hidden sm:inline text-sm font-medium uppercase tracking-wider">Voltar</span>
        </Link>

        {/* Form Container */}
        <div className="relative z-10 w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden text-center mb-8">
            <div className="relative inline-block">
              <div className="absolute -inset-4 bg-red-950/30 blur-2xl rounded-full" />
              <div className="relative flex items-center justify-center gap-3">
                <Target className="w-10 h-10 text-red-600" />
                <div>
                  <h1 className="text-3xl font-black text-white tracking-wider">
                    WARFACE <span className="text-red-600">OBERON</span>
                  </h1>
                </div>
              </div>
            </div>
          </div>

          {/* Desktop Title */}
          <div className="hidden lg:block mb-8">
            <h2 className="text-3xl font-black text-white mb-2">
              {isLogin ? "BEM-VINDO DE VOLTA" : "JUNTE-SE A NÓS"}
            </h2>
            <p className="text-gray-400">
              {isLogin ? "Entre para acessar sua conta" : "Crie sua conta e entre na batalha"}
            </p>
          </div>

          {/* Login Card */}
          <div className="relative group">
            {/* Card Glow - darker tactical */}
            <div className="absolute -inset-1 bg-gradient-to-r from-red-950/40 via-red-900/30 to-red-950/40 rounded-2xl blur-lg opacity-50 group-hover:opacity-70 transition-opacity duration-500" />
            
            <div className="relative bg-gray-950/90 lg:bg-gray-950/95 backdrop-blur-xl rounded-2xl border border-red-900/30 overflow-hidden">
              {/* Card Header */}
              <div className="relative px-6 lg:px-8 py-5 border-b border-red-900/20 bg-gradient-to-r from-red-950/20 via-transparent to-red-950/20">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-red-800 to-red-950 flex items-center justify-center border border-red-700/30">
                      {isLogin ? <User className="w-5 h-5 text-red-100" /> : <Shield className="w-5 h-5 text-red-100" />}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-white">
                        {isLogin ? "ENTRAR" : "CRIAR CONTA"}
                      </h3>
                      <p className="text-xs text-red-400/60 uppercase tracking-wider">
                        {isLogin ? "Acesse sua conta" : "Junte-se ao combate"}
                      </p>
                    </div>
                  </div>
                  <Crosshair className="w-5 h-5 text-red-800/50" />
                </div>
                <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-red-800/50 to-transparent" />
              </div>

              {/* Form */}
              <form onSubmit={handleAuth} className="p-6 lg:p-8 space-y-4">
                {/* Nick Field - Signup only */}
                {!isLogin && (
                  <div className="space-y-2">
                    <Label className="text-gray-400 text-xs uppercase tracking-wider font-semibold flex items-center gap-2">
                      <Gamepad2 className="w-3 h-3 text-red-700" />
                      Nick do Jogo
                    </Label>
                    <div className="relative group/input">
                      <div className="absolute -inset-0.5 bg-gradient-to-r from-red-900/30 to-red-800/30 rounded-lg blur opacity-0 group-focus-within/input:opacity-100 transition-opacity" />
                      <Input
                        type="text"
                        value={nick}
                        onChange={(e) => setNick(e.target.value)}
                        required={!isLogin}
                        className="relative bg-gray-950/80 border-red-900/30 text-white placeholder:text-gray-600 focus:border-red-800/60 focus:ring-red-900/20 h-12 rounded-lg pl-4"
                        placeholder="Seu nick no Warface"
                      />
                    </div>
                  </div>
                )}

                {/* Email */}
                <div className="space-y-2">
                  <Label className="text-gray-400 text-xs uppercase tracking-wider font-semibold flex items-center gap-2">
                    <Mail className="w-3 h-3 text-red-700" />
                    Email
                  </Label>
                  <div className="relative group/input">
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-red-900/30 to-red-800/30 rounded-lg blur opacity-0 group-focus-within/input:opacity-100 transition-opacity" />
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="relative bg-gray-950/80 border-red-900/30 text-white placeholder:text-gray-600 focus:border-red-800/60 focus:ring-red-900/20 h-12 rounded-lg pl-4"
                      placeholder="seu@gmail.com"
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="space-y-2">
                  <Label className="text-gray-400 text-xs uppercase tracking-wider font-semibold flex items-center gap-2">
                    <Lock className="w-3 h-3 text-red-700" />
                    Senha
                  </Label>
                  <div className="relative group/input">
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-red-900/30 to-red-800/30 rounded-lg blur opacity-0 group-focus-within/input:opacity-100 transition-opacity" />
                    <Input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="relative bg-gray-950/80 border-red-900/30 text-white placeholder:text-gray-600 focus:border-red-800/60 focus:ring-red-900/20 h-12 rounded-lg pl-4 pr-12"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-red-600 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {/* Submit */}
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 lg:h-14 relative overflow-hidden group/btn bg-gradient-to-r from-red-900 via-red-800 to-red-900 hover:from-red-800 hover:via-red-700 hover:to-red-800 border border-red-700/30 text-white font-bold text-base lg:text-lg uppercase tracking-wider rounded-lg transition-all duration-300 shadow-lg shadow-red-950/50 hover:shadow-red-900/40 mt-6"
                >
                  <span className="relative z-10 flex items-center justify-center gap-3">
                    {loading ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Processando...
                      </>
                    ) : (
                      <>
                        <Zap className="w-5 h-5" />
                        {isLogin ? "Entrar" : "Criar Conta"}
                      </>
                    )}
                  </span>
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-700" />
                </Button>

                {/* Forgot Password Link - Login only */}
                {isLogin && (
                  <div className="text-center mt-4">
                    <Link
                      to="/forgot-password"
                      className="text-sm text-gray-400 hover:text-red-500 transition-colors"
                    >
                      Esqueceu sua senha?
                    </Link>
                  </div>
                )}
              </form>

              {/* Footer */}
              <div className="px-6 lg:px-8 pb-6 lg:pb-8">
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-red-900/20" />
                  </div>
                  <div className="relative flex justify-center">
                    <span className="bg-gray-950 px-4 text-xs text-gray-600 uppercase tracking-wider">ou</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsLogin(!isLogin)}
                  className="mt-5 w-full py-3 text-center text-gray-400 hover:text-white transition-colors text-sm font-medium uppercase tracking-wider border border-red-900/20 rounded-lg hover:border-red-800/40 hover:bg-red-950/20"
                >
                  {isLogin ? "Criar nova conta" : "Já tenho uma conta"}
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Info */}
          <p className="text-center text-gray-500 text-xs mt-6 uppercase tracking-wider">
            Conexão segura • Dados criptografados
          </p>
        </div>
      </div>

      {/* CSS for floating animation */}
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0) translateX(0); opacity: 0.5; }
          50% { transform: translateY(-20px) translateX(10px); opacity: 1; }
        }
      `}</style>
    </div>
  );
};

export default Auth;
