-- Add contract_url field to projects table
ALTER TABLE public.projects 
ADD COLUMN IF NOT EXISTS contract_url TEXT;

-- Add index for faster queries
CREATE INDEX IF NOT EXISTS idx_projects_contract_url ON public.projects(contract_url);

-- Comment on column
COMMENT ON COLUMN public.projects.contract_url IS 'URL to the uploaded contract file for the project';
