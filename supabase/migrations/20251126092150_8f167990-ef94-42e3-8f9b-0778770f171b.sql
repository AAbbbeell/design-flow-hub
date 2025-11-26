-- Create storage bucket for project files
INSERT INTO storage.buckets (id, name, public)
VALUES ('project-files', 'project-files', false);

-- Storage policies for project files
CREATE POLICY "Users can view files for their projects"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'project-files' AND
    EXISTS (
      SELECT 1 FROM public.projects
      JOIN public.files ON files.project_id = projects.id
      WHERE files.file_url = storage.objects.name
      AND (projects.client_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
    )
  );

CREATE POLICY "Users can upload files to their projects"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'project-files' AND
    (
      auth.uid() IN (
        SELECT client_id FROM public.projects
        WHERE id::text = (storage.foldername(name))[1]
      )
      OR public.has_role(auth.uid(), 'admin')
    )
  );

CREATE POLICY "Admins can manage all project files"
  ON storage.objects FOR ALL
  TO authenticated
  USING (
    bucket_id = 'project-files' AND
    public.has_role(auth.uid(), 'admin')
  );