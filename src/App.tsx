import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { TermsNotice } from "@/components/TermsNotice";
import RafflePopup from "@/components/RafflePopup";
import WinnerNotification from "@/components/WinnerNotification";
import RegistrationBonusPopup from "@/components/RegistrationBonusPopup";
// VipRenewalPopup desativado temporariamente
// import VipRenewalPopup from "@/components/VipRenewalPopup";
import { ChatWidget } from "@/components/ChatWidget";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Admin from "./pages/Admin";
import Bans from "./pages/Bans";
import Shop from "./pages/Shop";
import MyPurchases from "./pages/MyPurchases";
import Eula from "./pages/Eula";
import Install from "./pages/Install";
import Weapons from "./pages/Weapons";
import Raffles from "./pages/Raffles";
import Vip from "./pages/Vip";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import NotFound from "./pages/NotFound";
import Migration from "./pages/Migration";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <LanguageProvider>
      <TooltipProvider>
        <AuthProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <TermsNotice />

            {/* Global popups (available on every route) */}
            <RafflePopup />
            <WinnerNotification />
            <RegistrationBonusPopup />
            <ChatWidget />
            {/* VipRenewalPopup desativado */}

            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/bans" element={<Bans />} />
              <Route path="/shop" element={<Shop />} />
              <Route path="/my-purchases" element={<MyPurchases />} />
              <Route path="/eula" element={<Eula />} />
              <Route path="/install" element={<Install />} />
              <Route path="/weapons" element={<Weapons />} />
              <Route path="/sorteios" element={<Raffles />} />
              <Route path="/vip" element={<Vip />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/migration" element={<Migration />} />
              <Route path="*" element={<NotFound />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </TooltipProvider>
      </LanguageProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
