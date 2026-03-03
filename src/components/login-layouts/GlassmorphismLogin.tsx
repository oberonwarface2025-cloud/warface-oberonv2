import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { Eye, EyeOff, Mail, Lock, User, Gamepad2 } from "lucide-react";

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

const GlassmorphismLogin = ({
  isLogin, setIsLogin, email, setEmail, password, setPassword,
  nick, setNick, loading, showPassword, setShowPassword, handleAuth,
  animationLayer,
}: GlassmorphismLoginProps) => {
  return (
    <div
      className="relative flex min-h-screen items-center justify-center overflow-hidden"
      style={{ background: "linear-gradient(135deg, #2e003e, #6a0572)" }}
    >
      {/* Blurred background radial shapes */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          width: "120%",
          height: "120%",
          background:
            "radial-gradient(circle at 20% 30%, #a32cc4, transparent 60%), radial-gradient(circle at 80% 70%, #6a0572, transparent 60%)",
          filter: "blur(80px)",
        }}
      />

      {animationLayer}

      {/* Glass wrapper */}
      <div className="relative z-10 w-full max-w-[400px] px-5">
        <AnimatePresence mode="wait">
          {isLogin ? (
            <motion.form
              key="login"
              onSubmit={handleAuth}
              initial={{ opacity: 0, x: 60 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -60 }}
              transition={{ duration: 0.4, ease: "easeInOut" }}
              className="rounded-[20px] border border-white/15 p-10 text-center"
              style={{
                backdropFilter: "blur(15px)",
                WebkitBackdropFilter: "blur(15px)",
                background: "rgba(255, 255, 255, 0.06)",
                boxShadow: "0 4px 40px rgba(0,0,0,0.3)",
              }}
            >
              <h2 className="mb-2 text-[2rem] font-semibold text-white">Login</h2>
              <p className="mb-6 text-[0.95rem] text-[#ddd]">
                Bem-vindo de volta! Insira suas credenciais para continuar.
              </p>

              <GlassInput
                icon={<Mail className="h-4 w-4" />}
                type="email"
                placeholder="Endereço de Email"
                value={email}
                onChange={setEmail}
                required
              />
              <GlassInput
                icon={<Lock className="h-4 w-4" />}
                type={showPassword ? "text" : "password"}
                placeholder="Senha"
                value={password}
                onChange={setPassword}
                required
                trailing={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="ml-auto cursor-pointer text-[#ccc] hover:text-white"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
              />

              <button
                type="submit"
                disabled={loading}
                className="mt-2 w-full cursor-pointer rounded-[10px] border-none py-3 text-base font-bold text-white transition-transform hover:scale-[1.02] disabled:opacity-60"
                style={{
                  background: "linear-gradient(to right, #9b2df5, #a32cc4)",
                  boxShadow: "0 0 10px rgba(163,44,196,0.3)",
                }}
              >
                {loading ? "Processando..." : "Entrar"}
              </button>

              <div className="mt-4 text-sm text-[#ccc]">
                Novo por aqui?{" "}
                <button
                  type="button"
                  onClick={() => setIsLogin(false)}
                  className="cursor-pointer border-none bg-transparent font-bold text-[#a32cc4] underline hover:text-[#c850f0]"
                >
                  Criar uma conta
                </button>
              </div>

              <Link
                to="/forgot-password"
                className="mt-2 inline-block text-xs text-[#ccc] hover:text-white hover:underline"
              >
                Esqueceu a senha?
              </Link>
            </motion.form>
          ) : (
            <motion.form
              key="signup"
              onSubmit={handleAuth}
              initial={{ opacity: 0, x: 60 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -60 }}
              transition={{ duration: 0.4, ease: "easeInOut" }}
              className="rounded-[20px] border border-white/15 p-10 text-center"
              style={{
                backdropFilter: "blur(15px)",
                WebkitBackdropFilter: "blur(15px)",
                background: "rgba(255, 255, 255, 0.06)",
                boxShadow: "0 4px 40px rgba(0,0,0,0.3)",
              }}
            >
              <h2 className="mb-2 text-[2rem] font-semibold text-white">Criar Conta</h2>
              <p className="mb-6 text-[0.95rem] text-[#ddd]">
                Novo por aqui? Crie sua conta gratuitamente!
              </p>

              <GlassInput
                icon={<Gamepad2 className="h-4 w-4" />}
                type="text"
                placeholder="Nick do Jogo"
                value={nick}
                onChange={setNick}
                required
              />
              <GlassInput
                icon={<Mail className="h-4 w-4" />}
                type="email"
                placeholder="Endereço de Email"
                value={email}
                onChange={setEmail}
                required
              />
              <GlassInput
                icon={<Lock className="h-4 w-4" />}
                type={showPassword ? "text" : "password"}
                placeholder="Criar Senha"
                value={password}
                onChange={setPassword}
                required
                trailing={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="ml-auto cursor-pointer text-[#ccc] hover:text-white"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
              />

              <button
                type="submit"
                disabled={loading}
                className="mt-2 w-full cursor-pointer rounded-[10px] border-none py-3 text-base font-bold text-white transition-transform hover:scale-[1.02] disabled:opacity-60"
                style={{
                  background: "linear-gradient(to right, #9b2df5, #a32cc4)",
                  boxShadow: "0 0 10px rgba(163,44,196,0.3)",
                }}
              >
                {loading ? "Processando..." : "Registrar"}
              </button>

              <div className="mt-4 text-sm text-[#ccc]">
                Já tem uma conta?{" "}
                <button
                  type="button"
                  onClick={() => setIsLogin(true)}
                  className="cursor-pointer border-none bg-transparent font-bold text-[#a32cc4] underline hover:text-[#c850f0]"
                >
                  Entrar aqui
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        <p className="mt-4 text-center text-[11px] text-white/40">
          Ao continuar, você concorda com nossos{" "}
          <Link to="/eula" className="text-[#a32cc4]/80 hover:underline">
            Termos de Uso
          </Link>
        </p>
      </div>
    </div>
  );
};

/* ── Glass Input ── */
const GlassInput = ({
  icon,
  type,
  placeholder,
  value,
  onChange,
  required,
  trailing,
}: {
  icon: React.ReactNode;
  type: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  trailing?: React.ReactNode;
}) => (
  <div
    className="mb-4 flex items-center rounded-[10px] px-3 py-3"
    style={{ background: "rgba(255, 255, 255, 0.1)" }}
  >
    <span className="mr-2.5 text-[#ccc]">{icon}</span>
    <input
      type={type}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      required={required}
      className="flex-1 border-none bg-transparent text-base text-white outline-none placeholder:text-[#ccc]"
    />
    {trailing}
  </div>
);

export default GlassmorphismLogin;
