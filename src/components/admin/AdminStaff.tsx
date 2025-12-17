import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Users, Shield, Crown, Star } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import ImageUpload from "./ImageUpload";

interface StaffMember {
  id: string;
  name: string;
  role: string;
  description: string | null;
  avatar_url: string | null;
  order_index: number;
  is_active: boolean;
}

const roles = ["Owner", "Admin", "Moderador", "GM"];

const roleIcons: Record<string, typeof Shield> = {
  "Owner": Crown,
  "Admin": Shield,
  "Moderador": Star,
  "GM": Users,
};

const AdminStaff = () => {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<StaffMember | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    role: "GM",
    description: "",
    avatar_url: "",
    order_index: 0,
    is_active: true,
  });

  const fetchStaff = async () => {
    const { data, error } = await supabase
      .from("staff")
      .select("*")
      .order("order_index", { ascending: true });

    if (error) {
      toast.error("Erro ao carregar staff");
      return;
    }

    setStaff(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  const resetForm = () => {
    setFormData({
      name: "",
      role: "GM",
      description: "",
      avatar_url: "",
      order_index: staff.length,
      is_active: true,
    });
    setEditingMember(null);
  };

  const openEditDialog = (member: StaffMember) => {
    setEditingMember(member);
    setFormData({
      name: member.name,
      role: member.role,
      description: member.description || "",
      avatar_url: member.avatar_url || "",
      order_index: member.order_index,
      is_active: member.is_active,
    });
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      toast.error("Nome é obrigatório");
      return;
    }

    const payload = {
      name: formData.name,
      role: formData.role,
      description: formData.description || null,
      avatar_url: formData.avatar_url || null,
      order_index: formData.order_index,
      is_active: formData.is_active,
    };

    if (editingMember) {
      const { error } = await supabase
        .from("staff")
        .update(payload)
        .eq("id", editingMember.id);

      if (error) {
        toast.error("Erro ao atualizar membro");
        return;
      }
      toast.success("Membro atualizado!");
    } else {
      const { error } = await supabase.from("staff").insert(payload);

      if (error) {
        toast.error("Erro ao adicionar membro");
        return;
      }
      toast.success("Membro adicionado!");
    }

    setDialogOpen(false);
    resetForm();
    fetchStaff();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza que deseja remover este membro?")) return;

    const { error } = await supabase.from("staff").delete().eq("id", id);

    if (error) {
      toast.error("Erro ao remover membro");
      return;
    }

    toast.success("Membro removido!");
    fetchStaff();
  };

  const toggleActive = async (member: StaffMember) => {
    const { error } = await supabase
      .from("staff")
      .update({ is_active: !member.is_active })
      .eq("id", member.id);

    if (error) {
      toast.error("Erro ao atualizar status");
      return;
    }

    fetchStaff();
  };

  if (loading) {
    return <div className="text-center py-8">Carregando...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Gerenciar Staff</h2>
        <Dialog open={dialogOpen} onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              Adicionar Membro
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingMember ? "Editar Membro" : "Novo Membro da Staff"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Nome *</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Nome do membro"
                />
              </div>

              <div className="space-y-2">
                <Label>Cargo *</Label>
                <Select
                  value={formData.role}
                  onValueChange={(value) => setFormData({ ...formData, role: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((role) => (
                      <SelectItem key={role} value={role}>
                        {role}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Descrição</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Breve descrição ou função"
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label>Avatar</Label>
                <ImageUpload
                  value={formData.avatar_url}
                  onChange={(url) => setFormData({ ...formData, avatar_url: url })}
                  folder="staff"
                />
              </div>

              <div className="space-y-2">
                <Label>Ordem de exibição</Label>
                <Input
                  type="number"
                  value={formData.order_index}
                  onChange={(e) => setFormData({ ...formData, order_index: parseInt(e.target.value) || 0 })}
                />
              </div>

              <div className="flex items-center gap-2">
                <Switch
                  checked={formData.is_active}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
                <Label>Ativo</Label>
              </div>

              <Button onClick={handleSubmit} className="w-full">
                {editingMember ? "Salvar Alterações" : "Adicionar"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {staff.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            Nenhum membro da staff cadastrado
          </div>
        ) : (
          staff.map((member) => {
            const IconComponent = roleIcons[member.role] || Users;
            return (
              <div
                key={member.id}
                className={`flex items-center gap-4 p-4 rounded-lg border ${
                  member.is_active ? "bg-card" : "bg-muted/50 opacity-60"
                }`}
              >
                <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center overflow-hidden">
                  {member.avatar_url ? (
                    <img src={member.avatar_url} alt={member.name} className="w-full h-full object-cover" />
                  ) : (
                    <IconComponent className="w-6 h-6 text-primary" />
                  )}
                </div>

                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{member.name}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-primary/20 text-primary">
                      {member.role}
                    </span>
                  </div>
                  {member.description && (
                    <p className="text-sm text-muted-foreground">{member.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Switch
                    checked={member.is_active}
                    onCheckedChange={() => toggleActive(member)}
                  />
                  <Button variant="ghost" size="icon" onClick={() => openEditDialog(member)}>
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(member.id)}>
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default AdminStaff;
