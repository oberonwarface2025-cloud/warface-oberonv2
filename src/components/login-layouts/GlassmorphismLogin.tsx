import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link } from "react-router-dom";
import {
  User, Lock, Mail, Eye, EyeOff, Gamepad2, ArrowLeft,
  Sparkles, Zap, ChevronRight, Shield
} from "lucide-react";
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
}

const GlassmorphismLogin = ({
  isLogin, setIsLogin, email, setEmail, password, setPassword,
  nick, setNick, loading, showPassword, setShowPassword, handleAuth,
}: GlassmorphismLoginProps) => {
  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center"
      style={{ background: "#080710" }}
    >
      {/* Animated gradient shapes */}
      <motion.div
        className="absolute rounded-full"
        style={{
          width: 200, height: 200, top: "-5%", left: "-10%",
          background: "linear-gradient(135deg, #ff6b35, #ff3e6c)",
          filter: "blur(0px)",
        }}
        animate={{
          x: [0, 40, 0], y: [0, 30, 0],
          scale: [1, 1.15, 1],
        }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute rounded-full"
        style={{
          width: 200, height: 200, bottom: "-5%", right: "-5%",
          background: "linear-gradient(135deg, #5c27fe, #6e45e2)",
          filter: "blur(0px)",
        }}
        animate={{
          x: [0, -30, 0], y: [0, -40, 0],
          scale: [1, 1.2, 1],
        }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute rounded-full"
        style={{
          width: 150, height: 150, top: "40%", right: "20%",
          background: "linear-gradient(135deg, #00d2ff, #3a7bd5)",
          filter: "blur(0px)",
        }}
        animate={{
          x: [0, 20, -20, 0], y: [0, -20, 20, 0],
          scale: [1, 1.1, 0.95, 1],
        }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute rounded-full"
        style={{
          width: 120, height: 120, bottom: "25%", left: "15%",
          background: "linear-gradient(135deg, #f7971e, #ffd200)",
          filter: "blur(0px)",
          opacity: 0.7,
        }}
        animate={{
          x: [0, -25, 15, 0], y: [0, 15, -25, 0],
          scale: [0.9, 1.1, 1, 0.9],
        }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Back button */}
      <Link
        to="/"
        className="absolute top-6 left-6 z-30 flex items-center gap-2 text-white/60 hover:text-white transition-colors group"
      >
        <motion.div
          className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center group-hover:bg-white/20 transition-all"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
        >
          <ArrowLeft className="w-5 h-5" />
        </motion.div>
        <span className="hidden sm:inline text-sm font-medium">Voltar</span>
      </Link>

      {/* Glass Card */}
      <motion.div
        className="relative z-10 w-full max-w-[420px] mx-4"
        initial={{ opacity: 0, y: 40, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
      >
        {/* Card glow */}
        <div className="absolute -inset-1 bg-gradient-to-r from-purple-500/20 via-pink-500/20 to-blue-500/20 rounded-2xl blur-xl" />

        <div
          className="relative rounded-2xl border border-white/10 overflow-hidden"
          style={{
            background: "rgba(255, 255, 255, 0.08)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            boxShadow: "0 0 40px rgba(8, 7, 16, 0.6), inset 0 0 80px rgba(255, 255, 255, 0.03)",
          }}
        >
          {/* Logo */}
          <motion.div
            className="flex flex-col items-center pt-8 pb-4"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <div className="relative mb-3">
              <div className="absolute -inset-3 bg-gradient-to-br from-purple-500/40 to-pink-500/40 rounded-full blur-lg" />
              <img src={warfaceLogo} alt="Logo" className="relative w-14 h-14" />
            </div>
            <h1 className="text-2xl font-black text-white tracking-tight">OBERON</h1>
            <span className="text-xs font-bold text-purple-400 tracking-[0.3em]">PROJECT</span>
          </motion.div>

          {/* Tabs */}
          <div className="flex mx-6 mb-2 rounded-lg bg-white/5 p-1">
            <button
              onClick={() => setIsLogin(true)}
              className={`flex-1 py-2.5 rounded-md text-sm font-semibold transition-all duration-300 ${
                isLogin
                  ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg"
                  : "text-white/50 hover:text-white/80"
              }`}
            >
              Entrar
            </button>
            <button
              onClick={() => setIsLogin(false)}
              className={`flex-1 py-2.5 rounded-md text-sm font-semibold transition-all duration-300 ${
                !isLogin
                  ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg"
                  : "text-white/50 hover:text-white/80"
              }`}
            >
              Criar Conta
            </button>
          </div>

          {/* Form */}
          <AnimatePresence mode="wait">
            <motion.form
              key={isLogin ? "login" : "signup"}
              onSubmit={handleAuth}
              className="px-8 pb-8 pt-4 space-y-5"
              initial={{ opacity: 0, x: isLogin ? -20 : 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: isLogin ? 20 : -20 }}
              transition={{ duration: 0.25 }}
            >
              {/* Nick */}
              {!isLogin && (
                <motion.div
                  className="space-y-1.5"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                >
                  <label className="text-xs font-semibold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                    <Gamepad2 className="w-3.5 h-3.5 text-purple-400" />
                    Nick do Jogo
                  </label>
                  <input
                    type="text"
                    value={nick}
                    onChange={(e) => setNick(e.target.value)}
                    required={!isLogin}
                    placeholder="Seu nick no jogo"
                    className="w-full h-11 px-4 rounded-lg text-sm text-white placeholder:text-white/30 outline-none border border-white/10 focus:border-purple-500/50 transition-colors"
                    style={{
                      background: "rgba(255, 255, 255, 0.06)",
                      backdropFilter: "blur(10px)",
                    }}
                  />
                </motion.div>
              )}

              {/* Email */}
              <motion.div
                className="space-y-1.5"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: isLogin ? 0.1 : 0.15 }}
              >
                <label className="text-xs font-semibold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-purple-400" />
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="seu@email.com"
                  className="w-full h-11 px-4 rounded-lg text-sm text-white placeholder:text-white/30 outline-none border border-white/10 focus:border-purple-500/50 transition-colors"
                  style={{
                    background: "rgba(255, 255, 255, 0.06)",
                    backdropFilter: "blur(10px)",
                  }}
                />
              </motion.div>

              {/* Password */}
              <motion.div
                className="space-y-1.5"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: isLogin ? 0.15 : 0.2 }}
              >
                <label className="text-xs font-semibold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-purple-400" />
                  Senha
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="••••••••"
                    className="w-full h-11 px-4 pr-11 rounded-lg text-sm text-white placeholder:text-white/30 outline-none border border-white/10 focus:border-purple-500/50 transition-colors"
                    style={{
                      background: "rgba(255, 255, 255, 0.06)",
                      backdropFilter: "blur(10px)",
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/80 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </motion.div>

              {/* Forgot password */}
              {isLogin && (
                <div className="text-right">
                  <Link to="/forgot-password" className="text-xs text-purple-400/80 hover:text-purple-300 transition-colors">
                    Esqueceu sua senha?
                  </Link>
                </div>
              )}

              {/* Submit */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
              >
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-lg font-bold text-sm uppercase tracking-wider text-white relative overflow-hidden group disabled:opacity-60 transition-all hover:scale-[1.02] hover:shadow-lg hover:shadow-purple-500/25"
                  style={{
                    background: "linear-gradient(135deg, #6e45e2, #ff3e6c)",
                  }}
                >
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    {loading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Processando...
                      </>
                    ) : (
                      <>
                        {isLogin ? <Zap className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                        {isLogin ? "Entrar" : "Criar Conta"}
                        <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                      </>
                    )}
                  </span>
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                    initial={{ x: "-100%" }}
                    whileHover={{ x: "100%" }}
                    transition={{ duration: 0.6 }}
                  />
                </button>
              </motion.div>

              {/* Divider */}
              <div className="flex items-center gap-3 pt-2">
                <div className="flex-1 h-px bg-white/10" />
                <span className="text-[10px] text-white/30 uppercase tracking-wider">Seguro</span>
                <div className="flex-1 h-px bg-white/10" />
              </div>

              <div className="flex items-center justify-center gap-4 text-[10px] text-white/30">
                <div className="flex items-center gap-1">
                  <Shield className="w-3 h-3 text-purple-400/60" />
                  Dados criptografados
                </div>
                <div className="w-1 h-1 rounded-full bg-white/20" />
                <div className="flex items-center gap-1">
                  <Lock className="w-3 h-3 text-purple-400/60" />
                  Conexão SSL
                </div>
              </div>
            </motion.form>
          </AnimatePresence>
        </div>

        {/* Terms */}
        <p className="text-center text-white/30 text-[10px] mt-4">
          Ao continuar, você concorda com nossos{" "}
          <Link to="/eula" className="text-purple-400/70 hover:underline">Termos de Uso</Link>
        </p>
      </motion.div>
    </div>
  );
};

export default GlassmorphismLogin;
