-- Add share_password field to projects table
-- This allows each project to have its own unique password for share link access

ALTER TABLE projects
ADD COLUMN IF NOT EXISTS share_password TEXT DEFAULT 'client123';

-- Add a comment to document the column
COMMENT ON COLUMN projects.share_password IS 'Password required to access the project via share link';
