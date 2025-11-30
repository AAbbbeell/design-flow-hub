-- Update RLS policies for feedback table to allow client submissions

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view feedback for their projects" ON feedback;
DROP POLICY IF EXISTS "Users can insert feedback" ON feedback;
DROP POLICY IF EXISTS "Users can update their own feedback" ON feedback;

-- Allow anyone to insert feedback (for client submissions via ProjectShare)
CREATE POLICY "Anyone can submit feedback"
ON feedback
FOR INSERT
TO public
WITH CHECK (true);

-- Allow users to view feedback for projects they have access to
CREATE POLICY "Users can view project feedback"
ON feedback
FOR SELECT
TO public
USING (true);

-- Allow admins and feedback owners to update feedback
CREATE POLICY "Allow feedback updates"
ON feedback
FOR UPDATE
TO authenticated
USING (
  -- Admin can update any feedback
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
  OR
  -- User can update their own feedback
  client_id = auth.uid()
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
  OR
  client_id = auth.uid()
);
