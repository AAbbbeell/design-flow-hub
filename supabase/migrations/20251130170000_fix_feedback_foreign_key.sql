-- Fix feedback table to allow anonymous client submissions

-- Drop the foreign key constraint on client_id
ALTER TABLE feedback 
  DROP CONSTRAINT IF EXISTS feedback_client_id_fkey;

-- Make client_id nullable to allow anonymous feedback
ALTER TABLE feedback 
  ALTER COLUMN client_id DROP NOT NULL;

-- Add a new constraint that allows NULL or valid user IDs
ALTER TABLE feedback
  ADD CONSTRAINT feedback_client_id_fkey 
  FOREIGN KEY (client_id) 
  REFERENCES auth.users(id) 
  ON DELETE SET NULL;
