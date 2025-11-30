-- Add client_name field to projects table to store client company names
ALTER TABLE public.projects 
ADD COLUMN IF NOT EXISTS client_name TEXT;

-- Update existing projects if any
UPDATE public.projects 
SET client_name = 'Unknown Client' 
WHERE client_name IS NULL;

-- Add role column to profiles table
ALTER TABLE profiles 
ADD COLUMN role TEXT DEFAULT 'client';

-- Update admin users
UPDATE profiles 
SET role = 'admin' 
WHERE email = 'emekuabel@gmail.com';

-- Enable RLS
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- 1. INSERT: Users can insert messages for projects they're part of
DROP POLICY IF EXISTS "Users can insert messages for their projects" ON messages;
CREATE POLICY "Users can insert messages for their projects"
ON messages
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = sender_id
  AND EXISTS (
    SELECT 1 FROM projects
    WHERE projects.id = messages.project_id
    AND (
      projects.client_id = auth.uid()
      OR EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
      )
    )
  )
);

-- 2. SELECT: Users can view messages for projects they're part of
DROP POLICY IF EXISTS "Users can view messages for their projects" ON messages;
CREATE POLICY "Users can view messages for their projects"
ON messages
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM projects
    WHERE projects.id = messages.project_id
    AND (
      projects.client_id = auth.uid()
      OR EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
      )
    )
  )
);

-- 3. UPDATE: Users can update their own messages only
DROP POLICY IF EXISTS "Users can update their own messages" ON messages;
CREATE POLICY "Users can update their own messages"
ON messages
FOR UPDATE
TO authenticated
USING (auth.uid() = sender_id)
WITH CHECK (auth.uid() = sender_id);

-- 4. DELETE: Users can delete their own messages only
DROP POLICY IF EXISTS "Users can delete their own messages" ON messages;
CREATE POLICY "Users can delete their own messages"
ON messages
FOR DELETE
TO authenticated
USING (auth.uid() = sender_id);