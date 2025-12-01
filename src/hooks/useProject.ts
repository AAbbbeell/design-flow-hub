import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export const useProject = (projectId: string | undefined) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: project, isLoading, error } = useQuery({
    queryKey: ['project', projectId],
    queryFn: async () => {
      if (!projectId) throw new Error("Project ID is required");
      
      const { data, error } = await supabase
        .from('projects')
        .select(`
          *,
          messages:messages(
            id,
            content,
            created_at,
            sender_type,
            sender_id,
            sender:profiles!messages_sender_id_fkey(full_name, email)
          ),
          files:files(*)
        `)
        .eq('id', projectId)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: !!projectId,
  });

  const updateProject = useMutation({
    mutationFn: async (updates: {
      title?: string;
      description?: string;
      status?: string;
      client_name?: string;
      due_date?: string;
      timeline?: any;
    }) => {
      if (!projectId) throw new Error("Project ID is required");
      
      const { data, error } = await supabase
        .from('projects')
        .update(updates)
        .eq('id', projectId)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', projectId] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast({
        title: "Success",
        description: "Project updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update project",
        variant: "destructive",
      });
    },
  });

  return {
    project,
    isLoading,
    error,
    updateProject: updateProject.mutate,
    isUpdating: updateProject.isPending,
  };
};
