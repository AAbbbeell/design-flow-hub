import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface UseFeedbackManagementOptions {
  onSuccess?: () => void;
}

/**
 * Hook to manage feedback operations (status updates, responses)
 */
export function useFeedbackManagement({ onSuccess }: UseFeedbackManagementOptions = {}) {
  const { toast } = useToast();

  const updateFeedbackStatus = async (feedbackId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('feedback')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', feedbackId);

      if (error) throw error;

      toast({
        title: "Status updated",
        description: `Feedback marked as ${newStatus}`,
      });

      onSuccess?.();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update feedback status",
        variant: "destructive",
      });
    }
  };

  const submitFeedbackResponse = async (feedbackId: string, response: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      const { error } = await supabase
        .from('feedback')
        .update({
          admin_response: response,
          responded_at: new Date().toISOString(),
          responded_by: user?.id || null,
          status: 'reviewed',
        })
        .eq('id', feedbackId);

      if (error) throw error;

      toast({
        title: "Response submitted",
        description: "Your response has been sent to the client",
      });

      onSuccess?.();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to submit response",
        variant: "destructive",
      });
    }
  };

  const submitNewFeedback = async (data: {
    projectId: string;
    content: string;
    category?: string;
    priority?: string;
    stage?: string;
  }) => {
    try {
      const { error } = await supabase
        .from('feedback')
        .insert({
          project_id: data.projectId,
          content: data.content.trim(),
          category: data.category || 'general',
          priority: data.priority || 'medium',
          stage: data.stage || null,
          status: 'pending',
          client_id: null,
        });

      if (error) throw error;

      toast({
        title: "Feedback submitted",
        description: "Your feedback has been sent to the team",
      });

      onSuccess?.();
      return true;
    } catch (error: any) {
      console.error('Error submitting feedback:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to submit feedback",
        variant: "destructive",
      });
      return false;
    }
  };

  return {
    updateFeedbackStatus,
    submitFeedbackResponse,
    submitNewFeedback,
  };
}
