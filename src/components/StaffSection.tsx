import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Shield, Crown, Star, Users, Crosshair, Target } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";

interface StaffMember {
  id: string;
  name: string;
  role: string;
  description: string | null;
  avatar_url: string | null;
  order_index: number;
}

const roleIcons: Record<string, typeof Shield> = {
  "Owner": Crown,
  "Admin": Shield,
  "Moderador": Star,
  "GM": Users,
};

const roleColors: Record<string, string> = {
  "Owner": "from-yellow-500 to-amber-600",
  "Admin": "from-primary to-red-700",
  "Moderador": "from-blue-500 to-blue-700",
  "GM": "from-green-500 to-green-700",
};

const StaffSection = () => {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const { theme } = useTheme();
  const isCombat = theme === "combat";

  useEffect(() => {
    const fetchStaff = async () => {
      const { data } = await supabase
        .from("staff")
        .select("*")
        .eq("is_active", true)
        .order("order_index", { ascending: true });

      if (data) setStaff(data);
      setLoading(false);
    };

    fetchStaff();
  }, []);

  if (loading || staff.length === 0) return null;

  return (
    <section className={`py-20 relative overflow-hidden ${
      isCombat ? "" : "bg-gradient-to-b from-background to-card"
    }`}>
      {/* Combat theme background */}
      {isCombat && (
        <>
          <div className="absolute inset-0 tactical-grid-enhanced opacity-30" />
          <div className="absolute inset-0 bg-gradient-to-b from-background via-background/95 to-background" />
          {/* Decorative elements */}
          <div className="absolute top-20 left-10 targeting-reticle opacity-20" />
          <div className="absolute bottom-20 right-10 targeting-reticle opacity-15" style={{ animationDirection: "reverse" }} />
        </>
      )}

      {/* Background decorations for non-combat */}
      {!isCombat && (
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-primary rounded-full blur-3xl" />
        </div>
      )}

      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center mb-12">
          {isCombat ? (
            <div className="inline-flex items-center gap-3 mb-6">
              <div className="h-px w-12 bg-gradient-to-r from-transparent to-primary" />
              <div className="combat-badge">
                <Target className="w-3 h-3 inline mr-2" />
                COMANDO CENTRAL
              </div>
              <div className="h-px w-12 bg-gradient-to-l from-transparent to-primary" />
            </div>
          ) : null}

          <div className={`flex items-center justify-center gap-3 mb-4 ${isCombat ? "" : ""}`}>
            {isCombat ? (
              <h2 className="text-4xl md:text-5xl font-mono font-bold tracking-wider">
                <span className="combat-header">
                  <Crosshair className="w-8 h-8 text-primary" />
                  <span className="text-primary cyber-glow">NOSSA EQUIPE</span>
                  <Crosshair className="w-8 h-8 text-primary" />
                </span>
              </h2>
            ) : (
              <>
                <Shield className="w-8 h-8 text-primary" />
                <h2 className="text-4xl font-black text-foreground tracking-tight">
                  NOSSA <span className="text-primary">EQUIPE</span>
                </h2>
                <Shield className="w-8 h-8 text-primary" />
              </>
            )}
          </div>
          <p className={`max-w-xl mx-auto ${isCombat ? "font-mono text-muted-foreground" : "text-muted-foreground"}`}>
            {isCombat 
              ? "> Oficiais responsáveis pela manutenção e operação do servidor"
              : "Conheça os responsáveis por manter o servidor funcionando"}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {staff.map((member, index) => {
            const IconComponent = roleIcons[member.role] || Users;
            const gradientColor = roleColors[member.role] || "from-gray-500 to-gray-700";

            return (
              <div
                key={member.id}
                className={`group relative p-6 transition-all duration-300 ${
                  isCombat 
                    ? "tactical-card military-corner-cut tactical-hover hud-brackets"
                    : "bg-card/50 backdrop-blur-sm border border-border/50 rounded-xl hover:border-primary/50 hover:shadow-lg hover:shadow-primary/10"
                }`}
                style={{
                  animation: `fadeInUp 0.6s ease-out ${index * 0.1}s both`
                }}
              >
                {/* Role badge */}
                <div className={`absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 text-white text-xs font-bold uppercase tracking-wider shadow-lg ${
                  isCombat 
                    ? "combat-badge"
                    : `rounded-full bg-gradient-to-r ${gradientColor}`
                }`}>
                  {member.role}
                </div>

                <div className="flex flex-col items-center pt-4">
                  {/* Avatar */}
                  <div className="relative mb-4">
                    <div className={`w-20 h-20 p-0.5 ${
                      isCombat 
                        ? "border-2 border-primary/50 bg-primary/10"
                        : `rounded-full bg-gradient-to-br ${gradientColor}`
                    }`} style={isCombat ? { clipPath: "polygon(15% 0, 100% 0, 100% 85%, 85% 100%, 0 100%, 0 15%)" } : undefined}>
                      <div className={`w-full h-full flex items-center justify-center overflow-hidden ${
                        isCombat ? "bg-background" : "rounded-full bg-background"
                      }`} style={isCombat ? { clipPath: "polygon(15% 0, 100% 0, 100% 85%, 85% 100%, 0 100%, 0 15%)" } : undefined}>
                        {member.avatar_url ? (
                          <img
                            src={member.avatar_url}
                            alt={member.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <IconComponent className={`w-8 h-8 ${isCombat ? "text-primary" : "text-muted-foreground"}`} />
                        )}
                      </div>
                    </div>
                    <div className={`absolute -bottom-1 -right-1 w-6 h-6 flex items-center justify-center ${
                      isCombat 
                        ? "bg-primary/20 border border-primary"
                        : `rounded-full bg-gradient-to-br ${gradientColor}`
                    }`} style={isCombat ? { clipPath: "polygon(20% 0, 100% 0, 100% 80%, 80% 100%, 0 100%, 0 20%)" } : undefined}>
                      <IconComponent className="w-3 h-3 text-white" />
                    </div>
                  </div>

                  {/* Name */}
                  <h3 className={`text-lg font-bold group-hover:text-primary transition-colors ${
                    isCombat ? "font-mono" : "text-foreground"
                  }`}>
                    {isCombat && <span className="text-primary/50 mr-1">&gt;</span>}
                    {member.name}
                  </h3>

                  {/* Description */}
                  {member.description && (
                    <p className={`text-sm text-center mt-2 line-clamp-2 ${
                      isCombat ? "font-mono text-foreground/60" : "text-muted-foreground"
                    }`}>
                      {member.description}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default StaffSection;