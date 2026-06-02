import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { FeedbackCard } from "@/components/FeedbackCard";
import { useProjectFeedback } from "@/hooks/use-project-feedback";
import { useFeedbackManagement } from "@/hooks/use-feedback-management";
import { useState } from "react";

interface FeedbackTabContentProps {
  projectId: string;
  currentStage?: string;
  isAdmin?: boolean;
}

export function FeedbackTabContent({ projectId, currentStage, isAdmin = false }: FeedbackTabContentProps) {
  const { data: feedbackData = [], refetch } = useProjectFeedback(projectId);
  const { submitNewFeedback, updateFeedbackStatus, submitFeedbackResponse } = useFeedbackManagement({
    onSuccess: () => refetch(),
  });

  const [feedbackContent, setFeedbackContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmitFeedback = async () => {
    if (!feedbackContent.trim()) return;

    setIsSubmitting(true);
    const success = await submitNewFeedback({
      projectId,
      content: feedbackContent,
      stage: currentStage,
    });

    if (success) {
      setFeedbackContent("");
    }
    setIsSubmitting(false);
  };

  return (
    <div className="space-y-4">
      {!isAdmin && (
        <Card className="p-6">
          <h3 className="font-semibold text-lg mb-4">Submit Feedback</h3>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Your Feedback</Label>
              <Textarea
                placeholder="Share your thoughts, report issues, or request features..."
                value={feedbackContent}
                onChange={(e) => setFeedbackContent(e.target.value)}
                className="min-h-[120px]"
              />
            </div>
            <Button
              onClick={handleSubmitFeedback}
              disabled={isSubmitting || !feedbackContent.trim()}
              className="w-full bg-gradient-hero hover:opacity-90"
            >
              {isSubmitting ? "Submitting..." : "Submit Feedback"}
            </Button>
          </div>
        </Card>
      )}

      <div className="space-y-3">
        {isAdmin && (
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-lg">Client Feedback</h3>
            <div className="flex gap-2">
              <Badge variant="secondary">
                {feedbackData.filter((f: any) => f.status === 'pending').length} Pending
              </Badge>
              <Badge variant="secondary">
                {feedbackData.length} Total
              </Badge>
            </div>
          </div>
        )}

        {!isAdmin && <h3 className="font-semibold text-lg">Your Previous Feedback</h3>}

        {feedbackData.length > 0 ? (
          feedbackData.map((item: any) => (
            <FeedbackCard
              key={item.id}
              feedback={item}
              isAdmin={isAdmin}
              onStatusUpdate={updateFeedbackStatus}
              onResponseSubmit={submitFeedbackResponse}
            />
          ))
        ) : (
          <Card className="p-8 text-center">
            <p className="text-sm text-muted-foreground">
              {isAdmin
                ? "No feedback yet. Clients can submit feedback through the share link."
                : "No feedback submitted yet. Use the form above to share your thoughts!"}
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}
123456