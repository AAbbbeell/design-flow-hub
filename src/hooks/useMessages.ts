import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export interface Message {
  id: string;
  sender: string;
  senderType: "admin" | "client";
  content: string;
  timestamp: string;
}

export const useMessages = (projectId: string | undefined) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: messages, isLoading, refetch } = useQuery({
    queryKey: ['messages', projectId],
    queryFn: async () => {
      if (!projectId) return [];
      
      const { data: messagesData, error } = await supabase
        .from('messages')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: true });
      
      if (error) throw error;
      
      // Fetch sender profiles separately
      const senderIds = messagesData?.map(m => m.sender_id).filter(Boolean) || [];
      let profiles: Record<string, any> = {};
      
      if (senderIds.length > 0) {
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, full_name, email')
          .in('id', senderIds);
        
        if (profilesData) {
          profiles = Object.fromEntries(profilesData.map(p => [p.id, p]));
        }
      }
      
      return messagesData?.map(msg => {
        const profile = msg.sender_id ? profiles[msg.sender_id] : null;
        return {
          id: msg.id,
          sender: profile?.full_name || profile?.email || 'Unknown',
          senderType: msg.sender_type as "admin" | "client",
          content: msg.content,
          timestamp: formatDistanceToNow(new Date(msg.created_at), { addSuffix: true }),
        };
      }) || [];
    },
    enabled: !!projectId,
  });

  const sendMessage = useMutation({
    mutationFn: async ({
      content,
      senderType,
      senderId,
    }: {
      content: string;
      senderType: "admin" | "client";
      senderId: string | null;
    }) => {
      if (!projectId) throw new Error("Project ID is required");
      
      const { error } = await supabase
        .from('messages')
        .insert({
          project_id: projectId,
          content: content.trim(),
          sender_id: senderId,
          sender_type: senderType,
        });
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages', projectId] });
      toast({
        title: "Message sent",
        description: "Your message has been sent successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send message",
        variant: "destructive",
      });
    },
  });

  return {
    messages: messages || [],
    isLoading,
    sendMessage: sendMessage.mutate,
    isSending: sendMessage.isPending,
    refetch,
  };
};
