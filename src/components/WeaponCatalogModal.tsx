import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sword, Send, Info, Check, Image as ImageIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface Weapon {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  category: string;
}

interface WeaponCatalogModalProps {
  open: boolean;
  onClose: () => void;
  playerNick: string;
  planName: string;
  weaponCount: number;
  purchaseId?: string;
  userId?: string;
  shopPlanId?: string;
}

const WeaponCatalogModal = ({ open, onClose, playerNick, planName, weaponCount, purchaseId, userId, shopPlanId }: WeaponCatalogModalProps) => {
  const [weapons, setWeapons] = useState<Weapon[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedWeapons, setSelectedWeapons] = useState<Weapon[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      fetchWeapons();
      setSelectedWeapons([]);
    }
  }, [open]);

  const fetchWeapons = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("weapons")
        .select("id, name, description, image_url, category")
        .eq("is_active", true)
        .order("category", { ascending: true })
        .order("order_index", { ascending: true });

      if (error) throw error;
      setWeapons(data || []);
    } catch (error) {
      console.error("Error fetching weapons:", error);
      toast.error("Erro ao carregar catálogo de armas");
    } finally {
      setLoading(false);
    }
  };

  const toggleWeaponSelection = (weapon: Weapon) => {
    if (selectedWeapons.find(w => w.id === weapon.id)) {
      setSelectedWeapons(selectedWeapons.filter(w => w.id !== weapon.id));
    } else if (selectedWeapons.length < weaponCount) {
      setSelectedWeapons([...selectedWeapons, weapon]);
    } else {
      toast.error(`Você pode selecionar no máximo ${weaponCount} arma(s)`);
    }
  };

  const handleSubmit = async () => {
    if (selectedWeapons.length === 0) {
      toast.error("Selecione pelo menos uma arma");
      return;
    }

    setSubmitting(true);
    try {
      // Save weapon request to database if purchaseId is provided
      if (purchaseId && userId) {
        const weaponsData = selectedWeapons.map(w => ({
          id: w.id,
          name: w.name,
          category: w.category
        }));

        const { error: insertError } = await supabase
          .from("weapon_requests")
          .insert({
            user_id: userId,
            purchase_id: purchaseId,
            shop_plan_id: shopPlanId || purchaseId,
            weapon_count: weaponCount,
            weapons_selected: weaponsData,
            status: 'pending'
          });

        if (insertError) throw insertError;
      }

      // Send each weapon request to Telegram
      for (const weapon of selectedWeapons) {
        const { error } = await supabase.functions.invoke("telegram-weapon-request", {
          body: {
            weaponName: weapon.name,
            weaponDescription: weapon.description,
            playerNick,
            planName,
            requestDate: new Date().toISOString()
          }
        });

        if (error) throw error;
      }

      toast.success(`${selectedWeapons.length} arma(s) solicitada(s) com sucesso!`);
      setSelectedWeapons([]);
      onClose();
    } catch (error) {
      console.error("Error sending weapon request:", error);
      toast.error("Erro ao enviar solicitação. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (submitting) return;
    setSelectedWeapons([]);
    onClose();
  };

  // Group weapons by category
  const groupedWeapons = weapons.reduce((acc, weapon) => {
    if (!acc[weapon.category]) acc[weapon.category] = [];
    acc[weapon.category].push(weapon);
    return acc;
  }, {} as Record<string, Weapon[]>);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sword className="w-5 h-5 text-primary" />
            Escolha sua(s) Arma(s) Permanente(s)
          </DialogTitle>
          <DialogDescription>
            Selecione {weaponCount} arma(s) do catálogo abaixo. A(s) arma(s) será(ão) creditada(s) na sua conta.
          </DialogDescription>
        </DialogHeader>

        <Alert className="border-primary/50 bg-primary/10">
          <Info className="h-4 w-4 text-primary" />
          <AlertDescription>
            <strong>Pacote:</strong> {planName} | <strong>Nick:</strong> {playerNick} | <strong>Selecionadas:</strong> {selectedWeapons.length}/{weaponCount}
          </AlertDescription>
        </Alert>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : weapons.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            Nenhuma arma disponível no catálogo
          </div>
        ) : (
          <ScrollArea className="flex-1 pr-4 max-h-[400px]">
            <div className="space-y-6">
              {Object.entries(groupedWeapons).map(([category, categoryWeapons]) => (
                <div key={category}>
                  <h3 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wide">
                    {category}
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {categoryWeapons.map((weapon) => {
                      const isSelected = selectedWeapons.find(w => w.id === weapon.id);
                      return (
                        <div
                          key={weapon.id}
                          onClick={() => toggleWeaponSelection(weapon)}
                          className={`relative cursor-pointer rounded-lg border-2 p-3 transition-all hover:shadow-md ${
                            isSelected
                              ? "border-primary bg-primary/10"
                              : "border-border hover:border-primary/50"
                          }`}
                        >
                          {isSelected && (
                            <div className="absolute top-2 right-2 w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                              <Check className="w-4 h-4 text-primary-foreground" />
                            </div>
                          )}
                          
                          <div className="aspect-video mb-2 rounded overflow-hidden bg-muted">
                            {weapon.image_url ? (
                              <img
                                src={weapon.image_url}
                                alt={weapon.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <ImageIcon className="w-8 h-8 text-muted-foreground" />
                              </div>
                            )}
                          </div>
                          
                          <h4 className="font-medium text-sm truncate">{weapon.name}</h4>
                          {weapon.description && (
                            <p className="text-xs text-muted-foreground truncate mt-1">
                              {weapon.description}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}

        {selectedWeapons.length > 0 && (
          <div className="pt-4 border-t">
            <p className="text-sm text-muted-foreground mb-2">Armas selecionadas:</p>
            <div className="flex flex-wrap gap-2">
              {selectedWeapons.map((weapon) => (
                <Badge key={weapon.id} variant="secondary" className="gap-1">
                  {weapon.name}
                </Badge>
              ))}
            </div>
          </div>
        )}

        <DialogFooter className="flex gap-2 sm:gap-0">
          <Button variant="outline" onClick={handleClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={submitting || selectedWeapons.length === 0} 
            className="gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Enviando...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                Confirmar Seleção ({selectedWeapons.length})
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default WeaponCatalogModal;
