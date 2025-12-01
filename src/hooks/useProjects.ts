import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export interface Project {
  id: string;
  title: string;
  client: string;
  status: "active" | "review" | "completed";
  stage: string;
  messages: number;
  files: number;
  dueDate: string;
}

export const useProjects = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: projects, isLoading, error } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('projects')
        .select(`
          *,
          messages:messages(count),
          files:files(count)
        `)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      return data?.map(project => {
        let currentStage = 'No active stage';
        if (project.timeline && Array.isArray(project.timeline)) {
          const activePhase = (project.timeline as any[]).find((phase: any) => phase.status === 'active');
          if (activePhase?.stage) {
            currentStage = activePhase.stage;
          }
        }
        
        return {
          id: project.id,
          title: project.title,
          client: project.client_name || 'Unknown Client',
          status: project.status as "active" | "review" | "completed",
          stage: currentStage,
          messages: project.messages?.[0]?.count || 0,
          files: project.files?.[0]?.count || 0,
          dueDate: project.due_date ? format(new Date(project.due_date), 'MMM dd, yyyy') : 'No due date',
        };
      }) || [];
    },
  });

  const createProject = useMutation({
    mutationFn: async (projectData: {
      title: string;
      description?: string;
      client_name?: string;
      due_date?: string;
    }) => {
      const { data, error } = await supabase
        .from('projects')
        .insert([projectData])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast({
        title: "Success",
        description: "Project created successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create project",
        variant: "destructive",
      });
    },
  });

  return {
    projects,
    isLoading,
    error,
    createProject: createProject.mutate,
    isCreating: createProject.isPending,
  };
};
