import { useState, useEffect } from "react";
import { Settings, X, Palette, Layout, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

export type NavLayout = "hamburger" | "dock-left" | "dock-right" | "bottom-bar" | "top-bar";
export type ThemeColor = "blue" | "green" | "purple" | "orange" | "pink" | "cyan";

interface EsportsCustomizerProps {
  navLayout: NavLayout;
  themeColor: ThemeColor;
  onNavLayoutChange: (layout: NavLayout) => void;
  onThemeColorChange: (color: ThemeColor) => void;
}

const navLayouts = [
  { id: "hamburger" as NavLayout, name: "Menu Hamburger", description: "Menu expansível no canto" },
  { id: "dock-left" as NavLayout, name: "Dock Esquerda", description: "Barra lateral fixa à esquerda" },
  { id: "dock-right" as NavLayout, name: "Dock Direita", description: "Barra lateral fixa à direita" },
  { id: "top-bar" as NavLayout, name: "Barra Superior", description: "Navegação fixa no topo" },
  { id: "bottom-bar" as NavLayout, name: "Barra Inferior", description: "Navegação fixa no rodapé" },
];

const themeColors = [
  { id: "blue" as ThemeColor, name: "Azul", hue: "210", preview: "bg-blue-500" },
  { id: "cyan" as ThemeColor, name: "Ciano", hue: "180", preview: "bg-cyan-500" },
  { id: "green" as ThemeColor, name: "Verde", hue: "142", preview: "bg-green-500" },
  { id: "purple" as ThemeColor, name: "Roxo", hue: "270", preview: "bg-purple-500" },
  { id: "orange" as ThemeColor, name: "Laranja", hue: "25", preview: "bg-orange-500" },
  { id: "pink" as ThemeColor, name: "Rosa", hue: "330", preview: "bg-pink-500" },
];

const EsportsCustomizer = ({ 
  navLayout, 
  themeColor, 
  onNavLayoutChange, 
  onThemeColorChange 
}: EsportsCustomizerProps) => {
  const [isOpen, setIsOpen] = useState(false);

  // Apply color to CSS variables when color changes
  useEffect(() => {
    const color = themeColors.find(c => c.id === themeColor);
    if (color) {
      document.documentElement.style.setProperty('--primary', `${color.hue} 100% 55%`);
      document.documentElement.style.setProperty('--ring', `${color.hue} 100% 55%`);
      document.documentElement.style.setProperty('--accent', `${parseInt(color.hue) - 30} 100% 50%`);
    }
  }, [themeColor]);

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-lg hover:scale-110 transition-all duration-300 flex items-center justify-center group"
        style={{ boxShadow: "0 0 30px hsl(var(--primary) / 0.5)" }}
      >
        <Settings className="w-6 h-6 group-hover:rotate-90 transition-transform duration-500" />
      </button>

      {/* Customizer Panel */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-background/80 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          />

          {/* Panel */}
          <div className="relative w-full max-w-lg bg-card border border-primary/20 rounded-2xl shadow-2xl overflow-hidden animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-primary/20">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                  <Palette className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">Personalizar Tema</h2>
                  <p className="text-sm text-muted-foreground">Escolha layout e cor</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-muted flex items-center justify-center transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-8 max-h-[60vh] overflow-y-auto">
              {/* Color Selection */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Palette className="w-4 h-4 text-primary" />
                  <Label className="text-sm font-semibold uppercase tracking-wider">Cor do Tema</Label>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {themeColors.map((color) => (
                    <button
                      key={color.id}
                      onClick={() => onThemeColorChange(color.id)}
                      className={`relative p-4 rounded-xl border-2 transition-all duration-300 ${
                        themeColor === color.id
                          ? "border-primary bg-primary/10 scale-105"
                          : "border-border hover:border-primary/50 hover:bg-muted/50"
                      }`}
                    >
                      <div className="flex flex-col items-center gap-2">
                        <div className={`w-10 h-10 rounded-full ${color.preview} shadow-lg`} />
                        <span className="text-sm font-medium">{color.name}</span>
                      </div>
                      {themeColor === color.id && (
                        <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                          <Check className="w-3 h-3 text-primary-foreground" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Layout Selection */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Layout className="w-4 h-4 text-primary" />
                  <Label className="text-sm font-semibold uppercase tracking-wider">Layout de Navegação</Label>
                </div>
                <RadioGroup
                  value={navLayout}
                  onValueChange={(value) => onNavLayoutChange(value as NavLayout)}
                  className="grid grid-cols-2 gap-3"
                >
                  {navLayouts.map((layout) => (
                    <Label
                      key={layout.id}
                      htmlFor={layout.id}
                      className={`flex items-start gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all duration-300 ${
                        navLayout === layout.id
                          ? "border-primary bg-primary/10"
                          : "border-border hover:border-primary/50 hover:bg-muted/50"
                      }`}
                    >
                      <RadioGroupItem value={layout.id} id={layout.id} className="mt-0.5" />
                      <div>
                        <span className="font-medium block">{layout.name}</span>
                        <span className="text-xs text-muted-foreground">{layout.description}</span>
                      </div>
                    </Label>
                  ))}
                </RadioGroup>
              </div>
            </div>

            {/* Footer */}
            <div className="p-6 border-t border-primary/20 bg-muted/30">
              <p className="text-xs text-muted-foreground text-center">
                As alterações são aplicadas em tempo real para você visualizar
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default EsportsCustomizer;
