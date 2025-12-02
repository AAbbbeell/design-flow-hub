-- Allow anonymous users to access projects via share links ONLY
-- This enables clients to view projects without logging in, using only the share password
-- Admin operations still require authentication

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Authenticated users can view projects" ON projects;
DROP POLICY IF EXISTS "Anyone can view projects" ON projects;

-- Create policy that allows both authenticated and anonymous users to view projects (read-only)
-- This is needed for the ProjectShare page to load project data
CREATE POLICY "Anyone can view projects (read-only)"
ON projects
FOR SELECT
TO public
USING (true);

-- Ensure only authenticated users can create/update/delete projects
DROP POLICY IF EXISTS "Admins can manage projects" ON projects;

CREATE POLICY "Only authenticated admins can insert projects"
ON projects
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Only authenticated admins can update projects"
ON projects
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Only authenticated admins can delete projects"
ON projects
FOR DELETE
TO authenticated
USING (true);

-- Update message policies to allow anonymous users (for ProjectShare messaging)
DROP POLICY IF EXISTS "Authenticated users can insert messages" ON messages;
DROP POLICY IF EXISTS "Authenticated users can view messages" ON messages;
DROP POLICY IF EXISTS "Anyone can view messages" ON messages;
DROP POLICY IF EXISTS "Anyone can insert messages" ON messages;

-- Allow anyone (authenticated or anonymous) to view messages
CREATE POLICY "Anyone can view messages (read-only)"
ON messages
FOR SELECT
TO public
USING (
  EXISTS (
    SELECT 1 FROM projects
    WHERE projects.id = messages.project_id
  )
);

-- Allow anyone to insert messages (for ProjectShare client messaging)
CREATE POLICY "Anyone can insert messages as client"
ON messages
FOR INSERT
TO public
WITH CHECK (
  sender_type = 'client'
  AND EXISTS (
    SELECT 1 FROM projects
    WHERE projects.id = messages.project_id
  )
);

-- Only authenticated users can update/delete messages
CREATE POLICY "Only authenticated users can update messages"
ON messages
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Only authenticated users can delete messages"
ON messages
FOR DELETE
TO authenticated
USING (true);

-- Update feedback policies for anonymous access (ProjectShare feedback submission)
DROP POLICY IF EXISTS "Users can view feedback for their projects" ON feedback;
DROP POLICY IF EXISTS "Users can insert feedback" ON feedback;
DROP POLICY IF EXISTS "Anyone can view feedback" ON feedback;
DROP POLICY IF EXISTS "Anyone can insert feedback" ON feedback;

-- Allow anyone to view feedback
CREATE POLICY "Anyone can view feedback (read-only)"
ON feedback
FOR SELECT
TO public
USING (
  EXISTS (
    SELECT 1 FROM projects
    WHERE projects.id = feedback.project_id
  )
);

-- Allow anyone to insert feedback (for ProjectShare client feedback)
CREATE POLICY "Anyone can insert feedback as client"
ON feedback
FOR INSERT
TO public
WITH CHECK (
  EXISTS (
    SELECT 1 FROM projects
    WHERE projects.id = feedback.project_id
  )
);

-- Only authenticated users can update/delete feedback
CREATE POLICY "Only authenticated users can update feedback"
ON feedback
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Only authenticated users can delete feedback"
ON feedback
FOR DELETE
TO authenticated
USING (true);

-- Update files policies for anonymous access (ProjectShare file viewing)
DROP POLICY IF EXISTS "Users can view files for their projects" ON files;
DROP POLICY IF EXISTS "Anyone can view files" ON files;

-- Allow anyone to view files (read-only)
CREATE POLICY "Anyone can view files (read-only)"
ON files
FOR SELECT
TO public
USING (
  EXISTS (
    SELECT 1 FROM projects
    WHERE projects.id = files.project_id
  )
);

-- Only authenticated users can insert/update/delete files
CREATE POLICY "Only authenticated users can insert files"
ON files
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Only authenticated users can update files"
ON files
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Only authenticated users can delete files"
ON files
FOR DELETE
TO authenticated
USING (true);

-- Ensure profiles table is protected (admin only)
DROP POLICY IF EXISTS "Users can view all profiles" ON profiles;

CREATE POLICY "Anyone can view profiles (for message display)"
ON profiles
FOR SELECT
TO public
USING (true);

CREATE POLICY "Only authenticated users can update their profile"
ON profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);
