import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Shield, Crown, Star, Users } from "lucide-react";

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
    <section className="py-20 bg-gradient-to-b from-background to-card relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-primary rounded-full blur-3xl" />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Shield className="w-8 h-8 text-primary" />
            <h2 className="text-4xl font-black text-foreground tracking-tight">
              NOSSA <span className="text-primary">EQUIPE</span>
            </h2>
            <Shield className="w-8 h-8 text-primary" />
          </div>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Conheça os responsáveis por manter o servidor funcionando
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {staff.map((member) => {
            const IconComponent = roleIcons[member.role] || Users;
            const gradientColor = roleColors[member.role] || "from-gray-500 to-gray-700";

            return (
              <div
                key={member.id}
                className="group relative bg-card/50 backdrop-blur-sm border border-border/50 rounded-xl p-6 hover:border-primary/50 transition-all duration-300 hover:shadow-lg hover:shadow-primary/10"
              >
                {/* Role badge */}
                <div className={`absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r ${gradientColor} text-white text-xs font-bold uppercase tracking-wider shadow-lg`}>
                  {member.role}
                </div>

                <div className="flex flex-col items-center pt-4">
                  {/* Avatar */}
                  <div className="relative mb-4">
                    <div className={`w-20 h-20 rounded-full bg-gradient-to-br ${gradientColor} p-0.5`}>
                      <div className="w-full h-full rounded-full bg-background flex items-center justify-center overflow-hidden">
                        {member.avatar_url ? (
                          <img
                            src={member.avatar_url}
                            alt={member.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <IconComponent className="w-8 h-8 text-muted-foreground" />
                        )}
                      </div>
                    </div>
                    <div className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-gradient-to-br ${gradientColor} flex items-center justify-center`}>
                      <IconComponent className="w-3 h-3 text-white" />
                    </div>
                  </div>

                  {/* Name */}
                  <h3 className="text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                    {member.name}
                  </h3>

                  {/* Description */}
                  {member.description && (
                    <p className="text-sm text-muted-foreground text-center mt-2 line-clamp-2">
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
