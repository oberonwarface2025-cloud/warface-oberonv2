import { useState, useEffect } from "react";
import { LogOut, Shield, Crown, User, Package, Mail, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

interface Purchase {
  id: string;
  price_paid: number | null;
  payment_status: string;
  created_at: string;
  plan_name: string;
}

const ProfileMenu = () => {
  const { user, isAdmin, signOut } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<{ nick: string | null; email: string } | null>(null);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const fetchProfile = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("profiles")
      .select("nick, email")
      .eq("id", user.id)
      .maybeSingle();
    if (data) setProfile(data);
  };

  useEffect(() => {
    fetchProfile();
  }, [user]);

  useEffect(() => {
    if (open) fetchProfile();
  }, [open]);

  useEffect(() => {
    if (!open || !user) return;
    
    const fetchPurchases = async () => {
      setLoading(true);
      const { data } = await supabase
        .from("purchases")
        .select("id, price_paid, payment_status, created_at, shop_plan_id")
        .eq("user_id", user.id)
        .eq("payment_status", "approved")
        .order("created_at", { ascending: false })
        .limit(10);

      if (data && data.length > 0) {
        const planIds = [...new Set(data.map(p => p.shop_plan_id))];
        const { data: plans } = await supabase
          .from("shop_plans")
          .select("id, name")
          .in("id", planIds);

        const planMap = new Map(plans?.map(p => [p.id, p.name]) || []);
        
        setPurchases(data.map(p => ({
          id: p.id,
          price_paid: p.price_paid,
          payment_status: p.payment_status,
          created_at: p.created_at,
          plan_name: planMap.get(p.shop_plan_id) || "Plano",
        })));
      }
      setLoading(false);
    };
    fetchPurchases();
  }, [open, user]);

  if (!user || !profile) return null;

  const rawName = profile.nick || profile.email || "U";
  const firstLetter = rawName.match(/[a-zA-ZÀ-ÿ]/)?.[0]?.toUpperCase() || "U";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="relative group">
          <Avatar className="h-8 w-8 border-2 border-primary/50 hover:border-primary transition-all duration-300 cursor-pointer hover:scale-110">
            <AvatarFallback className="bg-primary/20 text-primary text-xs font-bold font-rajdhani">
              {firstLetter}
            </AvatarFallback>
          </Avatar>
          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-background" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={12} className="w-80 p-0 bg-card/95 backdrop-blur-md border-border/50">
        {/* User Info */}
        <div className="p-4 flex items-center gap-3">
          <Avatar className="h-12 w-12 border-2 border-primary/40">
            <AvatarFallback className="bg-primary/20 text-primary font-bold font-rajdhani text-lg">
              {firstLetter}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-foreground font-rajdhani text-sm truncate">
              {profile.nick || "Sem nick"}
            </p>
            <p className="text-xs text-muted-foreground flex items-center gap-1 truncate">
              <Mail className="w-3 h-3 shrink-0" />
              {profile.email}
            </p>
          </div>
        </div>

        <Separator className="bg-border/30" />

        {/* Purchase History */}
        <div className="p-3">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 font-rajdhani flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5" />
            Histórico de Compras
          </p>
          
          {loading ? (
            <div className="py-4 text-center text-xs text-muted-foreground">Carregando...</div>
          ) : purchases.length === 0 ? (
            <div className="py-4 text-center text-xs text-muted-foreground">
              Nenhuma compra realizada
            </div>
          ) : (
            <ScrollArea className="max-h-48">
              <div className="space-y-1.5">
                {purchases.map((purchase) => (
                  <div
                    key={purchase.id}
                    className="flex items-center justify-between p-2 rounded-md bg-muted/30 hover:bg-muted/50 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-foreground truncate font-rajdhani">
                        {purchase.plan_name}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {new Date(purchase.created_at).toLocaleDateString("pt-BR")}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-green-500 font-rajdhani shrink-0 ml-2">
                      R$ {(purchase.price_paid ?? 0).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}

          {purchases.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                navigate("/minhas-compras");
                setOpen(false);
              }}
              className="w-full mt-2 text-xs text-muted-foreground hover:text-foreground font-rajdhani"
            >
              Ver todas
              <ChevronRight className="w-3 h-3 ml-1" />
            </Button>
          )}
        </div>

        <Separator className="bg-border/30" />

        {/* Actions */}
        <div className="p-2 space-y-0.5">
          {isAdmin && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                navigate("/admin");
                setOpen(false);
              }}
              className="w-full justify-start gap-2 text-xs font-rajdhani"
            >
              <Shield className="w-4 h-4" />
              Painel Admin
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              signOut();
              setOpen(false);
            }}
            className="w-full justify-start gap-2 text-xs text-destructive hover:text-destructive hover:bg-destructive/10 font-rajdhani"
          >
            <LogOut className="w-4 h-4" />
            {t("nav.logout")}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default ProfileMenu;
