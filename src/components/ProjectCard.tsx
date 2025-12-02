import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { MessageSquare, Paperclip, Calendar, FileText } from "lucide-react";
import { Link } from "react-router-dom";

interface ProjectCardProps {
  id: string;
  title: string;
  client: string;
  status: "active" | "review" | "completed";
  stage: string;
  messages: number;
  files: number;
  feedback?: number;
  dueDate: string;
}

const statusConfig = {
  active: { label: "Active", className: "bg-primary/10 text-primary hover:bg-primary/20" },
  review: { label: "In Review", className: "bg-accent/10 text-accent hover:bg-accent/20" },
  completed: { label: "Completed", className: "bg-muted text-muted-foreground" },
};

export const ProjectCard = ({
  id,
  title,
  client,
  status,
  stage,
  messages,
  files,
  feedback,
  dueDate,
}: ProjectCardProps) => {
  const statusStyle = statusConfig[status];

  return (
    <Link to={`/project/${id}`}>
      <Card className="group overflow-hidden hover:shadow-medium transition-all duration-300 cursor-pointer border-border">
        {/* Content */}
        <div className="p-5 space-y-4">
          {/* Header */}
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold text-lg leading-tight line-clamp-1 group-hover:text-primary transition-colors">
                {title}
              </h3>
              <Badge variant="secondary" className={statusStyle.className}>
                {statusStyle.label}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">{client}</p>
          </div>

          {/* Stage */}
          <div className="text-sm">
            <span className="text-muted-foreground">Current Stage: </span>
            <span className="font-medium text-foreground">{stage}</span>
          </div>

          {/* Meta */}
          <div className="flex items-center gap-4 text-sm text-muted-foreground pt-2 border-t border-border">
            <div className="flex items-center gap-1.5">
              <MessageSquare className="h-4 w-4" />
              <span>{messages}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Paperclip className="h-4 w-4" />
              <span>{files}</span>
            </div>
            {feedback !== undefined && (
              <div className="flex items-center gap-1.5">
                <FileText className="h-4 w-4" />
                <span>{feedback}</span>
              </div>
            )}
            <div className="flex items-center gap-1.5 ml-auto">
              <Calendar className="h-4 w-4" />
              <span>{dueDate}</span>
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
};
