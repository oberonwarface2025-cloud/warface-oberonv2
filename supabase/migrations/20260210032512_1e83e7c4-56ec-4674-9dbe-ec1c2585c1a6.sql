
-- Fix FK constraints that block user deletion (no CASCADE)

-- registration_bonus_pins.assigned_to
ALTER TABLE public.registration_bonus_pins DROP CONSTRAINT IF EXISTS registration_bonus_pins_assigned_to_fkey;
ALTER TABLE public.registration_bonus_pins ADD CONSTRAINT registration_bonus_pins_assigned_to_fkey 
  FOREIGN KEY (assigned_to) REFERENCES auth.users(id) ON DELETE SET NULL;

-- registration_bonus_pins.created_by
ALTER TABLE public.registration_bonus_pins DROP CONSTRAINT IF EXISTS registration_bonus_pins_created_by_fkey;
ALTER TABLE public.registration_bonus_pins ADD CONSTRAINT registration_bonus_pins_created_by_fkey 
  FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;

-- raffle_packages.winner_user_id
ALTER TABLE public.raffle_packages DROP CONSTRAINT IF EXISTS raffle_packages_winner_user_id_fkey;
ALTER TABLE public.raffle_packages ADD CONSTRAINT raffle_packages_winner_user_id_fkey 
  FOREIGN KEY (winner_user_id) REFERENCES auth.users(id) ON DELETE SET NULL;

-- ban_history.created_by
ALTER TABLE public.ban_history DROP CONSTRAINT IF EXISTS ban_history_created_by_fkey;
ALTER TABLE public.ban_history ADD CONSTRAINT ban_history_created_by_fkey 
  FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;

-- bans.created_by
ALTER TABLE public.bans DROP CONSTRAINT IF EXISTS bans_created_by_fkey;
ALTER TABLE public.bans ADD CONSTRAINT bans_created_by_fkey 
  FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;

-- eula_content.updated_by
ALTER TABLE public.eula_content DROP CONSTRAINT IF EXISTS eula_content_updated_by_fkey;
ALTER TABLE public.eula_content ADD CONSTRAINT eula_content_updated_by_fkey 
  FOREIGN KEY (updated_by) REFERENCES auth.users(id) ON DELETE SET NULL;

-- expense_access.granted_by
ALTER TABLE public.expense_access DROP CONSTRAINT IF EXISTS expense_access_granted_by_fkey;
ALTER TABLE public.expense_access ADD CONSTRAINT expense_access_granted_by_fkey 
  FOREIGN KEY (granted_by) REFERENCES auth.users(id) ON DELETE SET NULL;

-- expenses.created_by
ALTER TABLE public.expenses DROP CONSTRAINT IF EXISTS expenses_created_by_fkey;
ALTER TABLE public.expenses ADD CONSTRAINT expenses_created_by_fkey 
  FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;

-- raffles.created_by
ALTER TABLE public.raffles DROP CONSTRAINT IF EXISTS raffles_created_by_fkey;
ALTER TABLE public.raffles ADD CONSTRAINT raffles_created_by_fkey 
  FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;

-- registration_bonus_settings.updated_by
ALTER TABLE public.registration_bonus_settings DROP CONSTRAINT IF EXISTS registration_bonus_settings_updated_by_fkey;
ALTER TABLE public.registration_bonus_settings ADD CONSTRAINT registration_bonus_settings_updated_by_fkey 
  FOREIGN KEY (updated_by) REFERENCES auth.users(id) ON DELETE SET NULL;

-- site_settings.updated_by
ALTER TABLE public.site_settings DROP CONSTRAINT IF EXISTS site_settings_updated_by_fkey;
ALTER TABLE public.site_settings ADD CONSTRAINT site_settings_updated_by_fkey 
  FOREIGN KEY (updated_by) REFERENCES auth.users(id) ON DELETE SET NULL;

-- weapon_votes_sessions.created_by
ALTER TABLE public.weapon_votes_sessions DROP CONSTRAINT IF EXISTS weapon_votes_sessions_created_by_fkey;
ALTER TABLE public.weapon_votes_sessions ADD CONSTRAINT weapon_votes_sessions_created_by_fkey 
  FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;
