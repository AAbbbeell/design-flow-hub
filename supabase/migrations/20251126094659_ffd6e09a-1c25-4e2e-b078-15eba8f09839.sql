-- Add access tokens to projects for passwordless client access
ALTER TABLE public.projects
ADD COLUMN access_token TEXT UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
ADD COLUMN last_accessed_at TIMESTAMP WITH TIME ZONE;

-- Create index for faster token lookups
CREATE INDEX idx_projects_access_token ON public.projects(access_token);

-- Create function to generate new access token for a project
CREATE OR REPLACE FUNCTION public.regenerate_project_access_token(project_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_token TEXT;
BEGIN
  -- Only admins can regenerate tokens
  IF NOT has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only admins can regenerate access tokens';
  END IF;
  
  new_token := encode(gen_random_bytes(32), 'hex');
  
  UPDATE public.projects
  SET access_token = new_token
  WHERE id = project_id;
  
  RETURN new_token;
END;
$$;

-- Update the user trigger to not assign any role by default (admins will be assigned manually)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  );
  
  -- No default role assignment - admins will be assigned manually
  RETURN NEW;
END;
$$;