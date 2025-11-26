import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { MessageSquare, Paperclip, Calendar } from "lucide-react";
import { Link } from "react-router-dom";
import { ShareableLink } from "@/components/ShareableLink";
import { useUserRole } from "@/hooks/useUserRole";

interface ProjectCardProps {
  id: string;
  title: string;
  client: string;
  status: "active" | "review" | "completed";
  stage: string;
  messages: number;
  files: number;
  dueDate?: string;
  thumbnail?: string;
  accessToken?: string;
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
  dueDate,
  thumbnail,
  accessToken,
}: ProjectCardProps) => {
  const statusStyle = statusConfig[status];
  const { isAdmin } = useUserRole();
  const [currentToken, setCurrentToken] = useState(accessToken || '');

  return (
    <Card className="group overflow-hidden hover:shadow-medium transition-all duration-300 border-border">
      <Link to={`/project/${id}`}>
        {/* Thumbnail */}
        <div className="aspect-video bg-gradient-card relative overflow-hidden">
          {thumbnail ? (
            <img src={thumbnail} alt={title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-muted">
              <div className="text-4xl font-bold text-muted-foreground/20">
                {title.charAt(0).toUpperCase()}
              </div>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 cursor-pointer">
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
            {dueDate && (
              <div className="flex items-center gap-1.5 ml-auto">
                <Calendar className="h-4 w-4" />
                <span>{dueDate}</span>
              </div>
            )}
          </div>
        </div>
      </Link>

      {/* Share Link Button - Only for admins */}
      {isAdmin && currentToken && (
        <div className="px-5 pb-4" onClick={(e) => e.stopPropagation()}>
          <ShareableLink 
            projectId={id} 
            accessToken={currentToken}
            onTokenRegenerated={setCurrentToken}
          />
        </div>
      )}
    </Card>
  );
};