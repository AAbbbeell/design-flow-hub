-- Make client_id nullable to allow projects without authenticated users
ALTER TABLE public.projects 
ALTER COLUMN client_id DROP NOT NULL;