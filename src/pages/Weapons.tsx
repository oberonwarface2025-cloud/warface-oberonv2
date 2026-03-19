import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/contexts/ThemeContext";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import EsportsNavigation from "@/components/layouts/EsportsNavigation";
import CombatV2Header from "@/components/layouts/CombatV2Header";
import {
  Sword,
  Search,
  X,
  Image as ImageIcon,
  Loader2,
  Target,
  Heart,
  Wrench,
  Crosshair,
  Swords,
  CircleDot,
  Eye,
  EyeOff,
  Filter,
} from "lucide-react";

interface Weapon {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  category: string;
  is_active: boolean;
  order_index: number;
}

const CATEGORY_CONFIG: Record<string, { icon: React.ComponentType<{ className?: string }>; color: string; bgColor: string; borderColor: string }> = {
  "Fuzileiro": { icon: Target, color: "from-red-500 to-orange-500", bgColor: "bg-red-500/10", borderColor: "border-red-500/50" },
  "Médico": { icon: Heart, color: "from-green-500 to-emerald-500", bgColor: "bg-green-500/10", borderColor: "border-green-500/50" },
  "Engenheiro": { icon: Wrench, color: "from-yellow-500 to-amber-500", bgColor: "bg-yellow-500/10", borderColor: "border-yellow-500/50" },
  "Sniper": { icon: Crosshair, color: "from-blue-500 to-cyan-500", bgColor: "bg-blue-500/10", borderColor: "border-blue-500/50" },
  "Faca": { icon: Swords, color: "from-purple-500 to-violet-500", bgColor: "bg-purple-500/10", borderColor: "border-purple-500/50" },
  "Pistola": { icon: CircleDot, color: "from-pink-500 to-rose-500", bgColor: "bg-pink-500/10", borderColor: "border-pink-500/50" },
};

const Weapons = () => {
  const { isAdmin } = useAuth();
  const { theme } = useTheme();
  const isEsports = theme === "esports";
  const isCombatV2 = theme === "combat-v2";
  const [weapons, setWeapons] = useState<Weapon[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showActiveOnly, setShowActiveOnly] = useState<boolean | null>(null);

  useEffect(() => {
    fetchWeapons();
  }, []);

  const fetchWeapons = async () => {
    setLoading(true);
    try {
      const pageSize = 1000;
      let from = 0;
      const all: Weapon[] = [];

      while (true) {
        const { data, error } = await supabase
          .from("weapons")
          .select("id, name, description, image_url, category, is_active, order_index")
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
    } finally {
      setLoading(false);
    }
  };

  // Get unique categories from weapons
  const availableCategories = [...new Set(weapons.map(w => w.category))];

  // Filter weapons - non-admins only see active weapons
  const filteredWeapons = useMemo(() => {
    let result = weapons;

    // Non-admins only see active weapons
    if (!isAdmin) {
      result = result.filter(w => w.is_active);
    }

    if (selectedCategory) {
      result = result.filter(w => w.category === selectedCategory);
    }

    // Status filter only available for admins
    if (isAdmin && showActiveOnly !== null) {
      result = result.filter(w => w.is_active === showActiveOnly);
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(w =>
        w.name.toLowerCase().includes(query) ||
        (w.description && w.description.toLowerCase().includes(query))
      );
    }

    return result;
  }, [weapons, selectedCategory, showActiveOnly, searchQuery, isAdmin]);

  // Group weapons by category
  const weaponsByCategory = useMemo(() => {
    const grouped: Record<string, Weapon[]> = {};
    filteredWeapons.forEach(weapon => {
      if (!grouped[weapon.category]) {
        grouped[weapon.category] = [];
      }
      grouped[weapon.category].push(weapon);
    });
    return grouped;
  }, [filteredWeapons]);

  const totalActive = weapons.filter(w => w.is_active).length;
  const totalInactive = weapons.filter(w => !w.is_active).length;

  return (
    <div className={`min-h-screen bg-background ${isEsports ? "pb-20" : ""}`}>
      {isEsports ? <EsportsNavigation /> : isCombatV2 ? <CombatV2Header /> : <Header />}

      <main className={`container mx-auto px-4 pt-24 pb-12 ${isEsports ? "pl-4 md:pl-24" : ""}`}>
        {/* Hero Section */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Sword className="w-10 h-10 text-primary" />
            <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight">
              ARMAS DO JOGO
            </h1>
          </div>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Conheça todas as armas disponíveis no Oberon Project. 
            Explore o catálogo completo de equipamentos do jogo.
          </p>
          <div className="flex items-center justify-center gap-4 mt-6">
            <Badge variant="secondary" className="text-sm py-1 px-3 gap-2">
              <Eye className="w-4 h-4 text-green-500" />
              {totalActive} Ativas
            </Badge>
            {isAdmin && (
              <Badge variant="secondary" className="text-sm py-1 px-3 gap-2">
                <EyeOff className="w-4 h-4 text-red-500" />
                {totalInactive} Inativas
              </Badge>
            )}
            <Badge variant="outline" className="text-sm py-1 px-3">
              {isAdmin ? weapons.length : totalActive} Total
            </Badge>
          </div>
        </div>

        {/* Filters Section */}
        <div className="bg-card border border-border rounded-xl p-6 mb-8">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-1">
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

            {/* Category Filter */}
            <div className="flex flex-wrap gap-2">
              <Button
                variant={selectedCategory === null ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(null)}
                className="h-10"
              >
                Todas
              </Button>
              {availableCategories.map((category) => {
                const config = CATEGORY_CONFIG[category] || { icon: Sword };
                const Icon = config.icon;
                return (
                  <Button
                    key={category}
                    variant={selectedCategory === category ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedCategory(category)}
                    className="h-10 gap-1"
                  >
                    <Icon className="w-4 h-4" />
                    {category}
                  </Button>
                );
              })}
            </div>

            {/* Status Filter - Only for admins */}
            {isAdmin && (
              <div className="flex gap-2">
                <Button
                  variant={showActiveOnly === null ? "default" : "outline"}
                  size="sm"
                  onClick={() => setShowActiveOnly(null)}
                  className="h-10"
                >
                  <Filter className="w-4 h-4 mr-1" />
                  Todas
                </Button>
                <Button
                  variant={showActiveOnly === true ? "default" : "outline"}
                  size="sm"
                  onClick={() => setShowActiveOnly(true)}
                  className="h-10 gap-1"
                >
                  <Eye className="w-4 h-4" />
                  Ativas
                </Button>
                <Button
                  variant={showActiveOnly === false ? "default" : "outline"}
                  size="sm"
                  onClick={() => setShowActiveOnly(false)}
                  className="h-10 gap-1"
                >
                  <EyeOff className="w-4 h-4" />
                  Inativas
                </Button>
              </div>
            )}
          </div>

          {/* Results count */}
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-border/50">
            <span className="text-sm text-muted-foreground">
              {filteredWeapons.length} arma(s) encontrada(s)
            </span>
            {(searchQuery || selectedCategory || (isAdmin && showActiveOnly !== null)) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory(null);
                  setShowActiveOnly(null);
                }}
              >
                Limpar filtros
              </Button>
            )}
          </div>
        </div>

        {/* Weapons Display */}
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-12 h-12 animate-spin text-primary" />
          </div>
        ) : filteredWeapons.length === 0 ? (
          <div className="text-center py-24 text-muted-foreground">
            <Sword className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p className="text-xl">Nenhuma arma encontrada</p>
            {searchQuery && (
              <Button variant="link" onClick={() => setSearchQuery("")} className="mt-2">
                Limpar busca
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-12">
            {Object.entries(weaponsByCategory).map(([category, categoryWeapons]) => {
              const config = CATEGORY_CONFIG[category] || {
                icon: Sword,
                color: "from-gray-500 to-gray-600",
                bgColor: "bg-gray-500/10",
                borderColor: "border-gray-500/50",
              };
              const Icon = config.icon;

              return (
                <div key={category} className="space-y-4">
                  {/* Category Header */}
                  <div className={`flex items-center gap-3 p-4 rounded-xl ${config.bgColor} border ${config.borderColor}`}>
                    <div className={`p-3 rounded-full bg-gradient-to-br ${config.color}`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-white">{category}</h2>
                      <p className="text-sm text-muted-foreground">{categoryWeapons.length} armas</p>
                    </div>
                  </div>

                  {/* Weapons Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                    {categoryWeapons.map((weapon) => (
                      <div
                        key={weapon.id}
                        className={`relative rounded-xl border-2 p-3 transition-all hover:shadow-xl hover:scale-[1.02] bg-card ${
                          weapon.is_active
                            ? "border-border hover:border-primary/50"
                            : "border-red-500/30 bg-red-500/5 opacity-75"
                        }`}
                      >
                        {/* Status Badge */}
                        <div className="absolute top-2 right-2 z-10">
                          {weapon.is_active ? (
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0.5 bg-green-500/20 text-green-400 border-green-500/50">
                              <Eye className="w-3 h-3 mr-0.5" />
                              Ativa
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0.5 bg-red-500/20 text-red-400 border-red-500/50">
                              <EyeOff className="w-3 h-3 mr-0.5" />
                              Inativa
                            </Badge>
                          )}
                        </div>

                        {/* Weapon Number Badge */}
                        <div className="absolute top-2 left-2 z-10">
                          <Badge 
                            variant="secondary" 
                            className="text-xs font-bold px-2 py-0.5 bg-primary/20 text-primary border-primary/50"
                          >
                            #{weapon.order_index}
                          </Badge>
                        </div>

                        {/* Image */}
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
                              <ImageIcon className="w-10 h-10 text-muted-foreground" />
                            </div>
                          )}
                        </div>

                        {/* Info */}
                        <h4 className="font-bold text-sm leading-tight mb-1 line-clamp-2">{weapon.name}</h4>
                        {weapon.description && (
                          <p className="text-xs text-muted-foreground line-clamp-2">{weapon.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {!isEsports && <Footer />}
    </div>
  );
};

export default Weapons;