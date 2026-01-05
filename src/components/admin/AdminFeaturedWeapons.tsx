import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Sparkles, X, GripVertical, Search, Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

interface Weapon {
  id: string;
  name: string;
  image_url: string | null;
  category: string;
  weapon_type: string;
  is_featured: boolean;
  featured_order: number;
}

const AdminFeaturedWeapons = () => {
  const [featuredWeapons, setFeaturedWeapons] = useState<Weapon[]>([]);
  const [allWeapons, setAllWeapons] = useState<Weapon[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const fetchWeapons = async () => {
    const { data: featured, error: featuredError } = await supabase
      .from("weapons")
      .select("*")
      .eq("is_active", true)
      .eq("is_featured", true)
      .order("featured_order", { ascending: true });

    if (!featuredError && featured) {
      setFeaturedWeapons(featured);
    }

    const { data: all, error: allError } = await supabase
      .from("weapons")
      .select("*")
      .eq("is_active", true)
      .eq("is_featured", false)
      .order("name", { ascending: true });

    if (!allError && all) {
      setAllWeapons(all);
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchWeapons();
  }, []);

  const addToFeatured = async (weapon: Weapon) => {
    const newOrder = featuredWeapons.length;
    
    const { error } = await supabase
      .from("weapons")
      .update({ is_featured: true, featured_order: newOrder })
      .eq("id", weapon.id);

    if (error) {
      toast.error("Erro ao adicionar arma em destaque");
      return;
    }

    toast.success("Arma adicionada aos destaques!");
    setDialogOpen(false);
    fetchWeapons();
  };

  const removeFromFeatured = async (weaponId: string) => {
    const { error } = await supabase
      .from("weapons")
      .update({ is_featured: false, featured_order: 0 })
      .eq("id", weaponId);

    if (error) {
      toast.error("Erro ao remover arma dos destaques");
      return;
    }

    toast.success("Arma removida dos destaques!");
    fetchWeapons();
  };

  const moveWeapon = async (weaponId: string, direction: "up" | "down") => {
    const currentIndex = featuredWeapons.findIndex((w) => w.id === weaponId);
    if (currentIndex === -1) return;

    const newIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
    if (newIndex < 0 || newIndex >= featuredWeapons.length) return;

    const updatedWeapons = [...featuredWeapons];
    [updatedWeapons[currentIndex], updatedWeapons[newIndex]] = [
      updatedWeapons[newIndex],
      updatedWeapons[currentIndex],
    ];

    // Update order in database
    const updates = updatedWeapons.map((weapon, index) =>
      supabase
        .from("weapons")
        .update({ featured_order: index })
        .eq("id", weapon.id)
    );

    await Promise.all(updates);
    fetchWeapons();
  };

  const getCategoryLabel = (category: string) => {
    const categories: Record<string, string> = {
      Assault: "Fuzileiro",
      SMG: "SMG",
      Sniper: "Sniper",
      Shotgun: "Escopeta",
      LMG: "Metralhadora",
      Pistol: "Pistola",
      Knife: "Faca",
      Grenade: "Granada",
      Other: "Outros",
    };
    return categories[category] || category;
  };

  const filteredWeapons = allWeapons.filter((weapon) =>
    weapon.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return <div className="text-center py-8">Carregando...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <h2 className="text-xl font-semibold">Armas em Destaque na Home</h2>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Arma
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Selecionar Arma para Destaque</DialogTitle>
            </DialogHeader>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar arma..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <ScrollArea className="h-[400px] pr-4">
              <div className="grid grid-cols-2 gap-3">
                {filteredWeapons.map((weapon) => (
                  <Card
                    key={weapon.id}
                    className="cursor-pointer hover:border-primary transition-colors"
                    onClick={() => addToFeatured(weapon)}
                  >
                    <CardContent className="p-3">
                      <div className="flex items-center gap-3">
                        {weapon.image_url ? (
                          <img
                            src={weapon.image_url}
                            alt={weapon.name}
                            className="w-16 h-12 object-contain bg-muted rounded"
                          />
                        ) : (
                          <div className="w-16 h-12 bg-muted rounded flex items-center justify-center text-xs text-muted-foreground">
                            Sem img
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate text-sm">
                            {weapon.name}
                          </p>
                          <Badge variant="outline" className="text-xs">
                            {getCategoryLabel(weapon.category)}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                {filteredWeapons.length === 0 && (
                  <p className="col-span-2 text-center text-muted-foreground py-8">
                    Nenhuma arma encontrada
                  </p>
                )}
              </div>
            </ScrollArea>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            Armas em Destaque ({featuredWeapons.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {featuredWeapons.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              Nenhuma arma em destaque. Clique em "Adicionar Arma" para começar.
            </p>
          ) : (
            <div className="space-y-2">
              {featuredWeapons.map((weapon, index) => (
                <div
                  key={weapon.id}
                  className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
                >
                  <div className="flex flex-col gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      disabled={index === 0}
                      onClick={() => moveWeapon(weapon.id, "up")}
                    >
                      <GripVertical className="h-4 w-4 rotate-90" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      disabled={index === featuredWeapons.length - 1}
                      onClick={() => moveWeapon(weapon.id, "down")}
                    >
                      <GripVertical className="h-4 w-4 rotate-90" />
                    </Button>
                  </div>
                  <span className="text-muted-foreground font-mono text-sm w-6">
                    {index + 1}
                  </span>
                  {weapon.image_url ? (
                    <img
                      src={weapon.image_url}
                      alt={weapon.name}
                      className="w-20 h-14 object-contain bg-muted rounded"
                    />
                  ) : (
                    <div className="w-20 h-14 bg-muted rounded flex items-center justify-center text-xs text-muted-foreground">
                      Sem imagem
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{weapon.name}</p>
                    <Badge variant="outline" className="text-xs">
                      {getCategoryLabel(weapon.category)}
                    </Badge>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={() => removeFromFeatured(weapon.id)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">
        As armas em destaque aparecerão na seção "Novidades na Loja" na página
        inicial, logo após a seção de Download.
      </p>
    </div>
  );
};

export default AdminFeaturedWeapons;
