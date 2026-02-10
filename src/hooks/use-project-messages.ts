import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatDistanceToNow } from "date-fns";
import type { Message, Project } from "@/types/project";

/**
 * Hook to fetch and enrich messages for a project
 */
export function useProjectMessages(projectId: string, project?: Project | null, enabled = true) {
  return useQuery({
    queryKey: ['messages', projectId],
    enabled,
    queryFn: async () => {
      const { data: messages, error } = await supabase
        .from('messages')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Error loading messages:', error);
        return [];
      }

      if (!messages || messages.length === 0) return [];

      // Fetch project client_name to avoid delay
      const { data: projectData } = await supabase
        .from('projects')
        .select('client_name')
        .eq('id', projectId)
        .single();

      const clientName = projectData?.client_name || project?.client_name || 'Client';

      const senderIds = [...new Set(messages.map(m => m.sender_id).filter(Boolean))];

      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', senderIds);

      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

      return messages.map((msg: any): Message => {
        const profile = profileMap.get(msg.sender_id);
        let senderName = profile?.full_name || profile?.email || msg.sender_id;
        
        if (!senderName && msg.sender_type === 'client') {
          senderName = clientName;
        } else if (!senderName) {
          senderName = 'User';
        }
        
        return {
          id: msg.id,
          sender: senderName,
          senderType: msg.sender_type === 'admin' ? 'admin' : 'client',
          content: msg.content,
          timestamp: msg.created_at ? formatDistanceToNow(new Date(msg.created_at), { addSuffix: true }) : 'unknown time',
          created_at: msg.created_at,
          sender_id: msg.sender_id,
          profile: profile
        };
      });
    },
  });
}
