import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export const useExpenseAccess = () => {
  const { user } = useAuth();
  const [hasExpenseAccess, setHasExpenseAccess] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAccess = async () => {
      if (!user?.id) {
        setHasExpenseAccess(false);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("expense_access")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) {
        console.error("Error checking expense access:", error);
        setHasExpenseAccess(false);
      } else {
        setHasExpenseAccess(!!data);
      }
      setLoading(false);
    };

    checkAccess();
  }, [user?.id]);

  return { hasExpenseAccess, loading };
};
