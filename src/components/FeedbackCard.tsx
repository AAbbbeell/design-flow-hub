import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle2, Circle, Clock, AlertCircle, MessageSquare, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { formatDistanceToNow } from "date-fns";

interface FeedbackItem {
  id: string;
  content: string;
  status: "pending" | "reviewed" | "implemented";
  category: "bug" | "feature" | "design" | "general";
  priority: "low" | "medium" | "high" | "critical";
  stage?: string;
  created_at: string;
  admin_response?: string | null;
  responded_at?: string | null;
  client_name?: string;
}

interface FeedbackCardProps {
  feedback: FeedbackItem;
  isAdmin?: boolean;
  onStatusUpdate?: (id: string, status: string) => void;
  onResponseSubmit?: (id: string, response: string) => void;
}

const statusConfig = {
  pending: {
    icon: Clock,
    label: "Pending",
    className: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
    iconColor: "text-yellow-600",
  },
  reviewed: {
    icon: Circle,
    label: "Reviewed",
    className: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
    iconColor: "text-blue-600",
  },
  implemented: {
    icon: CheckCircle2,
    label: "Implemented",
    className: "bg-green-500/10 text-green-700 dark:text-green-400",
    iconColor: "text-green-600",
  },
};

const categoryConfig = {
  bug: {
    label: "Bug Report",
    className: "bg-red-500/10 text-red-700 dark:text-red-400",
  },
  feature: {
    label: "Feature Request",
    className: "bg-purple-500/10 text-purple-700 dark:text-purple-400",
  },
  design: {
    label: "Design Feedback",
    className: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  },
  general: {
    label: "General Comment",
    className: "bg-gray-500/10 text-gray-700 dark:text-gray-400",
  },
};

const priorityConfig = {
  low: {
    label: "Low",
    className: "bg-gray-500/10 text-gray-700 dark:text-gray-400",
  },
  medium: {
    label: "Medium",
    className: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  },
  high: {
    label: "High",
    className: "bg-orange-500/10 text-orange-700 dark:text-orange-400",
  },
  critical: {
    label: "Critical",
    className: "bg-red-500/10 text-red-700 dark:text-red-400",
  },
};

export const FeedbackCard = ({ feedback, isAdmin = false, onStatusUpdate, onResponseSubmit }: FeedbackCardProps) => {
  const [showResponse, setShowResponse] = useState(!!feedback.admin_response);
  const [isResponding, setIsResponding] = useState(false);
  const [responseText, setResponseText] = useState("");

  const statusConf = statusConfig[feedback.status];
  const categoryConf = categoryConfig[feedback.category];
  const priorityConf = priorityConfig[feedback.priority];
  const StatusIcon = statusConf.icon;

  const handleStatusChange = (newStatus: string) => {
    onStatusUpdate?.(feedback.id, newStatus);
  };

  const handleSubmitResponse = () => {
    if (responseText.trim()) {
      onResponseSubmit?.(feedback.id, responseText.trim());
      setResponseText("");
      setIsResponding(false);
    }
  };

  return (
    <Card className="p-4 hover:shadow-soft transition-shadow">
      <div className="flex gap-3">
        <div className="shrink-0 mt-0.5">
          <StatusIcon className={`h-5 w-5 ${statusConf.iconColor}`} />
        </div>
        <div className="flex-1 space-y-3">
          {/* Header */}
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <Badge variant="secondary" className={statusConf.className}>
              {statusConf.label}
            </Badge>
            <span className="text-xs text-muted-foreground">
              {formatDistanceToNow(new Date(feedback.created_at), { addSuffix: true })}
            </span>
          </div>

          {/* Content */}
          <p className="text-sm leading-relaxed">{feedback.content}</p>

          {/* Admin Response Section */}
          {(feedback.admin_response || isAdmin) && (
            <div className="pt-3 border-t border-border">
              {feedback.admin_response ? (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowResponse(!showResponse)}
                    className="text-xs mb-2 -ml-2"
                  >
                    <MessageSquare className="h-3 w-3 mr-1" />
                    Admin Response
                    {showResponse ? <ChevronUp className="h-3 w-3 ml-1" /> : <ChevronDown className="h-3 w-3 ml-1" />}
                  </Button>

                  {showResponse && (
                    <div className="bg-primary/5 rounded-lg p-3 mb-2">
                      <p className="text-sm leading-relaxed">{feedback.admin_response}</p>
                      {feedback.responded_at && (
                        <p className="text-xs text-muted-foreground mt-2">
                          {formatDistanceToNow(new Date(feedback.responded_at), { addSuffix: true })}
                        </p>
                      )}
                    </div>
                  )}
                </>
              ) : (
                isAdmin && !isResponding && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setIsResponding(true)}
                    className="mb-2"
                  >
                    Write Response
                  </Button>
                )
              )}

              {isAdmin && isResponding && (
                <div className="space-y-2">
                  <Textarea
                    placeholder="Write your response..."
                    value={responseText}
                    onChange={(e) => setResponseText(e.target.value)}
                    className="min-h-[80px]"
                  />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={handleSubmitResponse}>
                      Submit Response
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setIsResponding(false);
                        setResponseText("");
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Admin Actions */}
          {isAdmin && (
            <div className="flex items-center gap-2 flex-wrap pt-2">
              <span className="text-xs text-muted-foreground mr-2">Update Status:</span>
              <Button
                size="sm"
                variant={feedback.status === "pending" ? "default" : "outline"}
                onClick={() => handleStatusChange("pending")}
                className="text-xs h-7"
              >
                Pending
              </Button>
              <Button
                size="sm"
                variant={feedback.status === "reviewed" ? "default" : "outline"}
                onClick={() => handleStatusChange("reviewed")}
                className="text-xs h-7"
              >
                Reviewed
              </Button>
              <Button
                size="sm"
                variant={feedback.status === "implemented" ? "default" : "outline"}
                onClick={() => handleStatusChange("implemented")}
                className="text-xs h-7"
              >
                Implemented
              </Button>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};
