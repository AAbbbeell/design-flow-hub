-- Remove the stage column from projects table as we'll use timeline as single source of truth
ALTER TABLE public.projects 
DROP COLUMN stage;