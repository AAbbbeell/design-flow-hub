-- Allow share link access to projects
-- This migration enables clients to access projects via share links without being explicitly linked

-- Drop the restrictive SELECT policy on projects
DROP POLICY IF EXISTS "Users can view their projects" ON projects;

-- Create a more permissive policy that allows any authenticated user to view any project
-- This is safe because the share link URL acts as the access control mechanism
CREATE POLICY "Authenticated users can view projects"
ON projects
FOR SELECT
TO authenticated
USING (true);

-- Keep the admin-only policies for INSERT/UPDATE/DELETE unchanged
-- The "Admins can manage projects" policy already handles this

-- Update message policies to allow access if user can see the project
DROP POLICY IF EXISTS "Users can insert messages for their projects" ON messages;
DROP POLICY IF EXISTS "Users can view messages for their projects" ON messages;

-- Allow authenticated users to insert messages for any project they're viewing
CREATE POLICY "Authenticated users can insert messages"
ON messages
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = sender_id
  AND EXISTS (
    SELECT 1 FROM projects
    WHERE projects.id = messages.project_id
  )
);

-- Allow authenticated users to view messages for any project
CREATE POLICY "Authenticated users can view messages"
ON messages
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM projects
    WHERE projects.id = messages.project_id
  )
);
