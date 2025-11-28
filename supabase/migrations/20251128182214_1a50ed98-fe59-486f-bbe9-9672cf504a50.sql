-- Add timeline column to projects table to store phase data
ALTER TABLE public.projects 
ADD COLUMN timeline JSONB DEFAULT '[]'::jsonb;