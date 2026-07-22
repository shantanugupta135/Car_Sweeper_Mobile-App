-- Add push token to profiles
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS expo_push_token TEXT;

-- Note: The existing update policy on profiles already allows authenticated users 
-- to update their own profiles (USING id = auth.uid()), which covers updating this column.
