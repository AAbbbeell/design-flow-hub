-- Fix RLS policies and ensure role column exists
-- This migration updates the message policies to use role-based checking

-- Ensure role column exists in profiles table
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'client';

-- Update admin users based on email
UPDATE profiles 
SET role = 'admin' 
WHERE email IN ('admin@designhub.co', 'emekuabel@gmail.com');

-- Drop old policies
DROP POLICY IF EXISTS "Users can insert messages for their projects" ON messages;
DROP POLICY IF EXISTS "Users can view messages for their projects" ON messages;
DROP POLICY IF EXISTS "Users can update their own messages" ON messages;
DROP POLICY IF EXISTS "Users can delete their own messages" ON messages;

-- 1. INSERT: Authenticated users can insert messages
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

-- 2. SELECT: Authenticated users can view messages for any project they have access to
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
CREATE POLICY "Users can update their own messages"
ON messages
FOR UPDATE
TO authenticated
USING (auth.uid() = sender_id)
WITH CHECK (auth.uid() = sender_id);

-- 4. DELETE: Users can delete their own messages only
CREATE POLICY "Users can delete their own messages"
ON messages
FOR DELETE
TO authenticated
USING (auth.uid() = sender_id);

-- Enable RLS on projects table and allow authenticated users to read
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to view projects they have access to
CREATE POLICY "Users can view their projects"
ON projects
FOR SELECT
TO authenticated
USING (
  client_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
);

-- Only admins can insert/update/delete projects
CREATE POLICY "Admins can manage projects"
ON projects
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
);
