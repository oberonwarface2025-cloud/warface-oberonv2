import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Mail, Loader2, KeyRound, Crosshair, Shield, User, Lock, ArrowLeft } from "lucide-react";

// General email validation for login
const emailSchema = z.string().email({ message: "Email inválido" });

// Only allow @gmail.com emails for new signups
const gmailSchema = z.string().email({ message: "Email inválido" }).refine(
  (email) => email.toLowerCase().endsWith("@gmail.com"),
  { message: "Apenas emails @gmail.com são permitidos" }
);

const passwordSchema = z.string().min(6, { message: "Senha deve ter pelo menos 6 caracteres" });
const nickSchema = z.string().min(3, { message: "Nick deve ter pelo menos 3 caracteres" }).max(20, { message: "Nick deve ter no máximo 20 caracteres" });

const Auth = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [nick, setNick] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string; nick?: string; confirmPassword?: string }>({});
  const [isLoading, setIsLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetEmailError, setResetEmailError] = useState("");
  const [activeTab, setActiveTab] = useState<"signin" | "signup">("signin");
  const { signIn, user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setShowResetPassword(true);
      }
    });

    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    const type = hashParams.get('type');
    const accessToken = hashParams.get('access_token');
    
    if (type === 'recovery' && accessToken) {
      setShowResetPassword(true);
      window.history.replaceState(null, '', window.location.pathname);
    }

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (user && !showResetPassword) {
      navigate("/");
    }
  }, [user, navigate, showResetPassword]);

  const validateLoginForm = () => {
    const newErrors: { email?: string; password?: string } = {};

    const emailResult = emailSchema.safeParse(email);
    if (!emailResult.success) {
      newErrors.email = emailResult.error.errors[0].message;
    }

    const passwordResult = passwordSchema.safeParse(password);
    if (!passwordResult.success) {
      newErrors.password = passwordResult.error.errors[0].message;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateSignupForm = () => {
    const newErrors: { email?: string; password?: string; nick?: string } = {};

    const emailResult = gmailSchema.safeParse(email);
    if (!emailResult.success) {
      newErrors.email = emailResult.error.errors[0].message;
    }

    const passwordResult = passwordSchema.safeParse(password);
    if (!passwordResult.success) {
      newErrors.password = passwordResult.error.errors[0].message;
    }

    const nickResult = nickSchema.safeParse(nick);
    if (!nickResult.success) {
      newErrors.nick = nickResult.error.errors[0].message;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateLoginForm()) return;

    setIsLoading(true);
    const { error } = await signIn(email, password);
    setIsLoading(false);

    if (!error) {
      navigate("/");
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateSignupForm()) return;

    setIsLoading(true);
    const redirectUrl = `${window.location.origin}/auth`;

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          nick: nick,
        },
      },
    });

    setIsLoading(false);

    if (error) {
      toast({
        title: "Erro ao registrar",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Verifique seu email!",
        description: "Enviamos um link de confirmação para o seu email. Clique nele para ativar sua conta.",
      });
      setPassword("");
      setNick("");
      setEmail("");
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetEmailError("");

    const emailResult = emailSchema.safeParse(resetEmail);
    if (!emailResult.success) {
      setResetEmailError(emailResult.error.errors[0].message);
      return;
    }

    setIsLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
      redirectTo: `${window.location.origin}/auth`,
    });
    setIsLoading(false);

    if (error) {
      toast({
        title: "Erro ao enviar email",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Email enviado!",
        description: "Verifique sua caixa de entrada para redefinir sua senha.",
      });
      setShowForgotPassword(false);
      setResetEmail("");
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: { password?: string; confirmPassword?: string } = {};

    const passwordResult = passwordSchema.safeParse(password);
    if (!passwordResult.success) {
      newErrors.password = passwordResult.error.errors[0].message;
    }

    if (password !== confirmPassword) {
      newErrors.confirmPassword = "As senhas não coincidem";
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setIsLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setIsLoading(false);

    if (error) {
      toast({
        title: "Erro ao redefinir senha",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Senha alterada!",
        description: "Sua senha foi redefinida com sucesso.",
      });
      setShowResetPassword(false);
      setPassword("");
      setConfirmPassword("");
      navigate("/");
    }
  };

  // Background component with FPS aesthetics
  const FPSBackground = () => (
    <div className="fixed inset-0 overflow-hidden">
      {/* Dark gradient base */}
      <div className="absolute inset-0 bg-gradient-to-br from-background via-background to-primary/10" />
      
      {/* Grid pattern */}
      <div 
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage: `
            linear-gradient(hsl(var(--primary) / 0.3) 1px, transparent 1px),
            linear-gradient(90deg, hsl(var(--primary) / 0.3) 1px, transparent 1px)
          `,
          backgroundSize: '50px 50px'
        }}
      />
      
      {/* Scanlines */}
      <div className="absolute inset-0 scanlines pointer-events-none" />
      
      {/* Corner decorations */}
      <div className="absolute top-0 left-0 w-32 h-32 border-l-2 border-t-2 border-primary/30" />
      <div className="absolute top-0 right-0 w-32 h-32 border-r-2 border-t-2 border-primary/30" />
      <div className="absolute bottom-0 left-0 w-32 h-32 border-l-2 border-b-2 border-primary/30" />
      <div className="absolute bottom-0 right-0 w-32 h-32 border-r-2 border-b-2 border-primary/30" />
      
      {/* Floating particles */}
      <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-primary/50 rounded-full animate-pulse" />
      <div className="absolute top-3/4 right-1/4 w-1 h-1 bg-primary/30 rounded-full animate-pulse" style={{ animationDelay: '0.5s' }} />
      <div className="absolute top-1/2 left-1/3 w-1.5 h-1.5 bg-primary/40 rounded-full animate-pulse" style={{ animationDelay: '1s' }} />
    </div>
  );

  // Tactical input component
  const TacticalInput = ({ 
    id, 
    type, 
    value, 
    onChange, 
    placeholder, 
    error, 
    icon: Icon,
    label 
  }: {
    id: string;
    type: string;
    value: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    placeholder?: string;
    error?: string;
    icon: React.ElementType;
    label: string;
  }) => (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-xs uppercase tracking-widest text-muted-foreground font-medium">
        {label}
      </Label>
      <div className="relative group">
        <div className="absolute left-0 top-0 bottom-0 w-10 flex items-center justify-center bg-primary/10 border-r border-primary/30">
          <Icon className="w-4 h-4 text-primary" />
        </div>
        <Input
          id={id}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={`pl-12 h-12 bg-background/50 border-primary/30 focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all ${
            error ? "border-destructive" : ""
          }`}
        />
        <div className="absolute right-0 top-0 w-2 h-2 border-t border-r border-primary/50 opacity-0 group-focus-within:opacity-100 transition-opacity" />
        <div className="absolute right-0 bottom-0 w-2 h-2 border-b border-r border-primary/50 opacity-0 group-focus-within:opacity-100 transition-opacity" />
      </div>
      {error && (
        <p className="text-xs text-destructive flex items-center gap-1">
          <span className="w-1 h-1 bg-destructive rounded-full" />
          {error}
        </p>
      )}
    </div>
  );

  // Tactical button component
  const TacticalButton = ({ 
    children, 
    isLoading, 
    type = "submit",
    onClick,
    variant = "primary"
  }: { 
    children: React.ReactNode; 
    isLoading?: boolean;
    type?: "submit" | "button";
    onClick?: () => void;
    variant?: "primary" | "ghost";
  }) => (
    <Button 
      type={type}
      onClick={onClick}
      disabled={isLoading}
      className={`
        w-full h-12 relative overflow-hidden group
        ${variant === "primary" 
          ? "bg-primary hover:bg-primary/90 text-primary-foreground font-bold uppercase tracking-wider" 
          : "bg-transparent hover:bg-primary/10 text-muted-foreground hover:text-foreground border border-primary/30"
        }
        transition-all duration-300
      `}
    >
      {/* Corner accents */}
      <span className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-primary-foreground/30" />
      <span className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-primary-foreground/30" />
      
      {/* Hover effect */}
      <span className="absolute inset-0 bg-gradient-to-r from-transparent via-primary-foreground/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500" />
      
      {isLoading ? (
        <Loader2 className="w-5 h-5 animate-spin" />
      ) : (
        <span className="relative z-10 flex items-center justify-center gap-2">
          {children}
        </span>
      )}
    </Button>
  );

  if (showResetPassword) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12 relative">
        <FPSBackground />
        
        <div className="w-full max-w-md relative z-10">
          {/* Header decoration */}
          <div className="flex items-center justify-center gap-3 mb-8">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent to-primary/50" />
            <KeyRound className="w-8 h-8 text-primary animate-pulse" />
            <div className="h-px flex-1 bg-gradient-to-l from-transparent to-primary/50" />
          </div>

          <div className="bg-card/80 backdrop-blur-xl border border-primary/20 p-8 relative">
            {/* HUD brackets */}
            <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-primary" />
            <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-primary" />
            <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-primary" />
            <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-primary" />

            <div className="text-center mb-6">
              <h1 className="text-2xl font-bold tracking-wider text-foreground mb-2">
                NOVA SENHA
              </h1>
              <p className="text-sm text-muted-foreground">
                Digite sua nova senha abaixo
              </p>
            </div>

            <form onSubmit={handleResetPassword} className="space-y-5">
              <TacticalInput
                id="new-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                error={errors.password}
                icon={Lock}
                label="Nova Senha"
              />
              
              <TacticalInput
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                error={errors.confirmPassword}
                icon={Lock}
                label="Confirmar Senha"
              />

              <TacticalButton isLoading={isLoading}>
                <Shield className="w-4 h-4" />
                SALVAR SENHA
              </TacticalButton>
            </form>
          </div>
        </div>
      </div>
    );
  }

  if (showForgotPassword) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12 relative">
        <FPSBackground />
        
        <div className="w-full max-w-md relative z-10">
          <div className="flex items-center justify-center gap-3 mb-8">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent to-primary/50" />
            <Mail className="w-8 h-8 text-primary animate-pulse" />
            <div className="h-px flex-1 bg-gradient-to-l from-transparent to-primary/50" />
          </div>

          <div className="bg-card/80 backdrop-blur-xl border border-primary/20 p-8 relative">
            <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-primary" />
            <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-primary" />
            <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-primary" />
            <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-primary" />

            <div className="text-center mb-6">
              <h1 className="text-2xl font-bold tracking-wider text-foreground mb-2">
                RECUPERAR SENHA
              </h1>
              <p className="text-sm text-muted-foreground">
                Digite seu email para recuperação
              </p>
            </div>

            <form onSubmit={handleForgotPassword} className="space-y-5">
              <TacticalInput
                id="reset-email"
                type="email"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="soldado@gmail.com"
                error={resetEmailError}
                icon={Mail}
                label="Email"
              />

              <TacticalButton isLoading={isLoading}>
                <Mail className="w-4 h-4" />
                ENVIAR LINK
              </TacticalButton>

              <TacticalButton 
                type="button" 
                variant="ghost"
                onClick={() => {
                  setShowForgotPassword(false);
                  setResetEmail("");
                  setResetEmailError("");
                }}
              >
                <ArrowLeft className="w-4 h-4" />
                VOLTAR
              </TacticalButton>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 relative">
      <FPSBackground />
      
      <div className="w-full max-w-md relative z-10">
        {/* Logo/Title */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent to-primary/50" />
            <Crosshair className="w-10 h-10 text-primary cyber-glow" />
            <div className="h-px flex-1 bg-gradient-to-l from-transparent to-primary/50" />
          </div>
          <h1 className="text-4xl font-black tracking-[0.2em] text-foreground mb-2">
            WARFACE
          </h1>
          <p className="text-primary font-bold tracking-[0.3em] text-sm">
            OBERON
          </p>
        </div>

        {/* Tab selector */}
        <div className="flex mb-6 bg-background/50 border border-primary/20 p-1">
          <button
            type="button"
            onClick={() => {
              setActiveTab("signin");
              setErrors({});
            }}
            className={`flex-1 py-3 text-sm font-bold uppercase tracking-wider transition-all relative ${
              activeTab === "signin"
                ? "text-primary-foreground bg-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {activeTab === "signin" && (
              <>
                <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-primary-foreground/50" />
                <span className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-primary-foreground/50" />
              </>
            )}
            LOGIN
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("signup");
              setErrors({});
            }}
            className={`flex-1 py-3 text-sm font-bold uppercase tracking-wider transition-all relative ${
              activeTab === "signup"
                ? "text-primary-foreground bg-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {activeTab === "signup" && (
              <>
                <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-primary-foreground/50" />
                <span className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-primary-foreground/50" />
              </>
            )}
            REGISTRAR
          </button>
        </div>

        {/* Form container */}
        <div className="bg-card/80 backdrop-blur-xl border border-primary/20 p-8 relative">
          {/* HUD brackets */}
          <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-primary" />
          <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-primary" />
          <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-primary" />
          <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-primary" />

          {/* Status bar */}
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-6 pb-4 border-b border-primary/20">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 bg-primary rounded-full animate-pulse" />
              SISTEMA ONLINE
            </span>
            <span className="font-mono">v2.0.1</span>
          </div>

          {activeTab === "signin" ? (
            <form onSubmit={handleSignIn} className="space-y-5">
              <TacticalInput
                id="signin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="soldado@gmail.com"
                error={errors.email}
                icon={Mail}
                label="Email"
              />
              
              <TacticalInput
                id="signin-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                error={errors.password}
                icon={Lock}
                label="Senha"
              />

              <TacticalButton isLoading={isLoading}>
                <Crosshair className="w-4 h-4" />
                ENTRAR NA BATALHA
              </TacticalButton>

              <button
                type="button"
                className="w-full text-xs text-muted-foreground hover:text-primary transition-colors uppercase tracking-wider"
                onClick={() => setShowForgotPassword(true)}
              >
                Esqueci minha senha
              </button>
            </form>
          ) : (
            <form onSubmit={handleSignUp} className="space-y-5">
              <TacticalInput
                id="signup-nick"
                type="text"
                value={nick}
                onChange={(e) => setNick(e.target.value)}
                placeholder="SeuNickNoJogo"
                error={errors.nick}
                icon={User}
                label="Nick do Jogo"
              />

              <TacticalInput
                id="signup-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="soldado@gmail.com"
                error={errors.email}
                icon={Mail}
                label="Email (Gmail)"
              />
              
              <TacticalInput
                id="signup-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                error={errors.password}
                icon={Lock}
                label="Senha"
              />

              <TacticalButton isLoading={isLoading}>
                <Shield className="w-4 h-4" />
                ALISTAR-SE
              </TacticalButton>

              <p className="text-xs text-muted-foreground text-center">
                Um email de confirmação será enviado para ativar sua conta.
              </p>
            </form>
          )}
        </div>

        {/* Footer decoration */}
        <div className="mt-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <div className="w-8 h-px bg-primary/30" />
          <span className="uppercase tracking-widest">Área Restrita</span>
          <div className="w-8 h-px bg-primary/30" />
        </div>
      </div>
    </div>
  );
};

export default Auth;
