
-- cash_pins
ALTER TABLE public.cash_pins DROP CONSTRAINT cash_pins_shop_plan_id_fkey;
ALTER TABLE public.cash_pins ADD CONSTRAINT cash_pins_shop_plan_id_fkey FOREIGN KEY (shop_plan_id) REFERENCES public.shop_plans(id) ON DELETE CASCADE;

-- purchases
ALTER TABLE public.purchases DROP CONSTRAINT purchases_shop_plan_id_fkey;
ALTER TABLE public.purchases ADD CONSTRAINT purchases_shop_plan_id_fkey FOREIGN KEY (shop_plan_id) REFERENCES public.shop_plans(id) ON DELETE CASCADE;

-- raffle_packages
ALTER TABLE public.raffle_packages DROP CONSTRAINT raffle_packages_shop_plan_id_fkey;
ALTER TABLE public.raffle_packages ADD CONSTRAINT raffle_packages_shop_plan_id_fkey FOREIGN KEY (shop_plan_id) REFERENCES public.shop_plans(id) ON DELETE CASCADE;

-- sponsor_subscriptions
ALTER TABLE public.sponsor_subscriptions DROP CONSTRAINT sponsor_subscriptions_shop_plan_id_fkey;
ALTER TABLE public.sponsor_subscriptions ADD CONSTRAINT sponsor_subscriptions_shop_plan_id_fkey FOREIGN KEY (shop_plan_id) REFERENCES public.shop_plans(id) ON DELETE CASCADE;
