import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { TimelinePhase } from "@/types/project";

interface ProjectOverviewCardProps {
  description?: string | null;
  deliverables?: string[] | null;
  timeline?: TimelinePhase[] | null;
}

export function ProjectOverviewCard({ description, deliverables, timeline }: ProjectOverviewCardProps) {
  return (
    <>
      <Card className="p-6">
        <h3 className="font-semibold text-lg mb-4">Project Overview</h3>
        <div className="space-y-4 text-sm">
          <div>
            <h4 className="font-medium mb-2">Objective</h4>
            <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
              {description || 'Complete brand identity redesign including logo, color palette, typography system, and brand guidelines. The new identity should reflect modern tech aesthetics while maintaining approachability.'}
            </p>
          </div>
          <div>
            <h4 className="font-medium mb-2">Deliverables</h4>
            <ul className="list-disc list-inside text-muted-foreground space-y-1">
              {deliverables && deliverables.length > 0 ? (
                deliverables.map((item, index) => (
                  <li key={index}>{item}</li>
                ))
              ) : (
                <li className="text-sm italic">No deliverables specified yet</li>
              )}
            </ul>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="font-semibold text-lg mb-4">Project Timeline</h3>
        <div className="space-y-4">
          {timeline && Array.isArray(timeline) && timeline.length > 0 ? (
            timeline.map((phase, i) => (
              <div key={i} className="flex items-center gap-4">
                <div
                  className={`h-3 w-3 rounded-full ${
                    phase.status === "completed"
                      ? "bg-muted"
                      : phase.status === "active"
                      ? "bg-primary"
                      : "bg-muted-foreground/20"
                  }`}
                />
                <div className="flex-1">
                  <p className="font-medium text-sm">{phase.stage}</p>
                  <p className="text-xs text-muted-foreground">{phase.date}</p>
                </div>
                <Badge
                  variant="secondary"
                  className={
                    phase.status === "completed"
                      ? "bg-green-500/10 text-green-700 dark:text-green-400"
                      : phase.status === "active"
                      ? "bg-primary/10 text-primary"
                      : "bg-blue-500/10 text-blue-700 dark:text-blue-400"
                  }
                >
                  {phase.status}
                </Badge>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">No timeline available</p>
          )}
        </div>
      </Card>
    </>
  );
}
