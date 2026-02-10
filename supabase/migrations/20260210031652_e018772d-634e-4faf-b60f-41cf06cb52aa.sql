
-- Update handle_new_user to auto-assign registration bonus
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _bonus_enabled boolean;
  _available_pin record;
BEGIN
  -- Create profile
  INSERT INTO public.profiles (id, email, nick)
  VALUES (new.id, new.email, new.raw_user_meta_data ->> 'nick');
  
  -- Create user role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (new.id, 'user');
  
  -- Check if registration bonus is enabled
  SELECT is_enabled INTO _bonus_enabled 
  FROM public.registration_bonus_settings 
  WHERE id = '00000000-0000-0000-0000-000000000001';
  
  IF _bonus_enabled = true THEN
    -- Find an available (unassigned) PIN
    SELECT id, pin_code INTO _available_pin
    FROM public.registration_bonus_pins
    WHERE is_assigned = false
    ORDER BY created_at ASC
    LIMIT 1
    FOR UPDATE SKIP LOCKED;
    
    IF _available_pin.id IS NOT NULL THEN
      -- Mark PIN as assigned
      UPDATE public.registration_bonus_pins
      SET is_assigned = true, assigned_to = new.id, assigned_at = now()
      WHERE id = _available_pin.id;
      
      -- Create bonus record for user
      INSERT INTO public.user_registration_bonus (user_id, pin_id, claimed_at)
      VALUES (new.id, _available_pin.id, now());
    ELSE
      -- No PINs available, still create record without PIN
      INSERT INTO public.user_registration_bonus (user_id)
      VALUES (new.id);
    END IF;
  END IF;
  
  RETURN new;
END;
$function$;
