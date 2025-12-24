-- Allow users to create and update their own weapon requests
CREATE POLICY "Users can insert their own weapon requests"
ON public.weapon_requests
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own weapon requests"
ON public.weapon_requests
FOR UPDATE
USING (auth.uid() = user_id AND status = 'pending');