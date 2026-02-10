
-- telegram_notification_logs references purchases
ALTER TABLE public.telegram_notification_logs DROP CONSTRAINT telegram_notification_logs_purchase_id_fkey;
ALTER TABLE public.telegram_notification_logs ADD CONSTRAINT telegram_notification_logs_purchase_id_fkey FOREIGN KEY (purchase_id) REFERENCES public.purchases(id) ON DELETE CASCADE;

-- purchase_pins references purchases
ALTER TABLE public.purchase_pins DROP CONSTRAINT purchase_pins_purchase_id_fkey;
ALTER TABLE public.purchase_pins ADD CONSTRAINT purchase_pins_purchase_id_fkey FOREIGN KEY (purchase_id) REFERENCES public.purchases(id) ON DELETE CASCADE;

-- purchase_pins references cash_pins
ALTER TABLE public.purchase_pins DROP CONSTRAINT purchase_pins_cash_pin_id_fkey;
ALTER TABLE public.purchase_pins ADD CONSTRAINT purchase_pins_cash_pin_id_fkey FOREIGN KEY (cash_pin_id) REFERENCES public.cash_pins(id) ON DELETE CASCADE;

-- sponsor_subscriptions references purchases
ALTER TABLE public.sponsor_subscriptions DROP CONSTRAINT IF EXISTS sponsor_subscriptions_purchase_id_fkey;
ALTER TABLE public.sponsor_subscriptions ADD CONSTRAINT sponsor_subscriptions_purchase_id_fkey FOREIGN KEY (purchase_id) REFERENCES public.purchases(id) ON DELETE CASCADE;

-- sponsor_notification_logs references sponsor_subscriptions
ALTER TABLE public.sponsor_notification_logs DROP CONSTRAINT sponsor_notification_logs_subscription_id_fkey;
ALTER TABLE public.sponsor_notification_logs ADD CONSTRAINT sponsor_notification_logs_subscription_id_fkey FOREIGN KEY (subscription_id) REFERENCES public.sponsor_subscriptions(id) ON DELETE CASCADE;

-- sponsor_pins references sponsor_subscriptions
ALTER TABLE public.sponsor_pins DROP CONSTRAINT sponsor_pins_subscription_id_fkey;
ALTER TABLE public.sponsor_pins ADD CONSTRAINT sponsor_pins_subscription_id_fkey FOREIGN KEY (subscription_id) REFERENCES public.sponsor_subscriptions(id) ON DELETE CASCADE;
