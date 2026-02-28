import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "@/hooks/use-toast";
import { Plus, Trash2, Play, Users, Gift, Eye, CheckCircle2, XCircle, Trophy, Calendar, RotateCcw, ShieldCheck, Image as ImageIcon, Pencil, EyeOff, AlertTriangle, Ban, ShieldOff } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import ImageUpload from "./ImageUpload";
import { ptBR } from "date-fns/locale";

interface ShopPlan {
  id: string;
  name: string;
  cash_amount: number;
  gp_amount: number;
  crown_amount: number;
  price: number;
}

interface Raffle {
  id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  status: string;
  scheduled_at: string | null;
  completed_at: string | null;
  created_at: string;
}

interface RafflePackage {
  id: string;
  raffle_id: string;
  shop_plan_id: string | null;
  winner_user_id: string | null;
  pin_awarded_id: string | null;
  pin_confirmed: boolean;
  drawn_at: string | null;
  shop_plan?: ShopPlan;
  is_manual?: boolean;
  manual_pin?: string | null;
  manual_pin_currency?: string | null;
  manual_description?: string | null;
}

interface ManualPackage {
  description: string;
  pin: string;
  currency: string;
}

interface Participant {
  id: string;
  raffle_id: string;
  user_id: string;
  discord_username: string;
  discord_verified: boolean;
  is_hidden: boolean;
  participated_at: string;
  profile?: {
    nick: string | null;
    email: string;
  };
}

interface AvailablePinsCount {
  shop_plan_id: string;
  count: number;
}

interface RaffleBan {
  id: string;
  user_id: string;
  ban_type: string;
  reason: string | null;
  created_at: string;
  profile?: {
    nick: string | null;
    email: string;
  };
}

const AdminRaffles = () => {
  const [raffles, setRaffles] = useState<Raffle[]>([]);
  const [shopPlans, setShopPlans] = useState<ShopPlan[]>([]);
  const [availablePins, setAvailablePins] = useState<AvailablePinsCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [editingRaffle, setEditingRaffle] = useState<Raffle | null>(null);
  const [isDrawDialogOpen, setIsDrawDialogOpen] = useState(false);
  const [selectedRaffle, setSelectedRaffle] = useState<Raffle | null>(null);
  const [rafflePackages, setRafflePackages] = useState<RafflePackage[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [drawing, setDrawing] = useState(false);
  const [raffleBans, setRaffleBans] = useState<RaffleBan[]>([]);
  const [isBanDialogOpen, setIsBanDialogOpen] = useState(false);
  const [banTargetUser, setBanTargetUser] = useState<{ user_id: string; nick: string; email: string } | null>(null);
  const [banType, setBanType] = useState<string>("silent");
  const [banReason, setBanReason] = useState("");
  const [isBanListDialogOpen, setIsBanListDialogOpen] = useState(false);
  const [isAddPackageOpen, setIsAddPackageOpen] = useState(false);
  const [addPlanQty, setAddPlanQty] = useState<Record<string, number>>({});
  const [addManualPackages, setAddManualPackages] = useState<ManualPackage[]>([]);
  const [addManualDescription, setAddManualDescription] = useState("");
  const [addManualPin, setAddManualPin] = useState("");
  const [addManualCurrency, setAddManualCurrency] = useState("CASH");
  const [editExistingPackages, setEditExistingPackages] = useState<RafflePackage[]>([]);

  // Form state
  const [formTitle, setFormTitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formImageUrl, setFormImageUrl] = useState("");
  const [formScheduledAt, setFormScheduledAt] = useState("");

  // planId -> quantity (how many winners for that same package)
  const [selectedPlanQty, setSelectedPlanQty] = useState<Record<string, number>>({});

  // Manual packages state
  const [manualPackages, setManualPackages] = useState<ManualPackage[]>([]);
  const [newManualDescription, setNewManualDescription] = useState("");
  const [newManualPin, setNewManualPin] = useState("");
  const [newManualCurrency, setNewManualCurrency] = useState("CASH");

  useEffect(() => {
    fetchData();
    fetchRaffleBans();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch raffles
      const { data: rafflesData, error: rafflesError } = await supabase
        .from("raffles")
        .select("*")
        .order("created_at", { ascending: false });

      if (rafflesError) throw rafflesError;
      setRaffles(rafflesData || []);

      // Fetch shop plans
      const { data: plansData, error: plansError } = await supabase
        .from("shop_plans")
        .select("id, name, cash_amount, gp_amount, crown_amount, price")
        .eq("is_active", true);

      if (plansError) throw plansError;
      setShopPlans(plansData || []);

      // Fetch available pins count per plan
      const { data: pinsData, error: pinsError } = await supabase
        .from("cash_pins")
        .select("shop_plan_id")
        .eq("is_used", false);

      if (pinsError) throw pinsError;
      
      // Count pins per plan
      const pinsCount: Record<string, number> = {};
      (pinsData || []).forEach((pin: { shop_plan_id: string }) => {
        pinsCount[pin.shop_plan_id] = (pinsCount[pin.shop_plan_id] || 0) + 1;
      });
      
      setAvailablePins(
        Object.entries(pinsCount).map(([shop_plan_id, count]) => ({
          shop_plan_id,
          count,
        }))
      );
    } catch (error: any) {
      toast({
        title: "Erro ao carregar dados",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getAvailablePinsForPlan = (planId: string) => {
    const found = availablePins.find((p) => p.shop_plan_id === planId);
    return found?.count || 0;
  };

  const handleCreateRaffle = async () => {
    if (!formTitle.trim()) {
      toast({ title: "Título obrigatório", variant: "destructive" });
      return;
    }

    const planIds = Object.keys(selectedPlanQty).filter((id) => (selectedPlanQty[id] ?? 0) > 0);

    if (planIds.length === 0 && manualPackages.length === 0) {
      toast({ title: "Selecione pelo menos um pacote ou adicione um PIN manual", variant: "destructive" });
      return;
    }

    // Check if all selected plans have enough available pins for the selected quantity
    for (const planId of planIds) {
      const qty = Math.max(1, Number(selectedPlanQty[planId] ?? 1));
      const available = getAvailablePinsForPlan(planId);
      if (available < qty) {
        const plan = shopPlans.find((p) => p.id === planId);
        toast({
          title: "PIN insuficiente",
          description: `O pacote "${plan?.name}" precisa de ${qty} PIN(s), mas há apenas ${available} disponível(is).`,
          variant: "destructive",
        });
        return;
      }
    }

    try {
      // Create raffle
      const { data: raffleData, error: raffleError } = await supabase
        .from("raffles")
        .insert({
          title: formTitle,
          description: formDescription || null,
          image_url: formImageUrl || null,
          scheduled_at: formScheduledAt || null,
          status: "pending",
        })
        .select()
        .single();

      if (raffleError) throw raffleError;

      // Create shop-based packages (repeat the same plan N times)
      const shopPackages = planIds.flatMap((planId) => {
        const qty = Math.max(1, Number(selectedPlanQty[planId] ?? 1));
        return Array.from({ length: qty }, () => ({
          raffle_id: raffleData.id,
          shop_plan_id: planId,
          is_manual: false,
        }));
      });

      // Create manual packages
      const manualPkgs = manualPackages.map((mp) => ({
        raffle_id: raffleData.id,
        shop_plan_id: null,
        is_manual: true,
        manual_pin: mp.pin,
        manual_pin_currency: mp.currency,
        manual_description: mp.description,
      }));

      const allPackages = [...shopPackages, ...manualPkgs];
      
      if (allPackages.length > 0) {
        const { error: packagesError } = await supabase.from("raffle_packages").insert(allPackages);
        if (packagesError) throw packagesError;
      }

      toast({ title: "Sorteio criado com sucesso!" });
      resetForm();
      setIsCreateDialogOpen(false);
      fetchData();
    } catch (error: any) {
      toast({
        title: "Erro ao criar sorteio",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setFormTitle("");
    setFormDescription("");
    setFormImageUrl("");
    setFormScheduledAt("");
    setSelectedPlanQty({});
    setEditingRaffle(null);
    setManualPackages([]);
    setNewManualDescription("");
    setNewManualPin("");
    setNewManualCurrency("CASH");
  };

  const addManualPackage = () => {
    if (!newManualDescription.trim() || !newManualPin.trim()) {
      toast({ title: "Preencha descrição e PIN", variant: "destructive" });
      return;
    }
    setManualPackages((prev) => [
      ...prev,
      { description: newManualDescription, pin: newManualPin, currency: newManualCurrency },
    ]);
    setNewManualDescription("");
    setNewManualPin("");
    setNewManualCurrency("CASH");
  };

  const removeManualPackage = (index: number) => {
    setManualPackages((prev) => prev.filter((_, i) => i !== index));
  };

  const openEditDialog = async (raffle: Raffle) => {
    setEditingRaffle(raffle);
    setFormTitle(raffle.title);
    setFormDescription(raffle.description || "");
    setFormImageUrl(raffle.image_url || "");
    setFormScheduledAt(raffle.scheduled_at ? new Date(raffle.scheduled_at).toISOString().slice(0, 16) : "");
    setAddPlanQty({});
    setAddManualPackages([]);
    setAddManualDescription("");
    setAddManualPin("");
    setAddManualCurrency("CASH");

    // Load existing packages for this raffle
    try {
      const { data: packagesData } = await supabase
        .from("raffle_packages")
        .select("*, pin_confirmed, is_manual, manual_pin, manual_pin_currency, manual_description")
        .eq("raffle_id", raffle.id);

      if (packagesData && packagesData.length > 0) {
        const planIds = packagesData.filter((p: any) => !p.is_manual && p.shop_plan_id).map((p: any) => p.shop_plan_id);
        let plansData: ShopPlan[] = [];
        if (planIds.length > 0) {
          const { data } = await supabase
            .from("shop_plans")
            .select("id, name, cash_amount, gp_amount, crown_amount, price")
            .in("id", planIds);
          plansData = data || [];
        }
        setEditExistingPackages(packagesData.map((pkg: any) => ({
          ...pkg,
          shop_plan: pkg.is_manual ? undefined : plansData.find((p) => p.id === pkg.shop_plan_id),
        })));
      } else {
        setEditExistingPackages([]);
      }
    } catch (error) {
      console.error("Error loading packages:", error);
      setEditExistingPackages([]);
    }

    setIsEditDialogOpen(true);
  };

  const handleUpdateRaffle = async () => {
    if (!editingRaffle) return;
    
    if (!formTitle.trim()) {
      toast({ title: "Título obrigatório", variant: "destructive" });
      return;
    }

    try {
      const { error } = await supabase
        .from("raffles")
        .update({
          title: formTitle,
          description: formDescription || null,
          image_url: formImageUrl || null,
          scheduled_at: formScheduledAt || null,
        })
        .eq("id", editingRaffle.id);

      if (error) throw error;

      // Add new packages if any selected
      const planIds = Object.keys(addPlanQty).filter((id) => (addPlanQty[id] ?? 0) > 0);
      
      if (planIds.length > 0 || addManualPackages.length > 0) {
        // Check PIN availability
        for (const planId of planIds) {
          const qty = Math.max(1, Number(addPlanQty[planId] ?? 1));
          const available = getAvailablePinsForPlan(planId);
          if (available < qty) {
            const plan = shopPlans.find((p) => p.id === planId);
            toast({
              title: "PIN insuficiente",
              description: `O pacote "${plan?.name}" precisa de ${qty} PIN(s), mas há apenas ${available} disponível(is).`,
              variant: "destructive",
            });
            return;
          }
        }

        const shopPackages = planIds.flatMap((planId) => {
          const qty = Math.max(1, Number(addPlanQty[planId] ?? 1));
          return Array.from({ length: qty }, () => ({
            raffle_id: editingRaffle.id,
            shop_plan_id: planId,
            is_manual: false,
          }));
        });

        const manualPkgs = addManualPackages.map((mp) => ({
          raffle_id: editingRaffle.id,
          shop_plan_id: null,
          is_manual: true,
          manual_pin: mp.pin,
          manual_pin_currency: mp.currency,
          manual_description: mp.description,
        }));

        const allNewPackages = [...shopPackages, ...manualPkgs];
        if (allNewPackages.length > 0) {
          const { error: pkgError } = await supabase.from("raffle_packages").insert(allNewPackages);
          if (pkgError) throw pkgError;
        }
      }

      toast({ title: "Sorteio atualizado com sucesso!" });
      resetForm();
      setEditExistingPackages([]);
      setIsEditDialogOpen(false);
      fetchData();
    } catch (error: any) {
      toast({
        title: "Erro ao atualizar sorteio",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleTogglePlan = (planId: string) => {
    setSelectedPlanQty((prev) => {
      if (prev[planId]) {
        const next = { ...prev };
        delete next[planId];
        return next;
      }
      return { ...prev, [planId]: 1 };
    });
  };

  const handleActivateRaffle = async (raffleId: string) => {
    try {
      const { error } = await supabase
        .from("raffles")
        .update({ status: "active" })
        .eq("id", raffleId);

      if (error) throw error;
      toast({ title: "Sorteio ativado!" });
      fetchData();
    } catch (error: any) {
      toast({
        title: "Erro ao ativar sorteio",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleCancelRaffle = async (raffleId: string) => {
    try {
      const { error } = await supabase
        .from("raffles")
        .update({ status: "cancelled" })
        .eq("id", raffleId);

      if (error) throw error;
      toast({ title: "Sorteio cancelado" });
      fetchData();
    } catch (error: any) {
      toast({
        title: "Erro ao cancelar sorteio",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleDeleteRaffle = async (raffleId: string) => {
    try {
      const { error } = await supabase
        .from("raffles")
        .delete()
        .eq("id", raffleId);

      if (error) throw error;
      toast({ title: "Sorteio excluído" });
      fetchData();
    } catch (error: any) {
      toast({
        title: "Erro ao excluir sorteio",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleViewRaffle = async (raffle: Raffle) => {
    setSelectedRaffle(raffle);

    try {
      // Fetch packages with shop plan info
      const { data: packagesData, error: packagesError } = await supabase
        .from("raffle_packages")
        .select("*, pin_confirmed, is_manual, manual_pin, manual_pin_currency, manual_description")
        .eq("raffle_id", raffle.id);

      if (packagesError) throw packagesError;

      // Fetch shop plans for non-manual packages
      const planIds = (packagesData || [])
        .filter((p) => !p.is_manual && p.shop_plan_id)
        .map((p) => p.shop_plan_id);
      
      let plansData: ShopPlan[] = [];
      if (planIds.length > 0) {
        const { data } = await supabase
          .from("shop_plans")
          .select("id, name, cash_amount, gp_amount, crown_amount, price")
          .in("id", planIds);
        plansData = data || [];
      }

      const packagesWithPlans = (packagesData || []).map((pkg) => ({
        ...pkg,
        shop_plan: pkg.is_manual ? undefined : plansData.find((p) => p.id === pkg.shop_plan_id),
      }));

      setRafflePackages(packagesWithPlans);

      // Fetch participants with profiles (ALL including hidden for admin)
      const { data: participantsData, error: participantsError } = await supabase
        .from("raffle_participants")
        .select("id, raffle_id, user_id, discord_username, discord_verified, is_hidden, participated_at")
        .eq("raffle_id", raffle.id);

      if (participantsError) throw participantsError;

      // Fetch profiles for participants
      const userIds = participantsData?.map((p) => p.user_id) || [];
      if (userIds.length > 0) {
        const { data: profilesData } = await supabase
          .from("profiles")
          .select("id, nick, email")
          .in("id", userIds);

        const participantsWithProfiles = (participantsData || []).map((p) => ({
          ...p,
          is_hidden: p.is_hidden ?? false,
          profile: profilesData?.find((pr) => pr.id === p.user_id),
        }));

        setParticipants(participantsWithProfiles);
      } else {
        setParticipants([]);
      }

      setIsAddPackageOpen(false);
      setIsViewDialogOpen(true);
    } catch (error: any) {
      toast({
        title: "Erro ao carregar detalhes",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleVerifyParticipant = async (participantId: string, verified: boolean) => {
    try {
      const { error } = await supabase
        .from("raffle_participants")
        .update({ discord_verified: verified })
        .eq("id", participantId);

      if (error) throw error;

      setParticipants((prev) =>
        prev.map((p) =>
          p.id === participantId ? { ...p, discord_verified: verified } : p
        )
      );

      toast({ title: verified ? "Participante verificado!" : "Verificação removida" });
    } catch (error: any) {
      toast({
        title: "Erro ao atualizar verificação",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleHideParticipant = async (participantId: string, hidden: boolean) => {
    try {
      const { error } = await supabase
        .from("raffle_participants")
        .update({ is_hidden: hidden })
        .eq("id", participantId);

      if (error) throw error;

      setParticipants((prev) =>
        prev.map((p) =>
          p.id === participantId ? { ...p, is_hidden: hidden } : p
        )
      );

      toast({ 
        title: hidden ? "Participante ocultado do sorteio" : "Participante reativado no sorteio",
        description: hidden ? "Este usuário não será sorteado, mas ainda aparece como participante para ele." : "Este usuário voltará a participar do sorteio.",
      });
    } catch (error: any) {
      toast({
        title: "Erro ao atualizar participante",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleRemoveParticipant = async (participantId: string) => {
    try {
      const { error } = await supabase
        .from("raffle_participants")
        .delete()
        .eq("id", participantId);

      if (error) throw error;

      setParticipants((prev) => prev.filter((p) => p.id !== participantId));
      toast({ title: "Participante removido" });
    } catch (error: any) {
      toast({
        title: "Erro ao remover participante",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const fetchRaffleBans = async () => {
    const { data: bansData } = await supabase
      .from("raffle_bans")
      .select("*")
      .order("created_at", { ascending: false });

    if (bansData && bansData.length > 0) {
      const userIds = bansData.map((b: any) => b.user_id);
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("id, nick, email")
        .in("id", userIds);

      setRaffleBans(
        bansData.map((b: any) => ({
          ...b,
          profile: profilesData?.find((p: any) => p.id === b.user_id),
        }))
      );
    } else {
      setRaffleBans([]);
    }
  };

  const openBanDialog = (participant: Participant) => {
    setBanTargetUser({
      user_id: participant.user_id,
      nick: participant.profile?.nick || "Desconhecido",
      email: participant.profile?.email || "",
    });
    setBanType("silent");
    setBanReason("");
    setIsBanDialogOpen(true);
  };

  const handleBanUser = async () => {
    if (!banTargetUser) return;

    try {
      const { error } = await supabase.from("raffle_bans").insert({
        user_id: banTargetUser.user_id,
        ban_type: banType,
        reason: banReason || null,
      });

      if (error) {
        if (error.code === "23505") {
          toast({ title: "Usuário já está banido dos sorteios", variant: "destructive" });
        } else {
          throw error;
        }
      } else {
        toast({
          title: "Usuário banido dos sorteios",
          description: banType === "silent"
            ? "Ele poderá se inscrever mas nunca será sorteado"
            : "Ele será impedido de se inscrever em qualquer sorteio",
        });

        // If silent ban, also hide in current raffle
        if (banType === "silent" && selectedRaffle) {
          const participant = participants.find((p) => p.user_id === banTargetUser.user_id);
          if (participant && !participant.is_hidden) {
            await handleHideParticipant(participant.id, true);
          }
        }
      }

      setIsBanDialogOpen(false);
      fetchRaffleBans();
    } catch (error: any) {
      toast({
        title: "Erro ao banir usuário",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleUnbanUser = async (banId: string) => {
    try {
      const { error } = await supabase.from("raffle_bans").delete().eq("id", banId);
      if (error) throw error;
      toast({ title: "Ban removido com sucesso" });
      fetchRaffleBans();
    } catch (error: any) {
      toast({ title: "Erro ao remover ban", description: error.message, variant: "destructive" });
    }
  };

  const handleAddPackagesToRaffle = async () => {
    if (!selectedRaffle) return;

    const planIds = Object.keys(addPlanQty).filter((id) => (addPlanQty[id] ?? 0) > 0);

    if (planIds.length === 0 && addManualPackages.length === 0) {
      toast({ title: "Selecione pelo menos um pacote ou adicione um PIN manual", variant: "destructive" });
      return;
    }

    // Check PIN availability
    for (const planId of planIds) {
      const qty = Math.max(1, Number(addPlanQty[planId] ?? 1));
      const available = getAvailablePinsForPlan(planId);
      if (available < qty) {
        const plan = shopPlans.find((p) => p.id === planId);
        toast({
          title: "PIN insuficiente",
          description: `O pacote "${plan?.name}" precisa de ${qty} PIN(s), mas há apenas ${available} disponível(is).`,
          variant: "destructive",
        });
        return;
      }
    }

    try {
      const shopPackages = planIds.flatMap((planId) => {
        const qty = Math.max(1, Number(addPlanQty[planId] ?? 1));
        return Array.from({ length: qty }, () => ({
          raffle_id: selectedRaffle.id,
          shop_plan_id: planId,
          is_manual: false,
        }));
      });

      const manualPkgs = addManualPackages.map((mp) => ({
        raffle_id: selectedRaffle.id,
        shop_plan_id: null,
        is_manual: true,
        manual_pin: mp.pin,
        manual_pin_currency: mp.currency,
        manual_description: mp.description,
      }));

      const allPackages = [...shopPackages, ...manualPkgs];

      if (allPackages.length > 0) {
        const { error } = await supabase.from("raffle_packages").insert(allPackages);
        if (error) throw error;
      }

      toast({ title: `${allPackages.length} pacote(s) adicionado(s) com sucesso!` });
      setAddPlanQty({});
      setAddManualPackages([]);
      setAddManualDescription("");
      setAddManualPin("");
      setAddManualCurrency("CASH");
      setIsAddPackageOpen(false);

      // Refresh view
      await handleViewRaffle(selectedRaffle);
      await fetchData();
    } catch (error: any) {
      toast({
        title: "Erro ao adicionar pacotes",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const addManualPackageToActive = () => {
    if (!addManualDescription.trim() || !addManualPin.trim()) {
      toast({ title: "Preencha descrição e PIN", variant: "destructive" });
      return;
    }
    setAddManualPackages((prev) => [
      ...prev,
      { description: addManualDescription, pin: addManualPin, currency: addManualCurrency },
    ]);
    setAddManualDescription("");
    setAddManualPin("");
    setAddManualCurrency("CASH");
  };

  const openDrawDialog = (raffle: Raffle) => {
    handleViewRaffle(raffle).then(() => {
      setIsDrawDialogOpen(true);
    });
  };

  const executeRaffle = async () => {
    if (!selectedRaffle) return;

    // Exclude hidden participants and banned users from draw
    const bannedUserIds = new Set(raffleBans.map((b) => b.user_id));
    const verifiedParticipants = participants.filter((p) => p.discord_verified && !p.is_hidden && !bannedUserIds.has(p.user_id));

    if (verifiedParticipants.length === 0) {
      toast({
        title: "Nenhum participante verificado elegível",
        description: "Verifique pelo menos um participante no Discord antes de sortear",
        variant: "destructive",
      });
      return;
    }

    // Get packages that haven't been drawn yet
    const undrawnPackages = rafflePackages.filter((p) => !p.winner_user_id);

    if (undrawnPackages.length === 0) {
      toast({
        title: "Todos os pacotes já foram sorteados",
        variant: "destructive",
      });
      return;
    }

    if (verifiedParticipants.length < undrawnPackages.length) {
      toast({
        title: "Participantes insuficientes",
        description: `Existem ${undrawnPackages.length} pacotes mas apenas ${verifiedParticipants.length} participantes verificados`,
        variant: "destructive",
      });
      return;
    }

    setDrawing(true);

    try {
      // Shuffle participants
      const shuffled = [...verifiedParticipants].sort(() => Math.random() - 0.5);
      const usedUserIds = new Set<string>();

      for (const pkg of undrawnPackages) {
        // Find a participant who hasn't won yet
        const winner = shuffled.find((p) => !usedUserIds.has(p.user_id));

        if (!winner) {
          toast({
            title: "Erro no sorteio",
            description: "Não há participantes suficientes",
            variant: "destructive",
          });
          break;
        }

        usedUserIds.add(winner.user_id);

        // For manual packages, no need to find a PIN - it's already defined
        if (pkg.is_manual) {
          // Update raffle package with winner (manual PIN already stored in manual_pin)
          const { error: updatePackageError } = await supabase
            .from("raffle_packages")
            .update({
              winner_user_id: winner.user_id,
              drawn_at: new Date().toISOString(),
            })
            .eq("id", pkg.id);

          if (updatePackageError) throw updatePackageError;
        } else {
          // For shop packages, find an available PIN
          const { data: pinData, error: pinError } = await supabase
            .from("cash_pins")
            .select("id, pin_code")
            .eq("shop_plan_id", pkg.shop_plan_id)
            .eq("is_used", false)
            .limit(1)
            .single();

          if (pinError || !pinData) {
            toast({
              title: "Erro ao encontrar PIN",
              description: `Não há PIN disponível para o pacote ${pkg.shop_plan?.name}`,
              variant: "destructive",
            });
            continue;
          }

          // Mark PIN as used
          const { error: updatePinError } = await supabase
            .from("cash_pins")
            .update({
              is_used: true,
              purchased_by: winner.user_id,
              purchased_at: new Date().toISOString(),
            })
            .eq("id", pinData.id);

          if (updatePinError) throw updatePinError;

          // Update raffle package with winner
          const { error: updatePackageError } = await supabase
            .from("raffle_packages")
            .update({
              winner_user_id: winner.user_id,
              pin_awarded_id: pinData.id,
              drawn_at: new Date().toISOString(),
            })
            .eq("id", pkg.id);

          if (updatePackageError) throw updatePackageError;
        }
      }

      toast({ title: "Sorteio realizado com sucesso! Confirme os ganhadores para finalizar." });
      setIsDrawDialogOpen(false);
      setIsViewDialogOpen(false);
      fetchData();
    } catch (error: any) {
      toast({
        title: "Erro ao realizar sorteio",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setDrawing(false);
    }
  };

  const handleConfirmPin = async (packageId: string) => {
    try {
      // Load package details
      const { data: pkg, error: pkgError } = await supabase
        .from("raffle_packages")
        .select("id, raffle_id, shop_plan_id, winner_user_id, pin_awarded_id, pin_confirmed, is_manual, manual_pin")
        .eq("id", packageId)
        .single();

      if (pkgError) throw pkgError;
      if (!pkg?.winner_user_id) {
        toast({
          title: "Sem vencedor",
          description: "Você precisa sortear um vencedor antes de confirmar o PIN.",
          variant: "destructive",
        });
        return;
      }

      // For manual packages, no need to find a shop PIN - it's already defined
      if (pkg.is_manual) {
        // Just confirm the manual package
        const { error: confirmError } = await supabase
          .from("raffle_packages")
          .update({ pin_confirmed: true })
          .eq("id", packageId);

        if (confirmError) throw confirmError;
      } else {
        // For shop packages, if no PIN assigned, assign one now
        if (!pkg.pin_awarded_id) {
          const { data: pinData, error: pinError } = await supabase
            .from("cash_pins")
            .select("id")
            .eq("shop_plan_id", pkg.shop_plan_id)
            .eq("is_used", false)
            .limit(1)
            .single();

          if (pinError || !pinData) {
            toast({
              title: "Sem PIN disponível",
              description: "Não há PIN disponível para este pacote.",
              variant: "destructive",
            });
            return;
          }

          const { error: pinUpdateError } = await supabase
            .from("cash_pins")
            .update({
              is_used: true,
              purchased_by: pkg.winner_user_id,
              purchased_at: new Date().toISOString(),
            })
            .eq("id", pinData.id);

          if (pinUpdateError) throw pinUpdateError;

          const { error: attachError } = await supabase
            .from("raffle_packages")
            .update({ pin_awarded_id: pinData.id })
            .eq("id", pkg.id);

          if (attachError) throw attachError;
        }

        const { error: confirmError } = await supabase
          .from("raffle_packages")
          .update({ pin_confirmed: true })
          .eq("id", packageId);

        if (confirmError) throw confirmError;
      }

      setRafflePackages((prev) =>
        prev.map((p) => (p.id === packageId ? { ...p, pin_confirmed: true } : p))
      );

      toast({ title: "PIN confirmado e liberado para o vencedor!" });

      // Auto-finalize raffle when all packages are confirmed
      if (selectedRaffle) {
        const { data: allPkgs, error: allError } = await supabase
          .from("raffle_packages")
          .select("id, winner_user_id, pin_confirmed")
          .eq("raffle_id", selectedRaffle.id);

        if (allError) throw allError;

        const allDone = (allPkgs || []).every((p) => !!p.winner_user_id && p.pin_confirmed === true);
        if (allDone) {
          const { error: finishError } = await supabase
            .from("raffles")
            .update({ status: "finished", completed_at: new Date().toISOString() })
            .eq("id", selectedRaffle.id);

          if (finishError) throw finishError;
          toast({ title: "Sorteio finalizado!" });
          await fetchData();
        }
      }
    } catch (error: any) {
      toast({
        title: "Erro ao confirmar PIN",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleRedraw = async (packageId: string) => {
    const pkg = rafflePackages.find((p) => p.id === packageId);
    if (!pkg) return;

    const bannedUserIdsRedraw = new Set(raffleBans.map((b) => b.user_id));
    const verifiedParticipants = participants.filter((p) => p.discord_verified && !p.is_hidden && !bannedUserIdsRedraw.has(p.user_id));
    const alreadyWonUserIds = rafflePackages
      .filter((p) => p.winner_user_id && p.id !== packageId)
      .map((p) => p.winner_user_id);

    const eligibleParticipants = verifiedParticipants.filter(
      (p) => !alreadyWonUserIds.includes(p.user_id) && p.user_id !== pkg.winner_user_id
    );

    if (eligibleParticipants.length === 0) {
      toast({
        title: "Nenhum outro participante elegível",
        description: "Não há outros participantes verificados para sortear",
        variant: "destructive",
      });
      return;
    }

    setDrawing(true);

    try {
      // Pick a new random winner
      const newWinner = eligibleParticipants[Math.floor(Math.random() * eligibleParticipants.length)];

      // For manual packages, just update the winner
      if (pkg.is_manual) {
        await supabase
          .from("raffle_packages")
          .update({
            winner_user_id: newWinner.user_id,
            pin_confirmed: false,
            drawn_at: new Date().toISOString(),
          })
          .eq("id", packageId);
      } else {
        // If there was a previous PIN awarded, mark it as unused again
        if (pkg.pin_awarded_id) {
          await supabase
            .from("cash_pins")
            .update({
              is_used: false,
              purchased_by: null,
              purchased_at: null,
            })
            .eq("id", pkg.pin_awarded_id);
        }

        // Find a new available PIN
        const { data: pinData, error: pinError } = await supabase
          .from("cash_pins")
          .select("id, pin_code")
          .eq("shop_plan_id", pkg.shop_plan_id)
          .eq("is_used", false)
          .limit(1)
          .single();

        if (pinError || !pinData) {
          toast({
            title: "Erro ao encontrar PIN",
            description: `Não há PIN disponível para o pacote ${pkg.shop_plan?.name}`,
            variant: "destructive",
          });
          return;
        }

        // Mark new PIN as used
        await supabase
          .from("cash_pins")
          .update({
            is_used: true,
            purchased_by: newWinner.user_id,
            purchased_at: new Date().toISOString(),
          })
          .eq("id", pinData.id);

        // Update package with new winner (not confirmed yet)
        await supabase
          .from("raffle_packages")
          .update({
            winner_user_id: newWinner.user_id,
            pin_awarded_id: pinData.id,
            pin_confirmed: false,
            drawn_at: new Date().toISOString(),
          })
          .eq("id", packageId);
      }

      toast({ title: "Re-sorteio realizado! Novo vencedor selecionado." });
      
      // Refresh data
      if (selectedRaffle) {
        await handleViewRaffle(selectedRaffle);
      }
    } catch (error: any) {
      toast({
        title: "Erro ao re-sortear",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setDrawing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge variant="secondary">Pendente</Badge>;
      case "active":
        return <Badge className="bg-green-500 hover:bg-green-600">Ativo</Badge>;
      case "completed":
        return <Badge className="bg-amber-500 hover:bg-amber-600">Sorteado</Badge>;
      case "finished":
        return <Badge className="bg-blue-500 hover:bg-blue-600">Finalizado</Badge>;
      case "cancelled":
        return <Badge variant="destructive">Cancelado</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-pulse text-muted-foreground">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Gift className="w-5 h-5" />
            Gerenciar Sorteios
          </CardTitle>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => { fetchRaffleBans(); setIsBanListDialogOpen(true); }} className="gap-2">
              <Ban className="w-4 h-4" />
              Banidos ({raffleBans.length})
            </Button>
            <Button onClick={() => setIsCreateDialogOpen(true)} className="gap-2">
              <Plus className="w-4 h-4" />
              Novo Sorteio
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {raffles.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              Nenhum sorteio cadastrado
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Título</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Agendado</TableHead>
                  <TableHead>Criado em</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {raffles.map((raffle) => (
                  <TableRow key={raffle.id}>
                    <TableCell className="font-medium">{raffle.title}</TableCell>
                    <TableCell>{getStatusBadge(raffle.status)}</TableCell>
                    <TableCell>
                      {raffle.scheduled_at
                        ? format(new Date(raffle.scheduled_at), "dd/MM/yyyy HH:mm", { locale: ptBR })
                        : "-"}
                    </TableCell>
                    <TableCell>
                      {format(new Date(raffle.created_at), "dd/MM/yyyy", { locale: ptBR })}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewRaffle(raffle)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>

                        {(raffle.status === "pending" || raffle.status === "active") && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditDialog(raffle)}
                            className="text-blue-600 hover:text-blue-700"
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                        )}

                        {raffle.status === "pending" && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleActivateRaffle(raffle.id)}
                            className="text-green-600 hover:text-green-700"
                          >
                            <Play className="w-4 h-4" />
                          </Button>
                        )}

                        {raffle.status === "active" && (
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => openDrawDialog(raffle)}
                            className="gap-1"
                          >
                            <Trophy className="w-4 h-4" />
                            Sortear
                          </Button>
                        )}

                        {(raffle.status === "pending" || raffle.status === "active") && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleCancelRaffle(raffle.id)}
                            className="text-orange-600 hover:text-orange-700"
                          >
                            <XCircle className="w-4 h-4" />
                          </Button>
                        )}

                        {(raffle.status === "cancelled" || raffle.status === "completed") && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDeleteRaffle(raffle.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create Raffle Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Criar Novo Sorteio</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="title">Título *</Label>
              <Input
                id="title"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Ex: Sorteio de Ano Novo"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                id="description"
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="Descrição opcional do sorteio"
              />
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4" />
                Imagem do Sorteio
              </Label>
              <ImageUpload
                value={formImageUrl}
                onChange={setFormImageUrl}
                folder="raffles"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="scheduled">Agendar para (opcional)</Label>
              <Input
                id="scheduled"
                type="datetime-local"
                value={formScheduledAt}
                onChange={(e) => setFormScheduledAt(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Pacotes da Loja (opcional)</Label>
              <p className="text-xs text-muted-foreground mb-2">
                Defina quantos ganhadores terão para cada pacote (ex: 10x o mesmo pacote)
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-64 overflow-y-auto p-1">
                {shopPlans.map((plan) => {
                  const available = getAvailablePinsForPlan(plan.id);
                  const checked = !!selectedPlanQty[plan.id];
                  const qty = selectedPlanQty[plan.id] ?? 1;

                  return (
                    <div
                      key={plan.id}
                      className={`space-y-3 p-3 rounded-lg border ${
                        checked ? "border-primary bg-primary/5" : "border-border"
                      } ${available === 0 ? "opacity-50" : ""}`}
                    >
                      <div className="flex items-start gap-3">
                        <Checkbox
                          id={`plan-${plan.id}`}
                          checked={checked}
                          onCheckedChange={() => handleTogglePlan(plan.id)}
                          disabled={available === 0}
                        />
                        <div className="flex-1">
                          <label htmlFor={`plan-${plan.id}`} className="font-medium cursor-pointer">
                            {plan.name}
                          </label>
                          <div className="text-xs text-muted-foreground mt-1">
                            {plan.cash_amount > 0 && `${plan.cash_amount} CASH `}
                            {plan.gp_amount > 0 && `${plan.gp_amount} GP `}
                            {plan.crown_amount > 0 && `${plan.crown_amount} Crown`}
                          </div>
                          <Badge
                            variant={available > 0 ? "secondary" : "destructive"}
                            className="mt-1 text-xs"
                          >
                            {available} PIN{available !== 1 ? "s" : ""} disponíveis
                          </Badge>
                        </div>
                      </div>

                      {checked && (
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label htmlFor={`qty-${plan.id}`} className="text-xs">
                              Quantidade de ganhadores
                            </Label>
                            <Input
                              id={`qty-${plan.id}`}
                              type="number"
                              min={1}
                              max={available || 1}
                              value={qty}
                              onChange={(e) => {
                                const next = Math.max(1, Number(e.target.value || 1));
                                setSelectedPlanQty((prev) => ({ ...prev, [plan.id]: next }));
                              }}
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Total de PINs necessários</Label>
                            <div className="h-10 flex items-center rounded-md border border-input bg-background px-3 text-sm">
                              {Math.max(1, Number(qty || 1))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Manual PINs Section */}
            <div className="space-y-3 border-t pt-4">
              <Label className="flex items-center gap-2">
                <Gift className="w-4 h-4" />
                PINs Manuais (opcional)
              </Label>
              <p className="text-xs text-muted-foreground">
                Adicione PINs personalizados que não estão cadastrados na loja
              </p>

              {/* List of added manual packages */}
              {manualPackages.length > 0 && (
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {manualPackages.map((mp, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2 bg-muted/50 rounded-lg"
                    >
                      <div className="flex-1">
                        <span className="font-medium text-sm">{mp.description}</span>
                        <div className="text-xs text-muted-foreground">
                          PIN: <code className="bg-muted px-1 rounded">{mp.pin}</code> • {mp.currency}
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeManualPackage(idx)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {/* Add new manual package form */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                <div className="md:col-span-2">
                  <Input
                    placeholder="Descrição (ex: 5000 CASH)"
                    value={newManualDescription}
                    onChange={(e) => setNewManualDescription(e.target.value)}
                  />
                </div>
                <div>
                  <Input
                    placeholder="PIN"
                    value={newManualPin}
                    onChange={(e) => setNewManualPin(e.target.value)}
                  />
                </div>
                <div className="flex gap-2">
                  <select
                    value={newManualCurrency}
                    onChange={(e) => setNewManualCurrency(e.target.value)}
                    className="flex-1 h-10 rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="CASH">CASH</option>
                    <option value="GP">GP</option>
                    <option value="CROWN">CROWN</option>
                    <option value="OUTRO">OUTRO</option>
                  </select>
                  <Button type="button" size="sm" onClick={addManualPackage} className="h-10">
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleCreateRaffle}>Criar Sorteio</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Raffle Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={(open) => {
        setIsEditDialogOpen(open);
        if (!open) resetForm();
      }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Sorteio</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-title">Título *</Label>
              <Input
                id="edit-title"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Ex: Sorteio de Ano Novo"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-description">Descrição</Label>
              <Textarea
                id="edit-description"
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="Descrição opcional do sorteio"
              />
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4" />
                Imagem do Sorteio
              </Label>
              <ImageUpload
                value={formImageUrl}
                onChange={setFormImageUrl}
                folder="raffles"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-scheduled">Agendar para (opcional)</Label>
              <Input
                id="edit-scheduled"
                type="datetime-local"
                value={formScheduledAt}
                onChange={(e) => setFormScheduledAt(e.target.value)}
              />
            </div>

            {/* Existing Packages */}
            <div className="space-y-3 border-t pt-4">
              <Label className="flex items-center gap-2">
                <Gift className="w-4 h-4" />
                Pacotes Atuais ({editExistingPackages.length})
              </Label>
              {editExistingPackages.length > 0 && (
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {editExistingPackages.map((pkg) => (
                    <div key={pkg.id} className="flex items-center justify-between p-2 bg-muted/50 rounded-lg">
                      <div className="flex-1">
                        <span className="font-medium text-sm">
                          {pkg.is_manual ? pkg.manual_description : pkg.shop_plan?.name || "Pacote"}
                        </span>
                        <div className="text-xs text-muted-foreground">
                          {pkg.is_manual
                            ? <>PIN: <code className="bg-muted px-1 rounded">{pkg.manual_pin}</code> • {pkg.manual_pin_currency}</>
                            : <>{pkg.shop_plan?.cash_amount && pkg.shop_plan.cash_amount > 0 ? `${pkg.shop_plan.cash_amount} CASH ` : ""}{pkg.shop_plan?.gp_amount && pkg.shop_plan.gp_amount > 0 ? `${pkg.shop_plan.gp_amount} GP ` : ""}{pkg.shop_plan?.crown_amount && pkg.shop_plan.crown_amount > 0 ? `${pkg.shop_plan.crown_amount} Crown` : ""}</>
                          }
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {pkg.winner_user_id ? (
                          <Badge className="bg-green-500 text-xs">Sorteado</Badge>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive h-7 px-2"
                            onClick={async () => {
                              try {
                                const { error } = await supabase.from("raffle_packages").delete().eq("id", pkg.id);
                                if (error) throw error;
                                setEditExistingPackages((prev) => prev.filter((p) => p.id !== pkg.id));
                                toast({ title: "Pacote removido" });
                              } catch (err: any) {
                                toast({ title: "Erro ao remover", description: err.message, variant: "destructive" });
                              }
                            }}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add New Packages */}
            <div className="space-y-3 border-t pt-4">
              <Label className="flex items-center gap-2">
                <Plus className="w-4 h-4" />
                Adicionar Novos Pacotes
              </Label>
              <p className="text-xs text-muted-foreground">
                Selecione pacotes da loja ou adicione PINs manuais para incluir no sorteio
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-48 overflow-y-auto p-1">
                {shopPlans.map((plan) => {
                  const available = getAvailablePinsForPlan(plan.id);
                  const checked = !!addPlanQty[plan.id];
                  const qty = addPlanQty[plan.id] ?? 1;

                  return (
                    <div
                      key={plan.id}
                      className={`p-2 rounded border text-sm ${checked ? "border-primary bg-primary/5" : "border-border"} ${available === 0 ? "opacity-50" : ""}`}
                    >
                      <div className="flex items-start gap-2">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => {
                            setAddPlanQty((prev) => {
                              if (prev[plan.id]) {
                                const next = { ...prev };
                                delete next[plan.id];
                                return next;
                              }
                              return { ...prev, [plan.id]: 1 };
                            });
                          }}
                          disabled={available === 0}
                        />
                        <div className="flex-1">
                          <span className="font-medium text-xs">{plan.name}</span>
                          <div className="text-xs text-muted-foreground">
                            {plan.cash_amount > 0 && `${plan.cash_amount} CASH `}
                            {plan.gp_amount > 0 && `${plan.gp_amount} GP `}
                            {plan.crown_amount > 0 && `${plan.crown_amount} Crown`}
                          </div>
                          <Badge variant={available > 0 ? "secondary" : "destructive"} className="text-xs mt-1">
                            {available} PIN(s)
                          </Badge>
                        </div>
                      </div>
                      {checked && (
                        <div className="mt-2">
                          <Label className="text-xs">Quantidade</Label>
                          <Input
                            type="number"
                            min={1}
                            max={available || 1}
                            value={qty}
                            onChange={(e) => {
                              const next = Math.max(1, Number(e.target.value || 1));
                              setAddPlanQty((prev) => ({ ...prev, [plan.id]: next }));
                            }}
                            className="h-7 text-xs"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Manual PINs */}
              <div className="space-y-2 border-t pt-3">
                <Label className="text-xs flex items-center gap-1">
                  <Gift className="w-3 h-3" />
                  PINs Manuais
                </Label>
                {addManualPackages.length > 0 && (
                  <div className="space-y-1">
                    {addManualPackages.map((mp, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2 bg-muted/50 rounded text-xs">
                        <span>{mp.description} — <code>{mp.pin}</code> ({mp.currency})</span>
                        <Button variant="ghost" size="sm" className="h-6 px-1 text-destructive" onClick={() => setAddManualPackages((prev) => prev.filter((_, i) => i !== idx))}>
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <div className="md:col-span-2">
                    <Input placeholder="Descrição (ex: 5000 CASH)" value={addManualDescription} onChange={(e) => setAddManualDescription(e.target.value)} />
                  </div>
                  <div>
                    <Input placeholder="PIN" value={addManualPin} onChange={(e) => setAddManualPin(e.target.value)} />
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={addManualCurrency}
                      onChange={(e) => setAddManualCurrency(e.target.value)}
                      className="flex-1 h-10 rounded-md border border-input bg-background px-3 text-sm"
                    >
                      <option value="CASH">CASH</option>
                      <option value="GP">GP</option>
                      <option value="CROWN">CROWN</option>
                      <option value="OUTRO">OUTRO</option>
                    </select>
                    <Button type="button" size="sm" onClick={addManualPackageToActive} className="h-10">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setIsEditDialogOpen(false);
              resetForm();
            }}>
              Cancelar
            </Button>
            <Button onClick={handleUpdateRaffle}>Salvar Alterações</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Raffle Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedRaffle?.title}
              {selectedRaffle && getStatusBadge(selectedRaffle.status)}
            </DialogTitle>
            <DialogDescription>
              {selectedRaffle?.description || "Sem descrição"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Packages */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold flex items-center gap-2">
                  <Gift className="w-4 h-4" />
                  Pacotes do Sorteio ({rafflePackages.length})
                </h4>
                {selectedRaffle && (selectedRaffle.status === "active" || selectedRaffle.status === "pending") && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsAddPackageOpen(!isAddPackageOpen)}
                    className="gap-1"
                  >
                    <Plus className="w-4 h-4" />
                    Adicionar Pacotes
                  </Button>
                )}
              </div>

              {/* Add packages form - shown inline */}
              {isAddPackageOpen && selectedRaffle && (selectedRaffle.status === "active" || selectedRaffle.status === "pending") && (
                <div className="border border-primary/30 rounded-lg p-4 space-y-4 mb-4 bg-primary/5">
                  <h5 className="font-semibold text-sm">Adicionar Novos Pacotes</h5>

                  {/* Shop plans */}
                  <div className="space-y-2">
                    <Label className="text-xs">Pacotes da Loja</Label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                      {shopPlans.map((plan) => {
                        const available = getAvailablePinsForPlan(plan.id);
                        const checked = !!addPlanQty[plan.id];
                        const qty = addPlanQty[plan.id] ?? 1;

                        return (
                          <div
                            key={plan.id}
                            className={`p-2 rounded border text-sm ${checked ? "border-primary bg-primary/5" : "border-border"} ${available === 0 ? "opacity-50" : ""}`}
                          >
                            <div className="flex items-start gap-2">
                              <Checkbox
                                checked={checked}
                                onCheckedChange={() => {
                                  setAddPlanQty((prev) => {
                                    if (prev[plan.id]) {
                                      const next = { ...prev };
                                      delete next[plan.id];
                                      return next;
                                    }
                                    return { ...prev, [plan.id]: 1 };
                                  });
                                }}
                                disabled={available === 0}
                              />
                              <div className="flex-1">
                                <span className="font-medium text-xs">{plan.name}</span>
                                <div className="text-xs text-muted-foreground">
                                  {plan.cash_amount > 0 && `${plan.cash_amount} CASH `}
                                  {plan.gp_amount > 0 && `${plan.gp_amount} GP `}
                                  {plan.crown_amount > 0 && `${plan.crown_amount} Crown`}
                                </div>
                                <Badge variant={available > 0 ? "secondary" : "destructive"} className="text-xs mt-1">
                                  {available} PIN(s)
                                </Badge>
                              </div>
                            </div>
                            {checked && (
                              <div className="mt-2">
                                <Input
                                  type="number"
                                  min={1}
                                  max={available || 1}
                                  value={qty}
                                  onChange={(e) => {
                                    const next = Math.max(1, Number(e.target.value || 1));
                                    setAddPlanQty((prev) => ({ ...prev, [plan.id]: next }));
                                  }}
                                  className="h-7 text-xs"
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Manual PINs */}
                  <div className="space-y-2 border-t pt-3">
                    <Label className="text-xs flex items-center gap-1">
                      <Gift className="w-3 h-3" />
                      PINs Manuais
                    </Label>
                    {addManualPackages.length > 0 && (
                      <div className="space-y-1">
                        {addManualPackages.map((mp, idx) => (
                          <div key={idx} className="flex items-center justify-between p-2 bg-muted/50 rounded text-xs">
                            <span>{mp.description} — <code>{mp.pin}</code> ({mp.currency})</span>
                            <Button variant="ghost" size="sm" className="h-6 px-1 text-destructive" onClick={() => setAddManualPackages((prev) => prev.filter((_, i) => i !== idx))}>
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="grid grid-cols-4 gap-2">
                      <Input placeholder="Descrição" value={addManualDescription} onChange={(e) => setAddManualDescription(e.target.value)} className="col-span-2 h-8 text-xs" />
                      <Input placeholder="PIN" value={addManualPin} onChange={(e) => setAddManualPin(e.target.value)} className="h-8 text-xs" />
                      <Button variant="outline" size="sm" onClick={addManualPackageToActive} className="h-8 text-xs">
                        <Plus className="w-3 h-3 mr-1" /> Add
                      </Button>
                    </div>
                  </div>

                  <div className="flex gap-2 justify-end">
                    <Button variant="outline" size="sm" onClick={() => {
                      setIsAddPackageOpen(false);
                      setAddPlanQty({});
                      setAddManualPackages([]);
                    }}>
                      Cancelar
                    </Button>
                    <Button size="sm" onClick={handleAddPackagesToRaffle} className="gap-1">
                      <Plus className="w-3 h-3" />
                      Confirmar Adição
                    </Button>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                {rafflePackages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                  >
                    <div>
                      {pkg.is_manual ? (
                        <>
                          <span className="font-medium">{pkg.manual_description}</span>
                          <Badge variant="outline" className="ml-2 text-xs">Manual</Badge>
                          <div className="text-xs text-muted-foreground">
                            PIN: <code className="bg-muted px-1 rounded">{pkg.manual_pin}</code> • {pkg.manual_pin_currency}
                          </div>
                        </>
                      ) : (
                        <>
                          <span className="font-medium">{pkg.shop_plan?.name}</span>
                          <div className="text-xs text-muted-foreground">
                            {pkg.shop_plan?.cash_amount && pkg.shop_plan.cash_amount > 0 && `${pkg.shop_plan.cash_amount} CASH `}
                            {pkg.shop_plan?.gp_amount && pkg.shop_plan.gp_amount > 0 && `${pkg.shop_plan.gp_amount} GP `}
                            {pkg.shop_plan?.crown_amount && pkg.shop_plan.crown_amount > 0 && `${pkg.shop_plan.crown_amount} Crown`}
                          </div>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {pkg.winner_user_id ? (
                        <Badge className="bg-green-500">
                          <Trophy className="w-3 h-3 mr-1" />
                          Sorteado
                        </Badge>
                      ) : (
                        <>
                          <Badge variant="secondary">Aguardando</Badge>
                          {selectedRaffle && (selectedRaffle.status === "active" || selectedRaffle.status === "pending") && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-destructive hover:text-destructive"
                              onClick={async () => {
                                try {
                                  const { error } = await supabase.from("raffle_packages").delete().eq("id", pkg.id);
                                  if (error) throw error;
                                  setRafflePackages((prev) => prev.filter((p) => p.id !== pkg.id));
                                  toast({ title: "Pacote removido" });
                                } catch (error: any) {
                                  toast({ title: "Erro ao remover", description: error.message, variant: "destructive" });
                                }
                              }}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>



            {/* Participants */}
            <div>
              <h4 className="font-semibold mb-3 flex items-center gap-2">
                <Users className="w-4 h-4" />
                Participantes ({participants.length})
                <span className="text-xs font-normal text-muted-foreground ml-1">
                  ({participants.filter(p => !p.is_hidden).length} elegíveis, {participants.filter(p => p.is_hidden).length} ocultos)
                </span>
              </h4>
              {participants.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum participante ainda</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nick</TableHead>
                      <TableHead>E-mail</TableHead>
                      <TableHead>Discord</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {participants.map((p) => (
                      <TableRow key={p.id} className={p.is_hidden ? "opacity-50" : ""}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {p.profile?.nick || "-"}
                            {p.is_hidden && (
                              <span title="Oculto do sorteio">
                                <EyeOff className="w-3 h-3 text-muted-foreground" />
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">{p.profile?.email}</TableCell>
                        <TableCell>{p.discord_username}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {p.discord_verified ? (
                              <CheckCircle2 className="w-4 h-4 text-green-500" />
                            ) : (
                              <XCircle className="w-4 h-4 text-muted-foreground" />
                            )}
                            {p.is_hidden && (
                              <AlertTriangle className="w-4 h-4 text-yellow-500" />
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            {selectedRaffle?.status === "active" && (
                              <Button
                                variant={p.discord_verified ? "outline" : "default"}
                                size="sm"
                                onClick={() => handleVerifyParticipant(p.id, !p.discord_verified)}
                                className="h-7 px-2 text-xs"
                              >
                                {p.discord_verified ? "Des-verificar" : "Verificar"}
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              title={p.is_hidden ? "Reativar no sorteio" : "Ocultar do sorteio (silencioso)"}
                              onClick={() => handleHideParticipant(p.id, !p.is_hidden)}
                              className={`h-7 px-2 ${p.is_hidden ? "text-green-600 hover:text-green-700" : "text-yellow-600 hover:text-yellow-700"}`}
                            >
                              {p.is_hidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              title="Remover participante"
                              onClick={() => handleRemoveParticipant(p.id)}
                              className="h-7 px-2 text-destructive hover:text-destructive"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                            {!raffleBans.find((b) => b.user_id === p.user_id) && (
                              <Button
                                variant="ghost"
                                size="sm"
                                title="Banir permanentemente dos sorteios"
                                onClick={() => openBanDialog(p)}
                                className="h-7 px-2 text-red-700 hover:text-red-800 hover:bg-red-100"
                              >
                                <Ban className="w-3.5 h-3.5" />
                              </Button>
                            )}
                            {raffleBans.find((b) => b.user_id === p.user_id) && (
                              <Badge variant="destructive" className="text-xs h-7 flex items-center gap-1">
                                <Ban className="w-3 h-3" />
                                Banido
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>

            {/* Winners (for completed or active raffles with winners) */}
            {rafflePackages.some((pkg) => pkg.winner_user_id) && (
              <div>
                <h4 className="font-semibold mb-3 flex items-center gap-2 text-green-600">
                  <Trophy className="w-4 h-4" />
                  Vencedores
                </h4>
                <div className="space-y-3">
                  {rafflePackages
                    .filter((pkg) => pkg.winner_user_id)
                    .map((pkg) => {
                      const winner = participants.find(
                        (p) => p.user_id === pkg.winner_user_id
                      );
                      return (
                        <div
                          key={pkg.id}
                          className={`p-4 rounded-lg border ${
                            pkg.pin_confirmed 
                              ? "bg-green-500/10 border-green-500/30" 
                              : "bg-yellow-500/10 border-yellow-500/30"
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div>
                              <span className={`font-medium ${pkg.pin_confirmed ? "text-green-600" : "text-yellow-600"}`}>
                                {winner?.profile?.nick || "Desconhecido"}
                              </span>
                              <span className="text-sm text-muted-foreground ml-2">
                                ({winner?.profile?.email})
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge className={pkg.pin_confirmed ? "bg-green-500" : "bg-yellow-500"}>
                                {pkg.is_manual ? pkg.manual_description : pkg.shop_plan?.name}
                              </Badge>
                              {pkg.pin_confirmed ? (
                                <Badge className="bg-green-600 gap-1">
                                  <ShieldCheck className="w-3 h-3" />
                                  Confirmado
                                </Badge>
                              ) : (
                                <Badge variant="secondary" className="gap-1">
                                  Aguardando confirmação
                                </Badge>
                              )}
                            </div>
                          </div>

                          {/* Action buttons */}
                          {!pkg.pin_confirmed && (
                            <div className="flex gap-2 mt-3">
                              <Button
                                size="sm"
                                onClick={() => handleConfirmPin(pkg.id)}
                                className="gap-1 bg-green-600 hover:bg-green-700"
                              >
                                <ShieldCheck className="w-4 h-4" />
                                Confirmar e Liberar PIN
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleRedraw(pkg.id)}
                                disabled={drawing}
                                className="gap-1 text-orange-600 border-orange-600 hover:bg-orange-600 hover:text-white"
                              >
                                <RotateCcw className="w-4 h-4" />
                                Re-sortear
                              </Button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Draw Confirmation Dialog */}
      <Dialog open={isDrawDialogOpen} onOpenChange={setIsDrawDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-yellow-500" />
              Realizar Sorteio
            </DialogTitle>
            <DialogDescription>
              Você está prestes a sortear {rafflePackages.filter((p) => !p.winner_user_id).length}{" "}
              pacote(s) entre{" "}
              <strong>{participants.filter((p) => p.discord_verified && !p.is_hidden).length}</strong>{" "}
              participante(s) elegível(is).
            </DialogDescription>
          </DialogHeader>

          <div className="py-4 space-y-3">
            <p className="text-sm text-muted-foreground">
              Apenas participantes verificados no Discord serão considerados. Cada participante
              pode ganhar apenas um pacote.
            </p>
            {participants.filter(p => p.is_hidden).length > 0 && (
              <div className="bg-yellow-500/10 border border-yellow-500/30 p-3 rounded-lg text-sm flex items-center gap-2">
                <EyeOff className="w-4 h-4 text-yellow-600 flex-shrink-0" />
                <span className="text-yellow-700 dark:text-yellow-400">
                  <strong>{participants.filter(p => p.is_hidden).length}</strong> participante(s) estão ocultos e não serão sorteados.
                </span>
              </div>
            )}
            {participants.filter((p) => p.discord_verified && !p.is_hidden).length === 0 && (
              <div className="bg-destructive/10 text-destructive p-3 rounded-lg text-sm">
                Nenhum participante verificado elegível. Verifique os participantes que estão
                online no Discord antes de sortear.
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDrawDialogOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={executeRaffle}
              disabled={
                drawing || participants.filter((p) => p.discord_verified && !p.is_hidden).length === 0
              }
              className="gap-2"
            >
              {drawing ? (
                <>
                  <span className="animate-spin">⏳</span>
                  Sorteando...
                </>
              ) : (
                <>
                  <Trophy className="w-4 h-4" />
                  Sortear Agora
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Ban User Dialog */}
      <Dialog open={isBanDialogOpen} onOpenChange={setIsBanDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Ban className="w-5 h-5" />
              Banir dos Sorteios
            </DialogTitle>
            <DialogDescription>
              Banir <strong>{banTargetUser?.nick}</strong> ({banTargetUser?.email}) permanentemente dos sorteios.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Tipo de Banimento</Label>
              <Select value={banType} onValueChange={setBanType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="silent">
                    Silencioso — pode se inscrever, nunca será sorteado
                  </SelectItem>
                  <SelectItem value="blocked">
                    Bloqueado — impedido de se inscrever nos sorteios
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Motivo (opcional)</Label>
              <Input
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                placeholder="Motivo do banimento"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsBanDialogOpen(false)}>Cancelar</Button>
            <Button variant="destructive" onClick={handleBanUser} className="gap-2">
              <Ban className="w-4 h-4" />
              Confirmar Banimento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Ban List Dialog */}
      <Dialog open={isBanListDialogOpen} onOpenChange={setIsBanListDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Ban className="w-5 h-5" />
              Usuários Banidos dos Sorteios ({raffleBans.length})
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            {raffleBans.length === 0 ? (
              <p className="text-center text-muted-foreground">Nenhum usuário banido</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nick</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Motivo</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {raffleBans.map((ban) => (
                    <TableRow key={ban.id}>
                      <TableCell>{ban.profile?.nick || "-"}</TableCell>
                      <TableCell className="text-sm">{ban.profile?.email || "-"}</TableCell>
                      <TableCell>
                        <Badge variant={ban.ban_type === "blocked" ? "destructive" : "secondary"}>
                          {ban.ban_type === "blocked" ? "Bloqueado" : "Silencioso"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{ban.reason || "-"}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleUnbanUser(ban.id)}
                          className="h-7 px-2 text-green-600 hover:text-green-700"
                          title="Remover ban"
                        >
                          <ShieldOff className="w-3.5 h-3.5 mr-1" />
                          Desbanir
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminRaffles;