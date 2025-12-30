import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Crosshair, Shield, Target, Zap, User, Lock, Mail, Eye, EyeOff, Gamepad2 } from "lucide-react";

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
    const gmailRegex = /^[^\s@]+@gmail\.com$/i;
    return gmailRegex.test(email);
  };

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        navigate("/");
      }
    };
    checkUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        navigate("/");
      }
    });

    // Fetch wallpaper from site settings - try login_wallpaper first, then hero_wallpaper
    const fetchWallpaper = async () => {
      try {
        // First try to get login-specific wallpaper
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

        // Fallback to hero wallpaper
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

    return () => subscription.unsubscribe();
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
          toast.error("Apenas emails @gmail.com são permitidos para cadastro");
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

  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center bg-black">
      {/* Background Image with Overlay - only show when loaded */}
      {wallpaper && !wallpaperLoading && (
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat animate-fade-in"
          style={{ backgroundImage: `url(${wallpaper})` }}
        />
      )}
      
      {/* Dark Overlay with Gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-black/90 via-black/80 to-black/90" />
      
      {/* Animated Grid Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div 
          className="absolute inset-0"
          style={{
            backgroundImage: `
              linear-gradient(rgba(220,38,38,0.3) 1px, transparent 1px),
              linear-gradient(90deg, rgba(220,38,38,0.3) 1px, transparent 1px)
            `,
            backgroundSize: '50px 50px',
            animation: 'pulse 4s ease-in-out infinite'
          }}
        />
      </div>

      {/* Scanlines Effect */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.5) 2px, rgba(0,0,0,0.5) 4px)'
        }}
      />

      {/* Floating Particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-red-500/60 rounded-full"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animation: `float ${3 + Math.random() * 4}s ease-in-out infinite`,
              animationDelay: `${Math.random() * 2}s`
            }}
          />
        ))}
      </div>

      {/* Corner Decorations */}
      <div className="absolute top-0 left-0 w-32 h-32 border-l-2 border-t-2 border-red-500/50" />
      <div className="absolute top-0 right-0 w-32 h-32 border-r-2 border-t-2 border-red-500/50" />
      <div className="absolute bottom-0 left-0 w-32 h-32 border-l-2 border-b-2 border-red-500/50" />
      <div className="absolute bottom-0 right-0 w-32 h-32 border-r-2 border-b-2 border-red-500/50" />

      {/* Main Container */}
      <div className="relative z-10 w-full max-w-md mx-4">
        {/* Logo/Header Section */}
        <div className="text-center mb-8">
          <div className="relative inline-block">
            <div className="absolute -inset-4 bg-red-500/20 blur-2xl rounded-full" />
            <div className="relative flex items-center justify-center gap-3">
              <Target className="w-12 h-12 text-red-500 animate-pulse" />
              <div>
              <h1 className="text-4xl font-black text-white tracking-wider">
                  WARFACE <span className="text-red-500">OBERON</span>
                </h1>
                <p className="text-red-400/80 text-sm font-medium tracking-[0.3em] uppercase">
                  Sistema de Acesso
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Login Card */}
        <div className="relative group">
          {/* Card Glow Effect */}
          <div className="absolute -inset-1 bg-gradient-to-r from-red-600 via-red-700 to-red-600 rounded-2xl blur-lg opacity-40 group-hover:opacity-60 transition-opacity duration-500" />
          
          <div className="relative bg-black/80 backdrop-blur-xl rounded-2xl border border-red-500/30 overflow-hidden">
            {/* Card Header */}
            <div className="relative px-8 py-6 border-b border-red-500/20">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center">
                    {isLogin ? <User className="w-5 h-5 text-white" /> : <Shield className="w-5 h-5 text-white" />}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">
                      {isLogin ? "ENTRAR" : "CRIAR CONTA"}
                    </h2>
                    <p className="text-xs text-red-400/70 uppercase tracking-wider">
                      {isLogin ? "Acesse sua conta" : "Junte-se ao combate"}
                    </p>
                  </div>
                </div>
                <Crosshair className="w-6 h-6 text-red-500/50" />
              </div>

              {/* Status Bar */}
              <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-red-500 to-transparent" />
            </div>

            {/* Form Section */}
            <form onSubmit={handleAuth} className="p-8 space-y-5">
              {/* Nick Field - Only for signup */}
              {!isLogin && (
                <div className="space-y-2">
                  <Label className="text-red-400/90 text-xs uppercase tracking-wider font-semibold flex items-center gap-2">
                    <Gamepad2 className="w-3 h-3" />
                    Nick do Jogo
                  </Label>
                  <div className="relative group/input">
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-red-500/50 to-red-600/50 rounded-lg blur opacity-0 group-focus-within/input:opacity-100 transition-opacity" />
                    <Input
                      type="text"
                      value={nick}
                      onChange={(e) => setNick(e.target.value)}
                      required={!isLogin}
                      className="relative bg-black/60 border-red-500/30 text-white placeholder:text-gray-500 focus:border-red-500 focus:ring-red-500/30 h-12 rounded-lg pl-4"
                      placeholder="Seu nick no Warface"
                    />
                  </div>
                  <p className="text-xs text-gray-500">Use o mesmo nick que você usa no jogo</p>
                </div>
              )}

              {/* Email Field */}
              <div className="space-y-2">
                <Label className="text-red-400/90 text-xs uppercase tracking-wider font-semibold flex items-center gap-2">
                  <Mail className="w-3 h-3" />
                  Email
                </Label>
                <div className="relative group/input">
                  <div className="absolute -inset-0.5 bg-gradient-to-r from-red-500/50 to-red-600/50 rounded-lg blur opacity-0 group-focus-within/input:opacity-100 transition-opacity" />
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="relative bg-black/60 border-red-500/30 text-white placeholder:text-gray-500 focus:border-red-500 focus:ring-red-500/30 h-12 rounded-lg pl-4"
                    placeholder="seu@gmail.com"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div className="space-y-2">
                <Label className="text-red-400/90 text-xs uppercase tracking-wider font-semibold flex items-center gap-2">
                  <Lock className="w-3 h-3" />
                  Senha
                </Label>
                <div className="relative group/input">
                  <div className="absolute -inset-0.5 bg-gradient-to-r from-red-500/50 to-red-600/50 rounded-lg blur opacity-0 group-focus-within/input:opacity-100 transition-opacity" />
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="relative bg-black/60 border-red-500/30 text-white placeholder:text-gray-500 focus:border-red-500 focus:ring-red-500/30 h-12 rounded-lg pl-4 pr-12"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-red-400/60 hover:text-red-400 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={loading}
                className="w-full h-14 relative overflow-hidden group/btn bg-gradient-to-r from-red-600 via-red-700 to-red-600 hover:from-red-500 hover:via-red-600 hover:to-red-500 border-0 text-white font-bold text-lg uppercase tracking-wider rounded-lg transition-all duration-300 shadow-lg shadow-red-500/30 hover:shadow-red-500/50"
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
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-700" />
              </Button>
            </form>

            {/* Footer */}
            <div className="px-8 pb-8">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-red-500/20" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-black px-4 text-xs text-gray-500 uppercase tracking-wider">ou</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsLogin(!isLogin)}
                className="mt-6 w-full py-3 text-center text-red-400 hover:text-red-300 transition-colors text-sm font-medium uppercase tracking-wider border border-red-500/20 rounded-lg hover:border-red-500/40 hover:bg-red-500/5"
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

      {/* CSS for floating animation */}
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0) translateX(0); opacity: 0.6; }
          50% { transform: translateY(-20px) translateX(10px); opacity: 1; }
        }
      `}</style>
    </div>
  );
};

export default Auth;
