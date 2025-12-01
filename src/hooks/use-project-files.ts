import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { ProjectFile } from "@/types/project";

/**
 * Hook to fetch files for a project
 */
export function useProjectFiles(projectId: string, enabled = true) {
  return useQuery({
    queryKey: ['files', projectId],
    enabled,
    queryFn: async () => {
      const { data: files, error } = await supabase
        .from('files')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error loading files:', error);
        return [];
      }

      return (files || []) as ProjectFile[];
    },
  });
}
