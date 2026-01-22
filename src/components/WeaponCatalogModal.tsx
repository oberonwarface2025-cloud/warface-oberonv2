import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Sword,
  Send,
  Info,
  Check,
  Image as ImageIcon,
  Loader2,
  ArrowLeft,
  Target,
  Heart,
  Wrench,
  Crosshair,
  Search,
  X,
  Swords,
  CircleDot,
} from "lucide-react";
import { toast } from "sonner";

interface Weapon {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  category: string;
  order_index: number | null;
}

interface SelectedWeapon {
  id: string;
  name: string;
  category: string;
  order_index?: number | null;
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
  // New props for pre-payment selection
  onWeaponsSelected?: (weapons: SelectedWeapon[]) => void;
  mode?: 'selection' | 'request'; // 'selection' = before payment, 'request' = after payment (legacy)
}

const CATEGORY_CONFIG: Record<string, { icon: React.ComponentType<{ className?: string }>; color: string; bgColor: string; borderColor: string }> = {
  "Fuzileiro": { icon: Target, color: "from-red-500 to-orange-500", bgColor: "bg-red-500/10", borderColor: "border-red-500/50" },
  "Médico": { icon: Heart, color: "from-green-500 to-emerald-500", bgColor: "bg-green-500/10", borderColor: "border-green-500/50" },
  "Engenheiro": { icon: Wrench, color: "from-yellow-500 to-amber-500", bgColor: "bg-yellow-500/10", borderColor: "border-yellow-500/50" },
  "Sniper": { icon: Crosshair, color: "from-blue-500 to-cyan-500", bgColor: "bg-blue-500/10", borderColor: "border-blue-500/50" },
  "Faca": { icon: Swords, color: "from-purple-500 to-violet-500", bgColor: "bg-purple-500/10", borderColor: "border-purple-500/50" },
  "Pistola": { icon: CircleDot, color: "from-pink-500 to-rose-500", bgColor: "bg-pink-500/10", borderColor: "border-pink-500/50" },
};

const WeaponCatalogModal = ({ 
  open, 
  onClose, 
  playerNick, 
  planName, 
  weaponCount, 
  purchaseId, 
  userId, 
  shopPlanId,
  onWeaponsSelected,
  mode = 'request'
}: WeaponCatalogModalProps) => {
  const [weapons, setWeapons] = useState<Weapon[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedWeapons, setSelectedWeapons] = useState<Weapon[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (open) {
      fetchWeapons();
      setSelectedWeapons([]);
      setSelectedCategory(null);
      setSearchQuery("");
    }
  }, [open]);

  const fetchWeapons = async () => {
    setLoading(true);
    try {
      // PostgREST has a default limit of 1000 rows. Fetch in pages to ensure all weapons load.
      const pageSize = 1000;
      let from = 0;
      const all: Weapon[] = [];

      while (true) {
        const { data, error } = await supabase
          .from("weapons")
          .select("id, name, description, image_url, category, order_index")
          .eq("is_active", true)
          .order("category", { ascending: true })
          .order("order_index", { ascending: true })
          .range(from, from + pageSize - 1);

        if (error) throw error;
        const chunk = (data || []) as Weapon[];
        all.push(...chunk);
        if (chunk.length < pageSize) break;
        from += pageSize;
      }

      setWeapons(all);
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

    // If mode is 'selection', just return the selected weapons without saving to DB
    if (mode === 'selection' && onWeaponsSelected) {
      const weaponsData: SelectedWeapon[] = selectedWeapons.map(w => ({
        id: w.id,
        name: w.name,
        category: w.category,
        order_index: w.order_index
      }));
      onWeaponsSelected(weaponsData);
      setSelectedWeapons([]);
      setSelectedCategory(null);
      return;
    }

    // Legacy mode: save to DB and send Telegram notification
    setSubmitting(true);
    try {
      // Save weapon request to database if purchaseId is provided
      let weaponRequestId: string | null = null;
      if (purchaseId && userId) {
        const weaponsData = selectedWeapons.map(w => ({
          id: w.id,
          name: w.name,
          category: w.category,
          order_index: w.order_index
        }));

        const { data: insertData, error: insertError } = await supabase
          .from("weapon_requests")
          .insert({
            user_id: userId,
            purchase_id: purchaseId,
            shop_plan_id: shopPlanId || purchaseId,
            weapon_count: weaponCount,
            weapons_selected: weaponsData,
            status: 'pending'
          })
          .select('id')
          .single();

        if (insertError) throw insertError;
        weaponRequestId = insertData?.id || null;
      }

      // Send all weapons in a single Telegram message
      const weaponsPayload = selectedWeapons.map(w => ({
        name: w.name,
        description: w.description,
        category: w.category,
        order_index: w.order_index
      }));

      const { error } = await supabase.functions.invoke("telegram-weapon-request", {
        body: {
          weapons: weaponsPayload,
          playerNick,
          planName,
          requestDate: new Date().toISOString(),
          weaponRequestId // Include the ID for the confirmation button
        }
      });

      if (error) throw error;

      toast.success(`${selectedWeapons.length} arma(s) solicitada(s) com sucesso!`);
      setSelectedWeapons([]);
      setSelectedCategory(null);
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
    setSelectedCategory(null);
    setSearchQuery("");
    onClose();
  };

  const handleBackToCategories = () => {
    setSelectedCategory(null);
    setSearchQuery("");
  };

  // Get unique categories from weapons
  const availableCategories = [...new Set(weapons.map(w => w.category))];

  // Filter weapons by selected category and search query
  const filteredWeapons = useMemo(() => {
    let result = selectedCategory 
      ? weapons.filter(w => w.category === selectedCategory)
      : [];
    
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(w => 
        w.name.toLowerCase().includes(query) ||
        (w.description && w.description.toLowerCase().includes(query))
      );
    }
    
    return result;
  }, [selectedCategory, weapons, searchQuery]);

  const buttonText = mode === 'selection' 
    ? `Confirmar e Continuar (${selectedWeapons.length})`
    : `Confirmar Seleção (${selectedWeapons.length})`;

  return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="w-[98vw] max-w-7xl h-[98vh] min-h-0 overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sword className="w-5 h-5 text-primary" />
              {selectedCategory ? (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleBackToCategories}
                    className="mr-2 h-8 px-2"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </Button>
                  Armas - {selectedCategory}
                </>
              ) : (
                "Escolha a Classe"
              )}
            </DialogTitle>
            <DialogDescription>
              {selectedCategory
                ? `Selecione ${weaponCount} arma(s) da classe ${selectedCategory}. ${mode === 'selection' ? 'Após confirmar, você será direcionado para o pagamento.' : 'A(s) arma(s) será(ão) creditada(s) na sua conta.'}`
                : "Primeiro, selecione a classe para ver as armas disponíveis."}
            </DialogDescription>
          </DialogHeader>

          <Alert className="border-primary/50 bg-primary/10">
            <Info className="h-4 w-4 text-primary" />
            <AlertDescription>
              <strong>Pacote:</strong> {planName} | <strong>Nick:</strong> {playerNick} |{" "}
              <strong>Selecionadas:</strong> {selectedWeapons.length}/{weaponCount}
            </AlertDescription>
          </Alert>

          {/* Scroll container (sempre com barra) */}
          <div className="flex-1 min-h-0 overflow-y-scroll overscroll-contain touch-pan-y pr-2 [scrollbar-gutter:stable] [-webkit-overflow-scrolling:touch]">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : weapons.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">Nenhuma arma disponível no catálogo</div>
            ) : !selectedCategory ? (
              <div className="grid grid-cols-2 gap-4 py-4">
                {availableCategories.map((category) => {
                  const config = CATEGORY_CONFIG[category as keyof typeof CATEGORY_CONFIG] || {
                    icon: Sword,
                    color: "from-gray-500 to-gray-600",
                    bgColor: "bg-gray-500/10",
                    borderColor: "border-gray-500/50",
                  };
                  const Icon = config.icon;
                  const categoryWeaponCount = weapons.filter((w) => w.category === category).length;

                  return (
                    <div
                      key={category}
                      onClick={() => setSelectedCategory(category)}
                      className={`relative cursor-pointer rounded-xl border-2 p-6 transition-all hover:scale-105 hover:shadow-lg ${config.bgColor} ${config.borderColor} hover:border-primary`}
                    >
                      <div className="flex flex-col items-center text-center gap-3">
                        <div className={`p-4 rounded-full bg-gradient-to-br ${config.color}`}>
                          <Icon className="w-8 h-8 text-white" />
                        </div>
                        <div>
                          <h3 className="text-xl font-bold">{category}</h3>
                          <p className="text-sm text-muted-foreground">{categoryWeaponCount} armas disponíveis</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col min-h-0 py-4">
                {/* Search Bar */}
                <div className="relative mb-4">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    placeholder="Buscar arma pelo nome..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 pr-10 h-12 text-base"
                  />
                  {searchQuery && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 p-0"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>

                {/* Results count */}
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-muted-foreground">{filteredWeapons.length} arma(s) encontrada(s)</span>
                  {searchQuery && (
                    <Badge variant="secondary" className="gap-1">
                      <Search className="w-3 h-3" />
                      "{searchQuery}"
                    </Badge>
                  )}
                </div>

                {filteredWeapons.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <Search className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>Nenhuma arma encontrada</p>
                    {searchQuery && (
                      <Button variant="link" onClick={() => setSearchQuery("")} className="mt-2">
                        Limpar busca
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 pb-6">
                    {filteredWeapons.map((weapon) => {
                      const isSelected = selectedWeapons.find((w) => w.id === weapon.id);
                      return (
                        <div
                          key={weapon.id}
                          onClick={() => toggleWeaponSelection(weapon)}
                          className={`relative cursor-pointer rounded-xl border-2 p-3 transition-all hover:shadow-xl hover:scale-[1.02] ${
                            isSelected
                              ? "border-primary bg-primary/10 ring-2 ring-primary/30 shadow-lg"
                              : "border-border hover:border-primary/50 bg-card"
                          }`}
                        >
                          {isSelected && (
                            <div className="absolute top-2 right-2 w-8 h-8 bg-primary rounded-full flex items-center justify-center z-10 shadow-lg">
                              <Check className="w-5 h-5 text-primary-foreground" />
                            </div>
                          )}

                          <div className="aspect-[16/10] mb-3 rounded-lg overflow-hidden bg-gradient-to-br from-muted to-muted/50 border">
                            {weapon.image_url ? (
                              <img
                                src={weapon.image_url}
                                alt={weapon.name}
                                loading="lazy"
                                className="w-full h-full object-contain p-2"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <ImageIcon className="w-12 h-12 text-muted-foreground" />
                              </div>
                            )}
                          </div>

                          <h4 className="font-bold text-sm leading-tight mb-1 line-clamp-2">{weapon.name}</h4>
                          {weapon.description && (
                            <p className="text-xs text-muted-foreground line-clamp-2">{weapon.description}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {selectedWeapons.length > 0 && (
            <div className="pt-4 border-t">
              <p className="text-sm text-muted-foreground mb-2">Armas selecionadas:</p>
              <div className="flex flex-wrap gap-2">
                {selectedWeapons.map((weapon) => (
                  <Badge key={weapon.id} variant="secondary" className="gap-1 py-1 px-3">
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
            {selectedCategory && (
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
                    {buttonText}
                  </>
                )}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
};

export default WeaponCatalogModal;
