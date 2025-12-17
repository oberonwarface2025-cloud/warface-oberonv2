-- Create trigger to automatically create profile and role when user signs up
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Also create profile and role for the existing user that's missing
INSERT INTO public.profiles (id, email, nick)
SELECT 'c7331dc0-aba8-4bd7-9201-4804c7206b61', 'weltomtavares01@gmail.com', NULL
WHERE NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = 'c7331dc0-aba8-4bd7-9201-4804c7206b61');

INSERT INTO public.user_roles (user_id, role)
SELECT 'c7331dc0-aba8-4bd7-9201-4804c7206b61', 'user'
WHERE NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = 'c7331dc0-aba8-4bd7-9201-4804c7206b61');