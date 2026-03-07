import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Crown, Clock, AlertTriangle } from "lucide-react";
import { differenceInDays, differenceInHours } from "date-fns";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";

const VipRenewalPopup = () => {
  const [open, setOpen] = useState(false);
  const [subData, setSubData] = useState<{ nick: string; planName: string; daysLeft: number; hoursLeft: number } | null>(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const check = async () => {
      if (!user) return;

      // Only show once per session
      const key = `vip_renewal_popup_${user.id}`;
      if (sessionStorage.getItem(key)) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("nick")
        .eq("id", user.id)
        .maybeSingle();

      const { data: sub } = await supabase
        .from("sponsor_subscriptions")
        .select("expires_at, shop_plans (name)")
        .eq("user_id", user.id)
        .eq("status", "active")
        .maybeSingle();

      if (!sub) return;

      const daysLeft = differenceInDays(new Date(sub.expires_at), new Date());
      const hoursLeft = differenceInHours(new Date(sub.expires_at), new Date()) % 24;

      // Show popup if expiring within 7 days
      if (daysLeft <= 7) {
        setSubData({
          nick: profile?.nick || "Jogador",
          planName: (sub.shop_plans as any)?.name || "VIP",
          daysLeft: Math.max(0, daysLeft),
          hoursLeft: Math.max(0, hoursLeft),
        });
        setOpen(true);
        sessionStorage.setItem(key, "true");
      }
    };
    check();
  }, [user]);

  if (!subData) return null;

  const isToday = subData.daysLeft <= 0;
  const isUrgent = subData.daysLeft <= 1;

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogContent className="border-amber-500/30 bg-card max-w-md">
        <AlertDialogHeader>
          <div className="flex justify-center mb-3">
            <div className={`p-3 rounded-full ${isUrgent ? "bg-red-500/20 animate-pulse" : "bg-amber-500/20"}`}>
              {isUrgent ? (
                <AlertTriangle className="w-8 h-8 text-red-400" />
              ) : (
                <Crown className="w-8 h-8 text-amber-400" />
              )}
            </div>
          </div>
          <AlertDialogTitle className="text-center font-orbitron text-amber-400">
            {isToday ? "🚨 Renovação Hoje!" : "⚠️ Renovação Próxima!"}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-center space-y-3">
            <p className="text-base">
              Olá <span className="font-bold text-foreground">{subData.nick}</span>! 👋
            </p>
            <p>
              {isToday
                ? `Seu plano ${subData.planName} expira HOJE! Renove agora para não perder seus benefícios VIP.`
                : `Seu plano ${subData.planName} expira em ${subData.daysLeft} dia(s) e ${subData.hoursLeft}h.`}
            </p>
            <div className={`flex items-center justify-center gap-2 py-2 px-4 rounded-lg ${isUrgent ? "bg-red-500/10 text-red-400" : "bg-amber-500/10 text-amber-400"}`}>
              <Clock className="w-4 h-4" />
              <span className="font-orbitron font-bold">
                {isToday ? `${subData.hoursLeft}h restantes` : `${subData.daysLeft}d ${subData.hoursLeft}h restantes`}
              </span>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="sm:flex-col gap-2">
          <AlertDialogAction
            onClick={() => navigate("/vip")}
            className="w-full gap-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-orbitron"
          >
            <Crown className="w-4 h-4" />
            Renovar Agora
          </AlertDialogAction>
          <AlertDialogCancel className="w-full">Depois</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default VipRenewalPopup;
