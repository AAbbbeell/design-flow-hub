-- Allow anonymous users to access projects via share links
-- This enables clients to view projects without logging in, using only the share password

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Authenticated users can view projects" ON projects;

-- Create policy that allows both authenticated and anonymous users to view projects
CREATE POLICY "Anyone can view projects"
ON projects
FOR SELECT
TO public
USING (true);

-- Update message policies to allow anonymous users
DROP POLICY IF EXISTS "Authenticated users can insert messages" ON messages;
DROP POLICY IF EXISTS "Authenticated users can view messages" ON messages;

-- Allow anyone (authenticated or anonymous) to view messages
CREATE POLICY "Anyone can view messages"
ON messages
FOR SELECT
TO public
USING (
  EXISTS (
    SELECT 1 FROM projects
    WHERE projects.id = messages.project_id
  )
);

-- Allow anyone to insert messages (client mode)
CREATE POLICY "Anyone can insert messages"
ON messages
FOR INSERT
TO public
WITH CHECK (
  EXISTS (
    SELECT 1 FROM projects
    WHERE projects.id = messages.project_id
  )
);

-- Update feedback policies for anonymous access
DROP POLICY IF EXISTS "Users can view feedback for their projects" ON feedback;
DROP POLICY IF EXISTS "Users can insert feedback" ON feedback;

-- Allow anyone to view feedback
CREATE POLICY "Anyone can view feedback"
ON feedback
FOR SELECT
TO public
USING (
  EXISTS (
    SELECT 1 FROM projects
    WHERE projects.id = feedback.project_id
  )
);

-- Allow anyone to insert feedback
CREATE POLICY "Anyone can insert feedback"
ON feedback
FOR INSERT
TO public
WITH CHECK (
  EXISTS (
    SELECT 1 FROM projects
    WHERE projects.id = feedback.project_id
  )
);

-- Update files policies for anonymous access
DROP POLICY IF EXISTS "Users can view files for their projects" ON files;

-- Allow anyone to view files
CREATE POLICY "Anyone can view files"
ON files
FOR SELECT
TO public
USING (
  EXISTS (
    SELECT 1 FROM projects
    WHERE projects.id = files.project_id
  )
);

-- Keep admin-only policies for UPDATE/DELETE operations unchanged
-- Only authenticated admins can modify data
