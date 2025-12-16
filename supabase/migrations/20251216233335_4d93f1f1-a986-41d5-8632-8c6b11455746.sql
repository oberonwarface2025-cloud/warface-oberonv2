-- Add nick column to profiles table
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS nick text;

-- Update the trigger function to include nick
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, nick)
  VALUES (new.id, new.email, new.raw_user_meta_data ->> 'nick');
  
  INSERT INTO public.user_roles (user_id, role)
  VALUES (new.id, 'user');
  
  RETURN new;
END;
$$;