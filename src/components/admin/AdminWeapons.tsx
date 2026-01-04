import { useState, useEffect, useRef, useMemo } from "react";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Progress } from "@/components/ui/progress";
import { Sword, Plus, Pencil, Trash2, Upload, Download, Image as ImageIcon, FileText, Loader2, FileSpreadsheet, Languages, ChevronDown, ChevronRight, ToggleLeft, ToggleRight, HardDrive, Cloud } from "lucide-react";
import { toast } from "sonner";
import jsPDF from "jspdf";
import ImageUpload from "./ImageUpload";

interface Weapon {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  category: string;
  weapon_type: string;
  is_active: boolean;
  order_index: number;
}

const WEAPON_CATEGORIES = [
  { value: "Fuzileiro", label: "Fuzileiro (Rifleman)" },
  { value: "Médico", label: "Médico (Medic)" },
  { value: "Engenheiro", label: "Engenheiro (Engineer)" },
  { value: "Sniper", label: "Sniper" },
  { value: "Faca", label: "Faca (Knife)" },
  { value: "Pistola", label: "Pistola (Pistol)" },
];

const WEAPON_TYPES = [
  { value: "gold", label: "Gold (Arma Gold)" },
  { value: "custom", label: "Custom (Arma Custom)" },
  { value: "variadas", label: "Variadas (Arma Normal)" },
];

// Supabase storage URL pattern
const SUPABASE_STORAGE_URL = import.meta.env.VITE_SUPABASE_URL;

const AdminWeapons = () => {
  const [weapons, setWeapons] = useState<Weapon[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [editingWeapon, setEditingWeapon] = useState<Weapon | null>(null);
  const [importCategory, setImportCategory] = useState("Fuzileiro");
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [lastUsedCategory, setLastUsedCategory] = useState("Fuzileiro");
  const [isTranslating, setIsTranslating] = useState(false);
  const [isTranslatingAll, setIsTranslatingAll] = useState(false);
  const autoTranslateRanRef = useRef(false);
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});
  const [isMigrating, setIsMigrating] = useState(false);
  const [migrationProgress, setMigrationProgress] = useState({ current: 0, total: 0, successful: 0, failed: 0 });
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    image_url: "",
    category: "Fuzileiro",
    weapon_type: "variadas",
    is_active: true,
    order_index: "0",
  });

  // Calculate image statistics
  const imageStats = useMemo(() => {
    const withImages = weapons.filter(w => w.image_url);
    const localImages = withImages.filter(w => w.image_url?.includes(SUPABASE_STORAGE_URL));
    const externalImages = withImages.filter(w => w.image_url && !w.image_url.includes(SUPABASE_STORAGE_URL));
    return {
      total: weapons.length,
      withImages: withImages.length,
      local: localImages.length,
      external: externalImages.length,
      externalWeapons: externalImages
    };
  }, [weapons]);

  const toggleCategory = (category: string) => {
    setExpandedCategories(prev => ({
      ...prev,
      [category]: !prev[category]
    }));
  };

  useEffect(() => {
    fetchWeapons();
  }, []);

  const fetchWeapons = async () => {
    try {
      // PostgREST has a default limit of 1000 rows. Fetch in pages to ensure all weapons load.
      const pageSize = 1000;
      let from = 0;
      const all: Weapon[] = [];

      while (true) {
        const { data, error } = await supabase
          .from("weapons")
          .select("*")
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

      // Auto-corrige armas em russo (1x por sessão da página) para evitar "atraso" no catálogo/loja
      if (!autoTranslateRanRef.current && all.some((w) => /[\u0400-\u04FF]/.test(w.name))) {
        autoTranslateRanRef.current = true;
        void translateWeaponsList(all, { silent: true });
      }
    } catch (error) {
      console.error("Error fetching weapons:", error);
      toast.error("Erro ao carregar armas");
    } finally {
      setLoading(false);
    }
  };
  // Função para traduzir nome - retorna o nome traduzido
  const translateName = async (name: string): Promise<string> => {
    const hasCyrillic = /[\u0400-\u04FF]/.test(name);
    if (!hasCyrillic) return name;

    try {
      const { data, error } = await supabase.functions.invoke("translate-weapon-name", {
        body: { name },
      });

      if (error) {
        console.error("translate-weapon-name error:", error);
        return name;
      }

      return data?.wasTranslated ? data.translatedName : name;
    } catch {
      return name;
    }
  };

  const handleSubmit = async () => {
    if (!formData.name) {
      toast.error("Preencha o nome da arma");
      return;
    }

    try {
      // Traduz automaticamente se tiver russo ANTES de salvar
      setIsTranslating(true);
      const translatedName = await translateName(formData.name);
      setIsTranslating(false);

      const weaponData = {
        name: translatedName,
        description: formData.description || null,
        image_url: formData.image_url || null,
        category: formData.category,
        weapon_type: formData.weapon_type,
        is_active: formData.is_active,
        order_index: parseInt(formData.order_index) || 0,
      };

      const savedCategory = formData.category;
      const savedWeaponType = formData.weapon_type;
      const savedOrderIndex = parseInt(formData.order_index) || 0;

      if (editingWeapon) {
        const { error } = await supabase
          .from("weapons")
          .update({ ...weaponData, updated_at: new Date().toISOString() })
          .eq("id", editingWeapon.id);

        if (error) throw error;
        toast.success("Arma atualizada com sucesso!");
        setIsDialogOpen(false);
        resetForm();
        fetchWeapons();
      } else {
        const { error } = await supabase.from("weapons").insert(weaponData);
        if (error) throw error;
        setLastUsedCategory(savedCategory);
        toast.success("Arma criada com sucesso!");
        setIsDialogOpen(false);
        setEditingWeapon(null);
        setFormData({
          name: "",
          description: "",
          image_url: "",
          category: savedCategory,
          weapon_type: savedWeaponType,
          is_active: true,
          order_index: (savedOrderIndex + 1).toString(),
        });
        fetchWeapons();
      }
    } catch (error) {
      console.error("Error saving weapon:", error);
      toast.error("Erro ao salvar arma");
      setIsTranslating(false);
    }
  };

  const translateWeaponsList = async (list: Weapon[], opts?: { silent?: boolean }) => {
    const russianWeapons = list.filter((w) => /[\u0400-\u04FF]/.test(w.name));

    if (russianWeapons.length === 0) {
      if (!opts?.silent) toast.info("Nenhuma arma com nome em russo encontrada");
      return;
    }

    setIsTranslatingAll(true);
    if (!opts?.silent) toast.info(`Traduzindo ${russianWeapons.length} armas...`);

    let translated = 0;

    for (const weapon of russianWeapons) {
      try {
        const translatedName = await translateName(weapon.name);
        if (translatedName === weapon.name) continue;

        const { error } = await supabase
          .from("weapons")
          .update({ name: translatedName, updated_at: new Date().toISOString() })
          .eq("id", weapon.id);

        if (!error) translated++;
      } catch (error) {
        console.error(`Erro ao traduzir ${weapon.name}:`, error);
      }
    }

    setIsTranslatingAll(false);
    if (!opts?.silent) toast.success(`${translated} armas traduzidas com sucesso!`);

    fetchWeapons();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza que deseja remover esta arma?")) return;

    try {
      const { error } = await supabase.from("weapons").delete().eq("id", id);
      if (error) throw error;
      toast.success("Arma removida com sucesso!");
      fetchWeapons();
    } catch (error) {
      console.error("Error deleting weapon:", error);
      toast.error("Erro ao remover arma");
    }
  };

  const handleEdit = (weapon: Weapon) => {
    setEditingWeapon(weapon);
    setFormData({
      name: weapon.name,
      description: weapon.description || "",
      image_url: weapon.image_url || "",
      category: weapon.category,
      weapon_type: weapon.weapon_type || "variadas",
      is_active: weapon.is_active,
      order_index: weapon.order_index.toString(),
    });
    setIsDialogOpen(true);
  };

  const toggleActive = async (weapon: Weapon) => {
    try {
      const { error } = await supabase
        .from("weapons")
        .update({ is_active: !weapon.is_active, updated_at: new Date().toISOString() })
        .eq("id", weapon.id);

      if (error) throw error;
      toast.success(`Arma ${!weapon.is_active ? "ativada" : "desativada"}!`);
      fetchWeapons();
    } catch (error) {
      console.error("Error toggling weapon:", error);
      toast.error("Erro ao atualizar arma");
    }
  };

  const toggleAllWeaponsInCategory = async (category: string, activate: boolean) => {
    try {
      const { error } = await supabase
        .from("weapons")
        .update({ is_active: activate, updated_at: new Date().toISOString() })
        .eq("category", category);

      if (error) throw error;
      toast.success(`Todas as armas de ${category} foram ${activate ? "ativadas" : "desativadas"}!`);
      fetchWeapons();
    } catch (error) {
      console.error("Error toggling weapons:", error);
      toast.error("Erro ao atualizar armas");
    }
  };

  const deleteAllWeaponsInCategory = async (category: string) => {
    const categoryWeapons = weapons.filter(w => w.category === category);
    if (categoryWeapons.length === 0) {
      toast.info("Nenhuma arma nesta categoria");
      return;
    }

    if (!confirm(`Tem certeza que deseja APAGAR TODAS as ${categoryWeapons.length} armas da categoria "${category}"?\n\nEsta ação NÃO pode ser desfeita!`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from("weapons")
        .delete()
        .eq("category", category);

      if (error) throw error;
      toast.success(`${categoryWeapons.length} armas de ${category} foram removidas!`);
      fetchWeapons();
    } catch (error) {
      console.error("Error deleting weapons:", error);
      toast.error("Erro ao remover armas");
    }
  };

  const toggleAllWeapons = async (activate: boolean) => {
    try {
      const { error } = await supabase
        .from("weapons")
        .update({ is_active: activate, updated_at: new Date().toISOString() })
        .neq("id", "");

      if (error) throw error;
      toast.success(`Todas as armas foram ${activate ? "ativadas" : "desativadas"}!`);
      fetchWeapons();
    } catch (error) {
      console.error("Error toggling all weapons:", error);
      toast.error("Erro ao atualizar armas");
    }
  };

  // Calcula o próximo order_index para uma categoria
  const getNextOrderIndex = (category: string) => {
    const categoryWeapons = weapons.filter(w => w.category === category);
    if (categoryWeapons.length === 0) return 0;
    const maxOrder = Math.max(...categoryWeapons.map(w => w.order_index));
    return maxOrder + 1;
  };

  // Traduzir todas as armas com nomes em russo (botão manual - último caso)
  const translateAllRussianWeapons = async () => {
    await translateWeaponsList(weapons, { silent: false });
  };

  // Migrate external images to local storage
  const migrateExternalImages = async () => {
    if (imageStats.external === 0) {
      toast.info("Todas as imagens já estão salvas localmente!");
      return;
    }

    const confirmed = confirm(
      `Migrar ${imageStats.external} imagens externas para armazenamento local?\n\n` +
      `Isso irá baixar as imagens de links externos e salvá-las no servidor.\n` +
      `O processo pode levar alguns minutos.`
    );

    if (!confirmed) return;

    setIsMigrating(true);
    setMigrationProgress({ current: 0, total: imageStats.external, successful: 0, failed: 0 });

    const batchSize = 10;
    const externalWeapons = imageStats.externalWeapons;
    let totalSuccessful = 0;
    let totalFailed = 0;

    toast.info(`Iniciando migração de ${imageStats.external} imagens...`);

    for (let i = 0; i < externalWeapons.length; i += batchSize) {
      const batch = externalWeapons.slice(i, i + batchSize);
      
      try {
        const { data, error } = await supabase.functions.invoke('migrate-weapon-images', {
          body: { weapons: batch }
        });

        if (error) {
          console.error('Migration batch error:', error);
          totalFailed += batch.length;
        } else if (data?.summary) {
          totalSuccessful += data.summary.successful;
          totalFailed += data.summary.failed;
        }
      } catch (error) {
        console.error('Migration batch exception:', error);
        totalFailed += batch.length;
      }

      setMigrationProgress(prev => ({
        ...prev,
        current: Math.min(i + batchSize, externalWeapons.length),
        successful: totalSuccessful,
        failed: totalFailed
      }));
    }

    setIsMigrating(false);
    toast.success(`Migração concluída: ${totalSuccessful} sucesso, ${totalFailed} falhas`);
    fetchWeapons();
  };

  // Handler para mudança do nome (sem debounce - traduz ao salvar)
  const handleNameChange = (value: string) => {
    setFormData({ ...formData, name: value });
  };

  const resetForm = () => {
    setEditingWeapon(null);
    const nextOrder = getNextOrderIndex(lastUsedCategory);
    setFormData({
      name: "",
      description: "",
      image_url: "",
      category: lastUsedCategory,
      weapon_type: "variadas",
      is_active: true,
      order_index: nextOrder.toString(),
    });
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    
    doc.setFontSize(20);
    doc.text("Catálogo de Armas", 105, 20, { align: "center" });
    
    doc.setFontSize(12);
    let y = 40;
    
    const groupedWeapons = weapons.reduce((acc, weapon) => {
      if (!acc[weapon.category]) acc[weapon.category] = [];
      acc[weapon.category].push(weapon);
      return acc;
    }, {} as Record<string, Weapon[]>);

    Object.entries(groupedWeapons).forEach(([category, categoryWeapons]) => {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text(category, 20, y);
      y += 10;
      
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      
      categoryWeapons.forEach((weapon) => {
        if (y > 280) {
          doc.addPage();
          y = 20;
        }
        
        doc.text(`• ${weapon.name}${weapon.description ? ` - ${weapon.description}` : ""}`, 25, y);
        y += 7;
      });
      
      y += 5;
    });

    doc.save("catalogo-armas.pdf");
    toast.success("PDF exportado com sucesso!");
  };

  const handleImportFile = async (file: File) => {
    const validExtensions = [".pdf", ".xlsx", ".xls", ".csv"];
    const fileExt = file.name.toLowerCase().substring(file.name.lastIndexOf("."));

    if (!validExtensions.includes(fileExt)) {
      toast.error("Por favor, selecione um arquivo PDF, Excel (.xlsx, .xls) ou CSV");
      return;
    }

    setIsImporting(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error("Você precisa estar logado para importar");
        return;
      }

      const payload = new FormData();
      payload.append("file", file);
      payload.append("category", importCategory);

      const { data, error } = await supabase.functions.invoke("parse-weapons-file", {
        body: payload,
      });

      if (error) {
        console.error("parse-weapons-file invoke error:", error);
        throw new Error(error.message || "Erro ao importar arquivo");
      }

      if (!data?.success) {
        throw new Error(data?.error || "Erro ao importar arquivo");
      }

      toast.success(`${data.imported ?? 0} armas importadas com sucesso!`);
      setIsImportDialogOpen(false);
      fetchWeapons();
    } catch (error) {
      console.error("Error importing file:", error);
      toast.error(error instanceof Error ? error.message : "Erro ao importar arquivo");
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleImportFile(file);
    }
  };

  const groupedWeapons = weapons.reduce((acc, weapon) => {
    if (!acc[weapon.category]) acc[weapon.category] = [];
    acc[weapon.category].push(weapon);
    return acc;
  }, {} as Record<string, Weapon[]>);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <Sword className="w-5 h-5 text-primary" />
            <CardTitle>Catálogo de Armas</CardTitle>
          </div>
          <div className="flex gap-2 flex-wrap">
            {/* Image Migration Button */}
            {imageStats.external > 0 && (
              <Button 
                variant="outline" 
                onClick={migrateExternalImages} 
                className="gap-2"
                disabled={isMigrating}
              >
                {isMigrating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <HardDrive className="w-4 h-4" />
                )}
                Migrar Imagens ({imageStats.external})
              </Button>
            )}
            
            {/* Image Stats Badge */}
            <div className="flex items-center gap-1 px-3 py-1.5 bg-muted rounded-md text-sm">
              <Cloud className="w-4 h-4 text-blue-500" />
              <span>{imageStats.external} externas</span>
              <span className="text-muted-foreground">|</span>
              <HardDrive className="w-4 h-4 text-green-500" />
              <span>{imageStats.local} locais</span>
            </div>

            <Button 
              variant="outline" 
              onClick={translateAllRussianWeapons} 
              className="gap-2"
              disabled={isTranslatingAll}
            >
              {isTranslatingAll ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Languages className="w-4 h-4" />
              )}
              Traduzir Russo
            </Button>
            <Button 
              variant="outline" 
              onClick={() => toggleAllWeapons(true)} 
              className="gap-2"
              title="Ativar todas as armas"
            >
              <ToggleRight className="w-4 h-4 text-green-500" />
              Ativar Todas
            </Button>
            <Button 
              variant="outline" 
              onClick={() => toggleAllWeapons(false)} 
              className="gap-2"
              title="Desativar todas as armas"
            >
              <ToggleLeft className="w-4 h-4 text-red-500" />
              Desativar Todas
            </Button>
            <Button variant="outline" onClick={exportToPDF} className="gap-2">
              <Download className="w-4 h-4" />
              Exportar PDF
            </Button>
            
            {/* Import Dialog */}
            <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <Upload className="w-4 h-4" />
                  Importar Planilha
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Importar Armas</DialogTitle>
                  <DialogDescription>
                    Faça upload de uma planilha Excel, CSV ou PDF com a lista de armas. 
                    O sistema irá extrair automaticamente os nomes e links das imagens.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div>
                    <Label htmlFor="import-category">Categoria das Armas</Label>
                    <Select value={importCategory} onValueChange={setImportCategory}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {WEAPON_CATEGORIES.map((cat) => (
                          <SelectItem key={cat.value} value={cat.value}>
                            {cat.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6 text-center">
                    <FileSpreadsheet className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-sm text-muted-foreground mb-4">
                      Arraste um arquivo aqui ou clique para selecionar
                    </p>
                    <p className="text-xs text-muted-foreground mb-4">
                      Formatos aceitos: Excel (.xlsx, .xls), CSV, PDF
                    </p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.xlsx,.xls,.csv"
                      onChange={handleFileSelect}
                      className="hidden"
                      id="file-upload"
                      disabled={isImporting}
                    />
                    <Button
                      variant="secondary"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isImporting}
                      className="gap-2"
                    >
                      {isImporting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Processando...
                        </>
                      ) : (
                        <>
                          <Upload className="w-4 h-4" />
                          Selecionar Arquivo
                        </>
                      )}
                    </Button>
                  </div>
                  
                  <div className="bg-muted p-3 rounded-lg text-sm">
                    <p className="font-medium mb-1">Formato esperado da planilha:</p>
                    <ul className="list-disc list-inside text-muted-foreground space-y-1">
                      <li>Coluna com nome da arma (obrigatório)</li>
                      <li>Coluna com link da imagem (opcional)</li>
                      <li>Um arquivo por categoria de classe</li>
                    </ul>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            {/* New Weapon Dialog */}
            <Dialog open={isDialogOpen} onOpenChange={(open) => {
              setIsDialogOpen(open);
              if (!open) resetForm();
            }}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="w-4 h-4" />
                  Nova Arma
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle>
                    {editingWeapon ? "Editar Arma" : "Nova Arma"}
                  </DialogTitle>
                  <DialogDescription>
                    {editingWeapon
                      ? "Atualize as informações da arma."
                      : "Adicione uma nova arma ao catálogo."}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="name">Nome da Arma *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => handleNameChange(e.target.value)}
                      placeholder="Ex: AK-47 Gold (russo é traduzido ao salvar)"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Nomes em russo são traduzidos automaticamente ao salvar
                    </p>
                  </div>
                  <div>
                    <Label htmlFor="category">Categoria *</Label>
                    <Select
                      value={formData.category}
                      onValueChange={(value) => {
                        setLastUsedCategory(value);
                        const nextOrder = getNextOrderIndex(value);
                        setFormData({ ...formData, category: value, order_index: editingWeapon ? formData.order_index : nextOrder.toString() });
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {WEAPON_CATEGORIES.map((cat) => (
                          <SelectItem key={cat.value} value={cat.value}>
                            {cat.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="weapon_type">Tipo de Arma (Loja) *</Label>
                    <Select
                      value={formData.weapon_type}
                      onValueChange={(value) => setFormData({ ...formData, weapon_type: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {WEAPON_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground mt-1">
                      Define em qual categoria da loja esta arma aparecerá
                    </p>
                  </div>
                  <div>
                    <Label htmlFor="description">Descrição</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) =>
                        setFormData({ ...formData, description: e.target.value })
                      }
                      placeholder="Descrição da arma..."
                      rows={2}
                    />
                  </div>
                  <div>
                    <Label>Imagem da Arma</Label>
                    <ImageUpload
                      value={formData.image_url}
                      onChange={(url) =>
                        setFormData({ ...formData, image_url: url })
                      }
                      folder="weapons"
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
                    <Label htmlFor="is_active">Arma Ativa</Label>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button onClick={handleSubmit} disabled={isTranslating}>
                    {isTranslating ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Traduzindo...
                      </>
                    ) : editingWeapon ? "Salvar" : "Criar Arma"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
        <CardDescription>
          Gerencie o catálogo de armas permanentes disponíveis para seleção.
        </CardDescription>
        
        {/* Migration Progress */}
        {isMigrating && (
          <div className="mt-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span>Migrando imagens...</span>
              <span>{migrationProgress.current} / {migrationProgress.total}</span>
            </div>
            <Progress value={(migrationProgress.current / migrationProgress.total) * 100} />
            <div className="flex gap-4 text-xs text-muted-foreground">
              <span className="text-green-500">✓ {migrationProgress.successful} sucesso</span>
              {migrationProgress.failed > 0 && (
                <span className="text-red-500">✗ {migrationProgress.failed} falhas</span>
              )}
            </div>
          </div>
        )}
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="text-center py-8 text-muted-foreground">
            Carregando...
          </div>
        ) : weapons.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Sword className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Nenhuma arma cadastrada</p>
            <p className="text-sm mt-2">Importe um PDF ou adicione armas manualmente</p>
          </div>
        ) : (
          <div className="space-y-4">
            {Object.entries(groupedWeapons).map(([category, categoryWeapons]) => {
              const isExpanded = expandedCategories[category] ?? false;
              return (
                <Collapsible key={category} open={isExpanded} onOpenChange={() => toggleCategory(category)}>
                  <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                    <CollapsibleTrigger className="flex items-center gap-2 flex-1 cursor-pointer">
                      {isExpanded ? (
                        <ChevronDown className="w-5 h-5 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="w-5 h-5 text-muted-foreground" />
                      )}
                      <h3 className="font-semibold text-lg">{category}</h3>
                      <Badge variant="secondary">{categoryWeapons.length} armas</Badge>
                      <Badge variant="outline" className="ml-2">
                        {categoryWeapons.filter(w => w.is_active).length} ativas
                      </Badge>
                    </CollapsibleTrigger>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleAllWeaponsInCategory(category, true);
                        }}
                        title={`Ativar todas de ${category}`}
                      >
                        <ToggleRight className="w-4 h-4 text-green-500" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleAllWeaponsInCategory(category, false);
                        }}
                        title={`Desativar todas de ${category}`}
                      >
                        <ToggleLeft className="w-4 h-4 text-red-500" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteAllWeaponsInCategory(category);
                        }}
                        title={`Apagar todas de ${category}`}
                        className="hover:bg-destructive/10"
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                  <CollapsibleContent className="mt-2">
                    <div className="rounded-md border overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-[60px]">Imagem</TableHead>
                            <TableHead>Nome</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Ordem</TableHead>
                            <TableHead className="w-[120px]">Ações</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {categoryWeapons.map((weapon) => (
                            <TableRow key={weapon.id}>
                              <TableCell>
                                {weapon.image_url ? (
                                  <img
                                    src={weapon.image_url}
                                    alt={weapon.name}
                                    className="w-12 h-12 object-cover rounded"
                                  />
                                ) : (
                                  <div className="w-12 h-12 bg-muted rounded flex items-center justify-center">
                                    <ImageIcon className="w-6 h-6 text-muted-foreground" />
                                  </div>
                                )}
                              </TableCell>
                              <TableCell className="font-medium">{weapon.name}</TableCell>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => toggleActive(weapon)}
                                    title={weapon.is_active ? "Desativar arma" : "Ativar arma"}
                                    className="p-1 h-auto"
                                  >
                                    {weapon.is_active ? (
                                      <ToggleRight className="w-5 h-5 text-green-500" />
                                    ) : (
                                      <ToggleLeft className="w-5 h-5 text-red-500" />
                                    )}
                                  </Button>
                                  <Badge
                                    variant={weapon.is_active ? "default" : "secondary"}
                                    className="cursor-pointer"
                                    onClick={() => toggleActive(weapon)}
                                  >
                                    {weapon.is_active ? "Ativo" : "Inativo"}
                                  </Badge>
                                </div>
                              </TableCell>
                              <TableCell>{weapon.order_index}</TableCell>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleEdit(weapon)}
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleDelete(weapon.id)}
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
                  </CollapsibleContent>
                </Collapsible>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AdminWeapons;
