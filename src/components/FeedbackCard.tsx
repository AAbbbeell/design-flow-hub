import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Circle, Clock } from "lucide-react";

interface FeedbackItem {
  id: string;
  content: string;
  status: "pending" | "reviewed" | "implemented";
  timestamp: string;
  stage: string;
}

interface FeedbackCardProps {
  feedback: FeedbackItem;
}

const statusConfig = {
  pending: {
    icon: Clock,
    label: "Pending",
    className: "bg-accent/10 text-accent",
    iconColor: "text-accent",
  },
  reviewed: {
    icon: Circle,
    label: "Reviewed",
    className: "bg-primary/10 text-primary",
    iconColor: "text-primary",
  },
  implemented: {
    icon: CheckCircle2,
    label: "Implemented",
    className: "bg-muted text-muted-foreground",
    iconColor: "text-muted-foreground",
  },
};

export const FeedbackCard = ({ feedback }: FeedbackCardProps) => {
  const config = statusConfig[feedback.status];
  const Icon = config.icon;

  return (
    <Card className="p-4 hover:shadow-soft transition-shadow">
      <div className="flex gap-3">
        <div className="shrink-0 mt-0.5">
          <Icon className={`h-5 w-5 ${config.iconColor}`} />
        </div>
        <div className="flex-1 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm leading-relaxed">{feedback.content}</p>
            <Badge variant="secondary" className={config.className}>
              {config.label}
            </Badge>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span>{feedback.stage}</span>
            <span>•</span>
            <span>{feedback.timestamp}</span>
          </div>
        </div>
      </div>
    </Card>
  );
};
