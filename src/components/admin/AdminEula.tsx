import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { FileText, Save, Eye, RefreshCw } from "lucide-react";
import { toast } from "sonner";

interface EulaContent {
  id: string;
  title: string;
  content: string;
  updated_at: string;
}

const AdminEula = () => {
  const [eula, setEula] = useState<EulaContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    content: "",
  });
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    fetchEula();
  }, []);

  const fetchEula = async () => {
    try {
      const { data, error } = await supabase
        .from("eula_content")
        .select("*")
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      
      if (data) {
        setEula(data);
        setFormData({
          title: data.title,
          content: data.content,
        });
      }
    } catch (error) {
      console.error("Error fetching EULA:", error);
      toast.error("Erro ao carregar EULA");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!formData.title || !formData.content) {
      toast.error("Preencha todos os campos");
      return;
    }

    setSaving(true);
    try {
      if (eula) {
        const { error } = await supabase
          .from("eula_content")
          .update({
            title: formData.title,
            content: formData.content,
            updated_at: new Date().toISOString(),
          })
          .eq("id", eula.id);

        if (error) throw error;
      } else {
        const { error } = await supabase.from("eula_content").insert({
          title: formData.title,
          content: formData.content,
        });

        if (error) throw error;
      }

      toast.success("EULA salvo com sucesso!");
      fetchEula();
    } catch (error) {
      console.error("Error saving EULA:", error);
      toast.error("Erro ao salvar EULA");
    } finally {
      setSaving(false);
    }
  };

  const renderPreview = (content: string) => {
    return content.split('\n').map((line, index) => {
      if (line.startsWith('# ')) {
        return <h1 key={index} className="text-2xl font-bold mb-3 mt-6 first:mt-0">{line.substring(2)}</h1>;
      }
      if (line.startsWith('## ')) {
        return <h2 key={index} className="text-xl font-bold mb-2 mt-4">{line.substring(3)}</h2>;
      }
      if (line.startsWith('### ')) {
        return <h3 key={index} className="text-lg font-semibold mb-2 mt-3">{line.substring(4)}</h3>;
      }
      if (line.startsWith('- ')) {
        return <li key={index} className="ml-6 mb-1 list-disc">{line.substring(2)}</li>;
      }
      if (line.trim() === '') {
        return <br key={index} />;
      }
      return <p key={index} className="mb-2">{line}</p>;
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              <CardTitle>Editar EULA / Regras</CardTitle>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={() => setShowPreview(!showPreview)}
                className="gap-2"
              >
                <Eye className="w-4 h-4" />
                {showPreview ? "Editar" : "Preview"}
              </Button>
              <Button onClick={handleSave} disabled={saving} className="gap-2">
                <Save className="w-4 h-4" />
                {saving ? "Salvando..." : "Salvar"}
              </Button>
            </div>
          </div>
          <CardDescription>
            Edite os termos de uso e regras do servidor. Use Markdown para formatação.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {showPreview ? (
            <div className="p-6 border rounded-lg bg-card min-h-[400px]">
              <h1 className="text-2xl font-bold mb-4">{formData.title}</h1>
              <div className="prose prose-invert max-w-none">
                {renderPreview(formData.content)}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Título da Página</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  placeholder="Termos de Uso e Regras"
                />
              </div>
              <div>
                <Label htmlFor="content">Conteúdo (Markdown)</Label>
                <Textarea
                  id="content"
                  value={formData.content}
                  onChange={(e) =>
                    setFormData({ ...formData, content: e.target.value })
                  }
                  placeholder="# Título&#10;## Subtítulo&#10;- Item da lista&#10;Parágrafo de texto..."
                  rows={20}
                  className="font-mono text-sm"
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Guia de Formatação Markdown</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2 font-mono">
          <p># Título Principal</p>
          <p>## Subtítulo</p>
          <p>### Título Menor</p>
          <p>- Item de lista</p>
          <p>Texto normal para parágrafos</p>
          <p className="text-xs mt-4 text-muted-foreground/70">
            Deixe uma linha em branco para separar parágrafos.
          </p>
        </CardContent>
      </Card>

      {eula && (
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">
              Última atualização: {new Date(eula.updated_at).toLocaleString("pt-BR")}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default AdminEula;
