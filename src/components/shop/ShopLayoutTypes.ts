export interface ShopPlan {
  id: string;
  name: string;
  cash_amount: number;
  crown_amount: number;
  gp_amount: number;
  price: number;
  activation_price?: number | null;
  loyalty_months?: number | null;
  loyalty_discount_percent?: number | null;
  description: string | null;
  is_active: boolean;
  order_index: number;
  has_permanent_weapons: boolean;
  weapon_count: number;
  plan_type?: string;
  auto_activate?: boolean;
  temp_weapon_count?: number;
  renewal_weapon_count?: number;
}

export type ShopLayoutType = "classic" | "showcase" | "compact" | "catalog" | "gaming" | "neon" | "military" | "luxury" | "futuristic";

export interface ShopPlansGridProps {
  plans: ShopPlan[];
  sponsorPlan: ShopPlan | null;
  vipPlan: ShopPlan | null;
  bestValuePlanId: string | null;
  availablePins: Record<string, number>;
  purchasing: string | null;
  isAdmin: boolean;
  onPurchase: (plan: ShopPlan) => void;
  onTestPurchase: (plan: ShopPlan) => void;
}
