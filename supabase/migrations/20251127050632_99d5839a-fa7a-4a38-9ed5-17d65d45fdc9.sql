-- Add client_name field to projects table to store client company names
ALTER TABLE public.projects 
ADD COLUMN IF NOT EXISTS client_name TEXT;

-- Update existing projects if any
UPDATE public.projects 
SET client_name = 'Unknown Client' 
WHERE client_name IS NULL;