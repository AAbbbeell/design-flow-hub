-- Allow clients to insert messages without authentication
-- This enables ProjectShare users to send messages as clients

-- Drop existing insert policy if it exists
DROP POLICY IF EXISTS "Users can insert their own messages" ON messages;

-- Create new policy that allows:
-- 1. Authenticated users to insert messages (admins/clients)
-- 2. Anonymous users to insert client messages (for ProjectShare)
CREATE POLICY "Allow message insertion"
ON messages
FOR INSERT
TO public
WITH CHECK (
  -- Allow authenticated users to insert their own messages
  (auth.uid() = sender_id)
  OR
  -- Allow anonymous client messages (sender_id is NULL and sender_type is 'client')
  (sender_id IS NULL AND sender_type = 'client')
);
