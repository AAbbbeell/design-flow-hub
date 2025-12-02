import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useTimeline } from "@/hooks/use-project-management";
import { useEffect } from "react";
import type { TimelinePhase } from "@/types/project";

interface TimelineEditorProps {
  projectId: string;
  initialTimeline?: TimelinePhase[];
  onTimelineUpdate?: (timeline: TimelinePhase[]) => void;
}

export function TimelineEditor({ projectId, initialTimeline, onTimelineUpdate }: TimelineEditorProps) {
  const {
    timeline,
    setTimeline,
    editingIndex,
    draft,
    setDraft,
    startEdit,
    saveEdit,
    cancelEdit,
    addPhase,
    deletePhase,
  } = useTimeline({ projectId, initialTimeline: initialTimeline || [], onUpdate: onTimelineUpdate });

  // Update timeline when initialTimeline changes
  useEffect(() => {
    if (initialTimeline) {
      setTimeline(initialTimeline);
    }
  }, [initialTimeline]);

  if (timeline.length === 0) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">No timeline phases yet.</p>
        <Button size="sm" onClick={addPhase}>Add Phase</Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {timeline.map((phase, i) => (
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

          {editingIndex === i && draft ? (
            <div className="flex-1 flex flex-col gap-2">
              <Input
                value={draft.stage}
                onChange={(e) => setDraft({ ...draft, stage: e.target.value })}
                placeholder="Phase name"
              />
              <div className="flex gap-2">
                <select
                  className="rounded border border-border px-2 py-1 bg-background"
                  value={draft.status}
                  onChange={(e) => setDraft({ ...draft, status: e.target.value as TimelinePhase['status'] })}
                >
                  <option value="completed">completed</option>
                  <option value="active">active</option>
                  <option value="upcoming">upcoming</option>
                </select>
                <Input
                  className="flex-1"
                  value={draft.date}
                  onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                  placeholder="Date range"
                />
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={saveEdit}>Save</Button>
                <Button size="sm" variant="outline" onClick={cancelEdit}>Cancel</Button>
                <Button size="sm" variant="ghost" onClick={() => deletePhase(i)}>Delete</Button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex-1">
                <p className="font-medium text-sm">{phase.stage}</p>
                <p className="text-xs text-muted-foreground">{phase.date}</p>
              </div>
              <div className="flex items-center gap-3">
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
                <Button size="sm" variant="outline" onClick={() => startEdit(i)}>Edit</Button>
              </div>
            </>
          )}
        </div>
      ))}

      <div>
        <Button size="sm" onClick={addPhase}>Add Phase</Button>
      </div>
    </div>
  );
}
