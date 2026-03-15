import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, Plus, Pencil, Trash2, Coins, Ticket, Sword, Crown, Sparkles, Bot, Layout, LayoutGrid, LayoutList, Columns3, Gamepad2, Zap, Shield, Gem, Hexagon, Image, Video, Palette, Save, Upload, Loader2, Eye } from "lucide-react";
import { toast } from "sonner";
import { ShopLayoutType } from "@/components/shop/ShopLayoutTypes";
import ImageUpload from "@/components/admin/ImageUpload";

interface ShopPlan {
  id: string;
  name: string;
  cash_amount: number;
  crown_amount: number;
  gp_amount: number;
  price: number;
  description: string | null;
  is_active: boolean;
  order_index: number;
  has_permanent_weapons: boolean;
  weapon_count: number;
  temp_weapon_count: number;
  auto_activate: boolean;
  admin_only: boolean;
}

interface DiscountCoupon {
  id: string;
  code: string;
  discount_percent: number;
  quantity: number;
  used_count: number;
  is_active: boolean;
  min_price: number;
  created_at: string;
}

interface WeaponPlan {
  id: string;
  name: string;
  price: number;
  description: string | null;
  is_active: boolean;
  plan_type: string;
  weapon_count: number;
}

const VideoUpload = ({ value, onChange }: { value: string; onChange: (url: string) => void }) => {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      toast.error("Selecione um vídeo válido (MP4/WebM)");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      toast.error("O vídeo deve ter no máximo 50MB");
      return;
    }
    setUploading(true);
    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `shop-backgrounds/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const { data, error } = await supabase.storage.from("site-assets").upload(fileName, file, { cacheControl: "3600", upsert: true });
      if (error) throw error;
      const { data: urlData } = supabase.storage.from("site-assets").getPublicUrl(data.path);
      onChange(urlData.publicUrl);
      toast.success("Vídeo enviado com sucesso!");
    } catch (error: any) {
      toast.error("Erro ao enviar vídeo: " + (error.message || "Erro desconhecido"));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="flex gap-2">
      <input ref={fileInputRef} type="file" accept="video/*" onChange={handleFileChange} className="hidden" />
      <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} disabled={uploading} className="gap-2">
        {uploading ? <><Loader2 className="h-4 w-4 animate-spin" />Enviando...</> : <><Upload className="h-4 w-4" />Upload</>}
      </Button>
      <Input placeholder="Ou cole a URL do vídeo" value={value} onChange={(e) => onChange(e.target.value)} className="flex-1" />
    </div>
  );
};

const AdminShop = () => {
  const [plans, setPlans] = useState<ShopPlan[]>([]);
  const [weaponPlans, setWeaponPlans] = useState<WeaponPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<ShopPlan | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    cash_amount: "",
    crown_amount: "",
    gp_amount: "",
    price: "",
    description: "",
    is_active: true,
    order_index: "0",
    has_permanent_weapons: false,
    weapon_count: "1",
    temp_weapon_count: "0",
    auto_activate: false,
    admin_only: false,
  });

  // Coupon states
  const [coupons, setCoupons] = useState<DiscountCoupon[]>([]);
  const [loadingCoupons, setLoadingCoupons] = useState(true);
  const [isCouponDialogOpen, setIsCouponDialogOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<DiscountCoupon | null>(null);
  const [couponFormData, setCouponFormData] = useState({
    code: "",
    discount_percent: "",
    quantity: "1",
    min_price: "0",
    is_active: true,
  });

  // Weapon shop enabled state
  const [weaponShopEnabled, setWeaponShopEnabled] = useState(true);
  const [togglingWeaponShop, setTogglingWeaponShop] = useState(false);

  // Shop layout state
  const [shopLayout, setShopLayout] = useState<ShopLayoutType>("classic");
  const [savingLayout, setSavingLayout] = useState(false);

  // Shop background state
  const [shopBgType, setShopBgType] = useState("none");
  const [shopBgUrl, setShopBgUrl] = useState("");
  const [savingBg, setSavingBg] = useState(false);

  useEffect(() => {
    fetchPlans();
    fetchWeaponPlans();
    fetchCoupons();
    fetchWeaponShopSetting();
    fetchShopLayout();
    fetchShopBackground();
  }, []);

  const fetchShopLayout = async () => {
    try {
      const { data } = await supabase.from("site_settings").select("value").eq("key", "shop_layout").maybeSingle();
      if (data?.value) setShopLayout(data.value as ShopLayoutType);
    } catch (error) {
      console.error("Error fetching shop layout:", error);
    }
  };

  const fetchShopBackground = async () => {
    try {
      const { data } = await supabase.from("site_settings").select("key, value").in("key", ["shop_bg_type", "shop_bg_url"]);
      if (data) {
        data.forEach(s => {
          if (s.key === "shop_bg_type") setShopBgType(s.value);
          if (s.key === "shop_bg_url") setShopBgUrl(s.value);
        });
      }
    } catch (error) {
      console.error("Error fetching shop background:", error);
    }
  };

  const handleSaveShopBackground = async () => {
    setSavingBg(true);
    try {
      await supabase.from("site_settings").upsert(
        { key: "shop_bg_type", value: shopBgType, updated_at: new Date().toISOString() },
        { onConflict: "key" }
      );
      await supabase.from("site_settings").upsert(
        { key: "shop_bg_url", value: shopBgUrl, updated_at: new Date().toISOString() },
        { onConflict: "key" }
      );
      toast.success("Fundo da loja salvo!");
    } catch (error) {
      console.error("Error saving shop background:", error);
      toast.error("Erro ao salvar fundo");
    } finally {
      setSavingBg(false);
    }
  };

  const handleSaveShopLayout = async (layout: ShopLayoutType) => {
    setShopLayout(layout);
    setSavingLayout(true);
    try {
      const { error } = await supabase
        .from("site_settings")
        .upsert({ key: "shop_layout", value: layout, updated_at: new Date().toISOString() }, { onConflict: "key" });
      if (error) throw error;
      toast.success("Layout da loja atualizado!");
    } catch (error) {
      console.error("Error saving shop layout:", error);
      toast.error("Erro ao salvar layout");
    } finally {
      setSavingLayout(false);
    }
  };

  const fetchWeaponShopSetting = async () => {
    try {
      const { data, error } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "weapon_shop_enabled")
        .maybeSingle();

      if (error) throw error;
      setWeaponShopEnabled(data?.value !== "false");
    } catch (error) {
      console.error("Error fetching weapon shop setting:", error);
    }
  };

  const toggleWeaponShop = async () => {
    setTogglingWeaponShop(true);
    try {
      const newValue = !weaponShopEnabled;
      
      // Check if setting exists
      const { data: existing } = await supabase
        .from("site_settings")
        .select("id")
        .eq("key", "weapon_shop_enabled")
        .maybeSingle();

      if (existing) {
        const { error } = await supabase
          .from("site_settings")
          .update({ value: newValue.toString(), updated_at: new Date().toISOString() })
          .eq("key", "weapon_shop_enabled");
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("site_settings")
          .insert({ key: "weapon_shop_enabled", value: newValue.toString() });
        if (error) throw error;
      }

      setWeaponShopEnabled(newValue);
      toast.success(`Loja de Armas ${newValue ? "ativada" : "desativada"}!`);
    } catch (error) {
      console.error("Error toggling weapon shop:", error);
      toast.error("Erro ao atualizar configuração");
    } finally {
      setTogglingWeaponShop(false);
    }
  };

  const fetchPlans = async () => {
    try {
      const { data, error } = await supabase
        .from("shop_plans")
        .select("*")
        .or("plan_type.eq.cash,plan_type.is.null")
        .order("order_index", { ascending: true });

      if (error) throw error;
      setPlans(data || []);
    } catch (error) {
      console.error("Error fetching plans:", error);
      toast.error("Erro ao carregar planos");
    } finally {
      setLoading(false);
    }
  };

  const fetchWeaponPlans = async () => {
    try {
      const { data, error } = await supabase
        .from("shop_plans")
        .select("id, name, price, description, is_active, plan_type, weapon_count")
        .in("plan_type", ["weapon_gold", "weapon_custom", "weapon_variadas"])
        .order("order_index", { ascending: true });

      if (error) throw error;
      setWeaponPlans(data || []);
    } catch (error) {
      console.error("Error fetching weapon plans:", error);
    }
  };

  const toggleWeaponPlan = async (plan: WeaponPlan) => {
    try {
      const { error } = await supabase
        .from("shop_plans")
        .update({ is_active: !plan.is_active, updated_at: new Date().toISOString() })
        .eq("id", plan.id);

      if (error) throw error;
      toast.success(`${plan.name} ${!plan.is_active ? "ativado" : "desativado"}!`);
      fetchWeaponPlans();
    } catch (error) {
      console.error("Error toggling weapon plan:", error);
      toast.error("Erro ao atualizar plano");
    }
  };

  const updateWeaponPlanPrice = async (planId: string, newPrice: number) => {
    try {
      const { error } = await supabase
        .from("shop_plans")
        .update({ price: newPrice, updated_at: new Date().toISOString() })
        .eq("id", planId);

      if (error) throw error;
      toast.success("Preço atualizado!");
      fetchWeaponPlans();
    } catch (error) {
      console.error("Error updating price:", error);
      toast.error("Erro ao atualizar preço");
    }
  };

  const fetchCoupons = async () => {
    try {
      const { data, error } = await supabase
        .from("discount_coupons")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setCoupons(data || []);
    } catch (error) {
      console.error("Error fetching coupons:", error);
      toast.error("Erro ao carregar cupons");
    } finally {
      setLoadingCoupons(false);
    }
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.cash_amount || !formData.price) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }

    try {
      const planData = {
        name: formData.name,
        cash_amount: parseInt(formData.cash_amount),
        crown_amount: parseInt(formData.crown_amount) || 0,
        gp_amount: parseInt(formData.gp_amount) || 0,
        price: parseFloat(formData.price),
        description: formData.description || null,
        is_active: formData.is_active,
        order_index: parseInt(formData.order_index) || 0,
        has_permanent_weapons: formData.has_permanent_weapons,
        weapon_count: formData.has_permanent_weapons ? parseInt(formData.weapon_count) || 1 : 0,
        temp_weapon_count: formData.has_permanent_weapons ? parseInt(formData.temp_weapon_count) || 0 : 0,
        auto_activate: formData.auto_activate,
        admin_only: formData.admin_only,
      };

      if (editingPlan) {
        const { error } = await supabase
          .from("shop_plans")
          .update({ ...planData, updated_at: new Date().toISOString() })
          .eq("id", editingPlan.id);

        if (error) throw error;
        toast.success("Plano atualizado com sucesso!");
      } else {
        const { error } = await supabase.from("shop_plans").insert(planData);
        if (error) throw error;
        toast.success("Plano criado com sucesso!");
      }

      setIsDialogOpen(false);
      resetForm();
      fetchPlans();
    } catch (error) {
      console.error("Error saving plan:", error);
      toast.error("Erro ao salvar plano");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza que deseja remover este plano?")) return;

    try {
      const { error } = await supabase.from("shop_plans").delete().eq("id", id);
      if (error) throw error;
      toast.success("Plano removido com sucesso!");
      fetchPlans();
    } catch (error) {
      console.error("Error deleting plan:", error);
      toast.error("Erro ao remover plano");
    }
  };

  const handleEdit = (plan: ShopPlan) => {
    setEditingPlan(plan);
    setFormData({
      name: plan.name,
      cash_amount: plan.cash_amount.toString(),
      crown_amount: plan.crown_amount.toString(),
      gp_amount: plan.gp_amount.toString(),
      price: plan.price.toString(),
      description: plan.description || "",
      is_active: plan.is_active,
      order_index: plan.order_index.toString(),
      has_permanent_weapons: plan.has_permanent_weapons || false,
      weapon_count: (plan.weapon_count || 1).toString(),
      temp_weapon_count: ((plan as any).temp_weapon_count || 0).toString(),
      auto_activate: plan.auto_activate || false,
      admin_only: plan.admin_only || false,
    });
    setIsDialogOpen(true);
  };

  const toggleActive = async (plan: ShopPlan) => {
    try {
      const { error } = await supabase
        .from("shop_plans")
        .update({ is_active: !plan.is_active, updated_at: new Date().toISOString() })
        .eq("id", plan.id);

      if (error) throw error;
      toast.success(`Plano ${!plan.is_active ? "ativado" : "desativado"}!`);
      fetchPlans();
    } catch (error) {
      console.error("Error toggling plan:", error);
      toast.error("Erro ao atualizar plano");
    }
  };

  const resetForm = () => {
    setEditingPlan(null);
    setFormData({
      name: "",
      cash_amount: "",
      crown_amount: "",
      gp_amount: "",
      price: "",
      description: "",
      is_active: true,
      order_index: "0",
      has_permanent_weapons: false,
      weapon_count: "1",
      temp_weapon_count: "0",
      auto_activate: false,
      admin_only: false,
    });
  };

  // Coupon handlers
  const handleCouponSubmit = async () => {
    if (!couponFormData.code || !couponFormData.discount_percent || !couponFormData.quantity) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }

    try {
      const couponData = {
        code: couponFormData.code.toUpperCase(),
        discount_percent: parseInt(couponFormData.discount_percent),
        quantity: parseInt(couponFormData.quantity),
        min_price: parseFloat(couponFormData.min_price) || 0,
        is_active: couponFormData.is_active,
      };

      if (editingCoupon) {
        const { error } = await supabase
          .from("discount_coupons")
          .update({ ...couponData, updated_at: new Date().toISOString() })
          .eq("id", editingCoupon.id);

        if (error) throw error;
        toast.success("Cupom atualizado com sucesso!");
      } else {
        const { error } = await supabase.from("discount_coupons").insert(couponData);
        if (error) throw error;
        toast.success("Cupom criado com sucesso!");
      }

      setIsCouponDialogOpen(false);
      resetCouponForm();
      fetchCoupons();
    } catch (error) {
      console.error("Error saving coupon:", error);
      toast.error("Erro ao salvar cupom");
    }
  };

  const handleCouponDelete = async (id: string) => {
    if (!confirm("Tem certeza que deseja remover este cupom?")) return;

    try {
      const { error } = await supabase.from("discount_coupons").delete().eq("id", id);
      if (error) throw error;
      toast.success("Cupom removido com sucesso!");
      fetchCoupons();
    } catch (error) {
      console.error("Error deleting coupon:", error);
      toast.error("Erro ao remover cupom");
    }
  };

  const handleCouponEdit = (coupon: DiscountCoupon) => {
    setEditingCoupon(coupon);
    setCouponFormData({
      code: coupon.code,
      discount_percent: coupon.discount_percent.toString(),
      quantity: coupon.quantity.toString(),
      min_price: (coupon.min_price || 0).toString(),
      is_active: coupon.is_active,
    });
    setIsCouponDialogOpen(true);
  };

  const toggleCouponActive = async (coupon: DiscountCoupon) => {
    try {
      const { error } = await supabase
        .from("discount_coupons")
        .update({ is_active: !coupon.is_active, updated_at: new Date().toISOString() })
        .eq("id", coupon.id);

      if (error) throw error;
      toast.success(`Cupom ${!coupon.is_active ? "ativado" : "desativado"}!`);
      fetchCoupons();
    } catch (error) {
      console.error("Error toggling coupon:", error);
      toast.error("Erro ao atualizar cupom");
    }
  };

  const resetCouponForm = () => {
    setEditingCoupon(null);
    setCouponFormData({
      code: "",
      discount_percent: "",
      quantity: "1",
      min_price: "0",
      is_active: true,
    });
  };

  const getWeaponPlanIcon = (planType: string) => {
    switch (planType) {
      case "weapon_gold": return Crown;
      case "weapon_custom": return Sparkles;
      default: return Sword;
    }
  };

  const getWeaponPlanColor = (planType: string) => {
    switch (planType) {
      case "weapon_gold": return "text-yellow-500 bg-yellow-500/10 border-yellow-500/50";
      case "weapon_custom": return "text-purple-500 bg-purple-500/10 border-purple-500/50";
      default: return "text-cyan-500 bg-cyan-500/10 border-cyan-500/50";
    }
  };

  const shopLayouts: { id: ShopLayoutType; name: string; icon: React.ElementType; description: string }[] = [
    { id: "classic", name: "Clássico", icon: LayoutGrid, description: "Grid de cards com efeitos de hover (padrão)" },
    { id: "showcase", name: "Vitrine", icon: Layout, description: "Destaque hero para o melhor pacote" },
    { id: "compact", name: "Compacto", icon: LayoutList, description: "Lista compacta estilo tabela" },
    { id: "catalog", name: "Catálogo", icon: Columns3, description: "Cards com efeitos visuais" },
    { id: "gaming", name: "Battle Pass", icon: Gamepad2, description: "Tiers ranqueados gaming" },
    { id: "neon", name: "Cyberpunk", icon: Zap, description: "Neon, glassmorphism, glitch" },
    { id: "military", name: "Militar", icon: Shield, description: "Tático com ranks militares" },
    { id: "luxury", name: "Luxo", icon: Gem, description: "Elegante dourado premium" },
    { id: "futuristic", name: "Futurista", icon: Hexagon, description: "Holográfico sci-fi" },
  ];

  return (
    <div className="space-y-6">
      {/* Shop Layout Selector */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Layout className="w-5 h-5 text-primary" />
            <CardTitle>Layout da Loja</CardTitle>
          </div>
          <CardDescription>Escolha o estilo visual da loja de cash para os usuários.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {shopLayouts.map((layout) => {
              const Icon = layout.icon;
              return (
                <button
                  key={layout.id}
                  onClick={() => handleSaveShopLayout(layout.id)}
                  disabled={savingLayout}
                  className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${
                    shopLayout === layout.id
                      ? "border-primary bg-primary/10 shadow-lg shadow-primary/10"
                      : "border-border hover:border-primary/50"
                  } cursor-pointer`}
                >
                  <Icon className={`w-6 h-6 ${shopLayout === layout.id ? "text-primary" : "text-muted-foreground"}`} />
                  <span className="text-sm font-bold">{layout.name}</span>
                  <span className="text-[10px] text-muted-foreground text-center leading-tight">{layout.description}</span>
                  {shopLayout === layout.id && (
                    <Badge className="bg-primary text-primary-foreground text-[10px]">Ativo</Badge>
                  )}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Shop Background Config */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Image className="w-5 h-5 text-primary" />
            <CardTitle>Fundo da Loja</CardTitle>
          </div>
          <CardDescription>Configure o fundo visual da página da loja (vídeo, imagem ou gradiente).</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { id: "none", name: "Nenhum", icon: Layout, desc: "Fundo padrão do tema" },
              { id: "video", name: "Vídeo", icon: Video, desc: "Vídeo MP4/WebM de fundo" },
              { id: "image", name: "Imagem", icon: Image, desc: "Wallpaper de fundo" },
              { id: "gradient", name: "Gradiente", icon: Palette, desc: "Gradiente animado" },
            ].map((bg) => {
              const Icon = bg.icon;
              return (
                <button
                  key={bg.id}
                  onClick={() => setShopBgType(bg.id)}
                  className={`p-3 rounded-xl border-2 transition-all flex flex-col items-center gap-1.5 cursor-pointer ${
                    shopBgType === bg.id
                      ? "border-primary bg-primary/10"
                      : "border-border hover:border-primary/50"
                  }`}
                >
                  <Icon className={`w-5 h-5 ${shopBgType === bg.id ? "text-primary" : "text-muted-foreground"}`} />
                  <span className="text-xs font-bold">{bg.name}</span>
                  <span className="text-[9px] text-muted-foreground text-center">{bg.desc}</span>
                </button>
              );
            })}
          </div>

          {shopBgType === "image" && (
            <div className="space-y-2">
              <Label>Imagem de Fundo</Label>
              <ImageUpload
                value={shopBgUrl}
                onChange={(url) => setShopBgUrl(url)}
                folder="shop-backgrounds"
              />
            </div>
          )}

          {shopBgType === "video" && (
            <div className="space-y-2">
              <Label>URL do Vídeo (MP4/WebM)</Label>
              <div className="space-y-3">
                <VideoUpload
                  value={shopBgUrl}
                  onChange={(url) => setShopBgUrl(url)}
                />
              </div>
            </div>
          )}

          <Button onClick={handleSaveShopBackground} disabled={savingBg} className="gap-2">
            <Save className="w-4 h-4" />
            {savingBg ? "Salvando..." : "Salvar Fundo"}
          </Button>
        </CardContent>
      </Card>

      {/* Weapon Shop Master Toggle */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sword className="w-5 h-5 text-orange-500" />
              <CardTitle>Loja de Armas</CardTitle>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground">
                {weaponShopEnabled ? "Ativada" : "Desativada"}
              </span>
              <Switch
                checked={weaponShopEnabled}
                onCheckedChange={toggleWeaponShop}
                disabled={togglingWeaponShop}
              />
            </div>
          </div>
          <CardDescription>
            Ative ou desative a loja de armas inteira. Quando desativada, a seção de armas não aparecerá para os usuários.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {weaponPlans.map((plan) => {
              const Icon = getWeaponPlanIcon(plan.plan_type);
              const colorClass = getWeaponPlanColor(plan.plan_type);
              return (
                <div
                  key={plan.id}
                  className={`relative p-4 rounded-xl border-2 ${colorClass} ${!plan.is_active ? 'opacity-50 grayscale' : ''}`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Icon className="w-5 h-5" />
                      <h3 className="font-bold">{plan.name}</h3>
                    </div>
                    <Switch
                      checked={plan.is_active}
                      onCheckedChange={() => toggleWeaponPlan(plan)}
                    />
                  </div>
                  
                  <p className="text-sm text-muted-foreground mb-3">
                    {plan.description || `${plan.weapon_count} arma(s) permanente(s)`}
                  </p>
                  
                  <div className="flex items-center gap-2">
                    <Label className="text-sm">Preço:</Label>
                    <div className="flex items-center gap-1">
                      <span className="text-sm text-muted-foreground">R$</span>
                      <Input
                        type="number"
                        step="0.01"
                        className="w-24 h-8"
                        defaultValue={Number(plan.price).toFixed(2)}
                        onBlur={(e) => {
                          const newPrice = parseFloat(e.target.value);
                          if (!isNaN(newPrice) && newPrice !== Number(plan.price)) {
                            updateWeaponPlanPrice(plan.id, newPrice);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            (e.target as HTMLInputElement).blur();
                          }
                        }}
                      />
                    </div>
                  </div>
                  
                  <Badge 
                    variant={plan.is_active ? "default" : "secondary"} 
                    className="absolute top-2 right-2 text-xs"
                  >
                    {plan.is_active ? "Ativo" : "Inativo"}
                  </Badge>
                </div>
              );
            })}
            
            {weaponPlans.length === 0 && (
              <div className="col-span-3 text-center py-8 text-muted-foreground">
                Nenhum plano de armas encontrado
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-primary" />
              <CardTitle>Gerenciar Loja</CardTitle>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={(open) => {
              setIsDialogOpen(open);
              if (!open) resetForm();
            }}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="w-4 h-4" />
                  Novo Plano
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>
                    {editingPlan ? "Editar Plano" : "Novo Plano de Cash"}
                  </DialogTitle>
                  <DialogDescription>
                    {editingPlan
                      ? "Atualize as informações do plano."
                      : "Crie um novo plano de cash para a loja."}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="name">Nome do Plano *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      placeholder="Ex: Pacote Iniciante"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="cash_amount">Quantidade de Cash *</Label>
                      <Input
                        id="cash_amount"
                        type="number"
                        value={formData.cash_amount}
                        onChange={(e) =>
                          setFormData({ ...formData, cash_amount: e.target.value })
                        }
                        placeholder="1000"
                      />
                    </div>
                    <div>
                      <Label htmlFor="price">Preço (R$) *</Label>
                      <Input
                        id="price"
                        type="number"
                        step="0.01"
                        value={formData.price}
                        onChange={(e) =>
                          setFormData({ ...formData, price: e.target.value })
                        }
                        placeholder="9.90"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="crown_amount">Quantidade de Crown</Label>
                      <Input
                        id="crown_amount"
                        type="number"
                        value={formData.crown_amount}
                        onChange={(e) =>
                          setFormData({ ...formData, crown_amount: e.target.value })
                        }
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <Label htmlFor="gp_amount">Quantidade de GP</Label>
                      <Input
                        id="gp_amount"
                        type="number"
                        value={formData.gp_amount}
                        onChange={(e) =>
                          setFormData({ ...formData, gp_amount: e.target.value })
                        }
                        placeholder="0"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="description">Descrição</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) =>
                        setFormData({ ...formData, description: e.target.value })
                      }
                      placeholder="Descrição do plano..."
                      rows={2}
                    />
                  </div>
                  <div>
                    <Label htmlFor="order_index">Ordem de Exibição</Label>
                    <Input
                      id="order_index"
                      type="number"
                      value={formData.order_index}
                      onChange={(e) =>
                        setFormData({ ...formData, order_index: e.target.value })
                      }
                      placeholder="0"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      id="is_active"
                      checked={formData.is_active}
                      onCheckedChange={(checked) =>
                        setFormData({ ...formData, is_active: checked })
                      }
                    />
                    <Label htmlFor="is_active">Plano Ativo</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      id="admin_only"
                      checked={formData.admin_only}
                      onCheckedChange={(checked) =>
                        setFormData({ ...formData, admin_only: checked })
                      }
                    />
                    <Label htmlFor="admin_only" className="flex items-center gap-2">
                      <Eye className="w-4 h-4 text-yellow-500" />
                      Visível apenas para Admin
                    </Label>
                  </div>
                  <div className="space-y-3 p-3 bg-orange-500/10 border border-orange-500/30 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Switch
                        id="has_permanent_weapons"
                        checked={formData.has_permanent_weapons}
                        onCheckedChange={(checked) =>
                          setFormData({ ...formData, has_permanent_weapons: checked })
                        }
                      />
                      <Label htmlFor="has_permanent_weapons" className="flex items-center gap-2">
                        <Sword className="w-4 h-4 text-orange-500" />
                        Inclui Arma Permanente
                      </Label>
                    </div>
                    {formData.has_permanent_weapons && (
                      <div className="space-y-3">
                        <div>
                          <Label htmlFor="weapon_count">Armas Permanentes</Label>
                          <Input
                            id="weapon_count"
                            type="number"
                            min="0"
                            value={formData.weapon_count}
                            onChange={(e) =>
                              setFormData({ ...formData, weapon_count: e.target.value })
                            }
                            placeholder="1"
                          />
                          <p className="text-xs text-muted-foreground mt-1">
                            Quantas armas permanentes o usuário pode escolher
                          </p>
                        </div>
                        <div>
                          <Label htmlFor="temp_weapon_count">Armas Temporárias</Label>
                          <Input
                            id="temp_weapon_count"
                            type="number"
                            min="0"
                            value={formData.temp_weapon_count}
                            onChange={(e) =>
                              setFormData({ ...formData, temp_weapon_count: e.target.value })
                            }
                            placeholder="0"
                          />
                          <p className="text-xs text-muted-foreground mt-1">
                            Quantas armas temporárias o usuário pode escolher
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="space-y-3 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Switch
                        id="auto_activate"
                        checked={formData.auto_activate}
                        onCheckedChange={(checked) =>
                          setFormData({ ...formData, auto_activate: checked })
                        }
                      />
                      <Label htmlFor="auto_activate" className="flex items-center gap-2">
                        <Bot className="w-4 h-4 text-blue-500" />
                        Ativação Automática via Bot
                      </Label>
                    </div>
                    {formData.auto_activate && (
                      <p className="text-xs text-muted-foreground">
                        Ao aprovar a compra, o sistema enviará automaticamente o comando <code>/activatepin nick pin</code> para o bot do Telegram configurado.
                      </p>
                    )}
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button onClick={handleSubmit}>
                    {editingPlan ? "Salvar" : "Criar Plano"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
          <CardDescription>
            Gerencie os planos de cash disponíveis na loja.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Carregando...
            </div>
          ) : plans.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Nenhum plano cadastrado
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>Cash</TableHead>
                    <TableHead>Crown</TableHead>
                    <TableHead>GP</TableHead>
                    <TableHead>Preço</TableHead>
                    <TableHead>Arma</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Ordem</TableHead>
                    <TableHead className="w-[120px]">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {plans.map((plan) => (
                    <TableRow key={plan.id}>
                      <TableCell className="font-medium">{plan.name}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Coins className="w-4 h-4 text-green-500" />
                          {plan.cash_amount.toLocaleString()}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Coins className="w-4 h-4 text-purple-500" />
                          {plan.crown_amount.toLocaleString()}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Coins className="w-4 h-4 text-yellow-500" />
                          {plan.gp_amount.toLocaleString()}
                        </div>
                      </TableCell>
                      <TableCell>R$ {Number(plan.price).toFixed(2)}</TableCell>
                      <TableCell>
                        {plan.has_permanent_weapons ? (
                          <Badge variant="default" className="bg-orange-500 hover:bg-orange-600">
                            <Sword className="w-3 h-3 mr-1" />
                            Sim
                          </Badge>
                        ) : (
                          <Badge variant="secondary">Não</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Badge variant={plan.is_active ? "default" : "secondary"}>
                            {plan.is_active ? "Ativo" : "Inativo"}
                          </Badge>
                          {plan.admin_only && (
                            <Badge variant="outline" className="border-yellow-500 text-yellow-500 gap-1">
                              <Eye className="w-3 h-3" />
                              Admin
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{plan.order_index}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => toggleActive(plan)}
                            title={plan.is_active ? "Desativar" : "Ativar"}
                          >
                            <Switch checked={plan.is_active} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(plan)}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(plan.id)}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Coupons Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Ticket className="w-5 h-5 text-primary" />
              <CardTitle>Cupons de Desconto</CardTitle>
            </div>
            <Dialog open={isCouponDialogOpen} onOpenChange={(open) => {
              setIsCouponDialogOpen(open);
              if (!open) resetCouponForm();
            }}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="w-4 h-4" />
                  Novo Cupom
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>
                    {editingCoupon ? "Editar Cupom" : "Novo Cupom de Desconto"}
                  </DialogTitle>
                  <DialogDescription>
                    {editingCoupon
                      ? "Atualize as informações do cupom."
                      : "Crie um novo cupom de desconto para a loja."}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="coupon_code">Código do Cupom *</Label>
                    <Input
                      id="coupon_code"
                      value={couponFormData.code}
                      onChange={(e) =>
                        setCouponFormData({ ...couponFormData, code: e.target.value.toUpperCase() })
                      }
                      placeholder="Ex: DESCONTO10"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="discount_percent">Desconto (%) *</Label>
                      <Input
                        id="discount_percent"
                        type="number"
                        min="1"
                        max="100"
                        value={couponFormData.discount_percent}
                        onChange={(e) =>
                          setCouponFormData({ ...couponFormData, discount_percent: e.target.value })
                        }
                        placeholder="10"
                      />
                    </div>
                    <div>
                      <Label htmlFor="coupon_quantity">Quantidade *</Label>
                      <Input
                        id="coupon_quantity"
                        type="number"
                        min="1"
                        value={couponFormData.quantity}
                        onChange={(e) =>
                          setCouponFormData({ ...couponFormData, quantity: e.target.value })
                        }
                        placeholder="100"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="min_price">Valor Mínimo do Plano (R$)</Label>
                    <Input
                      id="min_price"
                      type="number"
                      min="0"
                      step="0.01"
                      value={couponFormData.min_price}
                      onChange={(e) =>
                        setCouponFormData({ ...couponFormData, min_price: e.target.value })
                      }
                      placeholder="30.00"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Cupom só pode ser usado em planos acima deste valor. 0 = sem limite.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      id="coupon_is_active"
                      checked={couponFormData.is_active}
                      onCheckedChange={(checked) =>
                        setCouponFormData({ ...couponFormData, is_active: checked })
                      }
                    />
                    <Label htmlFor="coupon_is_active">Cupom Ativo</Label>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsCouponDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button onClick={handleCouponSubmit}>
                    {editingCoupon ? "Salvar" : "Criar Cupom"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
          <CardDescription>
            Gerencie os cupons de desconto disponíveis na loja.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingCoupons ? (
            <div className="text-center py-8 text-muted-foreground">
              Carregando...
            </div>
          ) : coupons.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Nenhum cupom cadastrado
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                     <TableHead>Código</TableHead>
                    <TableHead>Desconto</TableHead>
                    <TableHead>Valor Mín.</TableHead>
                    <TableHead>Quantidade</TableHead>
                    <TableHead>Usados</TableHead>
                    <TableHead>Disponíveis</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[120px]">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {coupons.map((coupon) => (
                    <TableRow key={coupon.id}>
                      <TableCell className="font-medium font-mono">{coupon.code}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-green-600">
                          {coupon.discount_percent}%
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {coupon.min_price > 0 ? `R$ ${Number(coupon.min_price).toFixed(2)}` : "Sem limite"}
                      </TableCell>
                      <TableCell>{coupon.quantity}</TableCell>
                      <TableCell>{coupon.used_count}</TableCell>
                      <TableCell>
                        <Badge variant={coupon.quantity - coupon.used_count > 0 ? "default" : "destructive"}>
                          {coupon.quantity - coupon.used_count}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={coupon.is_active ? "default" : "secondary"}>
                          {coupon.is_active ? "Ativo" : "Inativo"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => toggleCouponActive(coupon)}
                            title={coupon.is_active ? "Desativar" : "Ativar"}
                          >
                            <Switch checked={coupon.is_active} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleCouponEdit(coupon)}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleCouponDelete(coupon.id)}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminShop;
