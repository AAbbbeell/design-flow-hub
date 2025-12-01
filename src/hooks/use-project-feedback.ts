import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Feedback } from "@/types/project";

/**
 * Hook to fetch feedback for a project with client enrichment
 */
export function useProjectFeedback(projectId: string, enabled = true) {
  return useQuery({
    queryKey: ['feedback', projectId],
    enabled,
    queryFn: async () => {
      const { data: feedback, error } = await supabase
        .from('feedback')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error loading feedback:', error);
        return [];
      }

      if (feedback && feedback.length > 0) {
        const clientIds = [...new Set(feedback.map(f => f.client_id).filter(Boolean))];
        
        if (clientIds.length > 0) {
          const { data: profiles } = await supabase
            .from('profiles')
            .select('id, full_name, email')
            .in('id', clientIds);

          const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

          return feedback.map((f): Feedback => ({
            ...f,
            client_name: f.client_id 
              ? (profileMap.get(f.client_id)?.full_name || profileMap.get(f.client_id)?.email || 'User')
              : 'Anonymous Client',
          }));
        }

        return feedback.map((f): Feedback => ({
          ...f,
          client_name: 'Anonymous Client',
        }));
      }

      return feedback || [];
    },
  });
}
