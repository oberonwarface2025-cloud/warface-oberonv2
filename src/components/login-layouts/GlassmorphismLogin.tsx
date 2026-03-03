import { motion, useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, Lock, Mail, Shield, Sparkles, UserPlus, LogIn, Gamepad2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import warfaceLogo from "@/assets/warface-logo.png";

interface GlassmorphismLoginProps {
  isLogin: boolean;
  setIsLogin: (v: boolean) => void;
  email: string;
  setEmail: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  nick: string;
  setNick: (v: string) => void;
  loading: boolean;
  showPassword: boolean;
  setShowPassword: (v: boolean) => void;
  handleAuth: (e: React.FormEvent) => void;
  animationLayer?: React.ReactNode;
}

const panelTransition = { type: "spring" as const, stiffness: 120, damping: 18, mass: 0.7 };

const GlassmorphismLogin = ({
  isLogin,
  setIsLogin,
  email,
  setEmail,
  password,
  setPassword,
  nick,
  setNick,
  loading,
  showPassword,
  setShowPassword,
  handleAuth,
  animationLayer,
}: GlassmorphismLoginProps) => {
  const reduceMotion = useReducedMotion();

  return (
    <section className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div className="absolute inset-0 bg-gradient-to-br from-background via-background/90 to-card" />

      <motion.div
        className="pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full bg-primary/25 blur-3xl"
        animate={reduceMotion ? undefined : { x: [0, 35, 0], y: [0, 20, 0], scale: [1, 1.15, 1] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="pointer-events-none absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-accent/25 blur-3xl"
        animate={reduceMotion ? undefined : { x: [0, -45, 0], y: [0, -25, 0], scale: [1.05, 0.9, 1.05] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="pointer-events-none absolute left-1/2 top-1/2 h-60 w-60 -translate-x-1/2 -translate-y-1/2 rounded-full bg-secondary/20 blur-3xl"
        animate={reduceMotion ? undefined : { scale: [0.85, 1.2, 0.85], opacity: [0.4, 0.7, 0.4] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
      />

      {animationLayer}

      <Link
        to="/"
        className="absolute left-4 top-4 z-30 inline-flex items-center gap-2 rounded-xl border border-border/40 bg-card/40 px-3 py-2 text-sm text-muted-foreground backdrop-blur-xl transition-colors hover:text-foreground sm:left-6 sm:top-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar
      </Link>

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl items-center justify-center px-4 py-20">
        <div className="relative h-[620px] w-full max-w-[980px] overflow-hidden rounded-3xl border border-border/40 bg-card/35 shadow-2xl backdrop-blur-2xl">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,hsl(var(--primary)/0.18),transparent_55%)]" />

          {/* Desktop sliding layout */}
          <div className="relative hidden h-full md:block">
            <motion.form
              onSubmit={handleAuth}
              className="absolute left-0 top-0 z-20 flex h-full w-1/2 flex-col justify-center gap-4 px-10"
              animate={{ x: isLogin ? "0%" : "8%", opacity: isLogin ? 1 : 0.1 }}
              transition={panelTransition}
              style={{ pointerEvents: isLogin ? "auto" : "none" }}
            >
              <BrandHeader title="Entrar" subtitle="Acesse sua conta para continuar." />

              <Field icon={<Mail className="h-4 w-4" />} label="Email">
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="seu@email.com"
                  className="h-11 border-border/40 bg-background/55"
                />
              </Field>

              <Field icon={<Lock className="h-4 w-4" />} label="Senha">
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="••••••••"
                    className="h-11 border-border/40 bg-background/55 pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </Field>

              <Link to="/forgot-password" className="text-right text-xs text-primary hover:underline">
                Esqueceu sua senha?
              </Link>

              <Button type="submit" disabled={loading} className="h-11 font-bold">
                {loading ? "Processando..." : "Entrar"}
              </Button>
            </motion.form>

            <motion.form
              onSubmit={handleAuth}
              className="absolute right-0 top-0 z-20 flex h-full w-1/2 flex-col justify-center gap-4 px-10"
              animate={{ x: isLogin ? "-8%" : "0%", opacity: isLogin ? 0.1 : 1 }}
              transition={panelTransition}
              style={{ pointerEvents: isLogin ? "none" : "auto" }}
            >
              <BrandHeader title="Criar conta" subtitle="Cadastre-se e entre na batalha." />

              <Field icon={<Gamepad2 className="h-4 w-4" />} label="Nick do jogo">
                <Input
                  type="text"
                  value={nick}
                  onChange={(e) => setNick(e.target.value)}
                  required={!isLogin}
                  placeholder="Seu nick"
                  className="h-11 border-border/40 bg-background/55"
                />
              </Field>

              <Field icon={<Mail className="h-4 w-4" />} label="Email">
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="seu@email.com"
                  className="h-11 border-border/40 bg-background/55"
                />
              </Field>

              <Field icon={<Lock className="h-4 w-4" />} label="Senha">
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="••••••••"
                    className="h-11 border-border/40 bg-background/55 pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </Field>

              <Button type="submit" disabled={loading} className="h-11 font-bold">
                {loading ? "Processando..." : "Criar conta"}
              </Button>
            </motion.form>

            <motion.aside
              className="absolute inset-y-0 left-1/2 z-30 w-1/2 p-3"
              animate={{ x: isLogin ? "0%" : "-100%" }}
              transition={panelTransition}
            >
              <div className="flex h-full flex-col items-center justify-center rounded-[1.3rem] border border-primary/40 bg-gradient-to-br from-primary/80 via-primary to-accent/80 p-10 text-primary-foreground">
                <motion.img
                  src={warfaceLogo}
                  alt="OBERON"
                  className="mb-6 h-16 w-16"
                  animate={reduceMotion ? undefined : { y: [0, -5, 0], rotate: [0, 4, 0] }}
                  transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
                />

                <h1 className="text-center text-3xl font-black tracking-tight">OBERON PROJECT</h1>
                <p className="mt-3 max-w-sm text-center text-sm text-primary-foreground/90">
                  {isLogin
                    ? "Novo por aqui? Crie sua conta e desbloqueie seu painel em segundos."
                    : "Já tem conta? Volte para o login e continue exatamente de onde parou."}
                </p>

                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setIsLogin(!isLogin)}
                  className="mt-8 min-w-44 border border-primary-foreground/30 bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/20"
                >
                  {isLogin ? (
                    <>
                      <UserPlus className="mr-2 h-4 w-4" /> Criar Conta
                    </>
                  ) : (
                    <>
                      <LogIn className="mr-2 h-4 w-4" /> Fazer Login
                    </>
                  )}
                </Button>
              </div>
            </motion.aside>
          </div>

          {/* Mobile layout */}
          <div className="relative flex h-full flex-col px-6 py-8 md:hidden">
            <div className="mb-5 flex items-center justify-center gap-3">
              <img src={warfaceLogo} alt="OBERON" className="h-10 w-10" />
              <h1 className="text-xl font-black">OBERON PROJECT</h1>
            </div>

            <div className="mb-4 grid grid-cols-2 rounded-xl bg-background/40 p-1">
              <button
                type="button"
                onClick={() => setIsLogin(true)}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${isLogin ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={() => setIsLogin(false)}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${!isLogin ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
              >
                Criar Conta
              </button>
            </div>

            <form onSubmit={handleAuth} className="space-y-4">
              <BrandHeader title={isLogin ? "Entrar" : "Criar conta"} subtitle="" compact />

              {!isLogin && (
                <Field icon={<Gamepad2 className="h-4 w-4" />} label="Nick do jogo">
                  <Input
                    type="text"
                    value={nick}
                    onChange={(e) => setNick(e.target.value)}
                    required={!isLogin}
                    placeholder="Seu nick"
                    className="h-11 border-border/40 bg-background/55"
                  />
                </Field>
              )}

              <Field icon={<Mail className="h-4 w-4" />} label="Email">
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="seu@email.com"
                  className="h-11 border-border/40 bg-background/55"
                />
              </Field>

              <Field icon={<Lock className="h-4 w-4" />} label="Senha">
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="••••••••"
                    className="h-11 border-border/40 bg-background/55 pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </Field>

              <Button type="submit" disabled={loading} className="h-11 w-full font-bold">
                {loading ? "Processando..." : isLogin ? "Entrar" : "Criar conta"}
              </Button>
            </form>
          </div>
        </div>

        <div className="absolute bottom-6 left-1/2 z-20 -translate-x-1/2 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Shield className="h-3 w-3 text-primary" /> Dados protegidos
          </span>
          <span className="mx-2">•</span>
          <Link to="/eula" className="hover:text-foreground hover:underline">
            Termos de uso
          </Link>
        </div>
      </div>
    </section>
  );
};

const BrandHeader = ({ title, subtitle, compact = false }: { title: string; subtitle: string; compact?: boolean }) => (
  <header className={compact ? "mb-1" : "mb-2"}>
    <h2 className="text-3xl font-black tracking-tight">{title}</h2>
    {subtitle ? <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p> : null}
  </header>
);

const Field = ({ label, icon, children }: { label: string; icon: React.ReactNode; children: React.ReactNode }) => (
  <div className="space-y-1.5">
    <Label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
      <span className="text-primary">{icon}</span>
      {label}
    </Label>
    {children}
  </div>
);

export default GlassmorphismLogin;
