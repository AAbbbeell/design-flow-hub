import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDeliverables } from "@/hooks/use-project-management";

interface DeliverablesCardProps {
  projectId: string;
  initialDeliverables?: string[];
}

export function DeliverablesCard({ projectId, initialDeliverables }: DeliverablesCardProps) {
  const {
    deliverables,
    newDeliverable,
    setNewDeliverable,
    isEditing,
    setIsEditing,
    addDeliverable,
    removeDeliverable,
  } = useDeliverables({ projectId, initialDeliverables });

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h4 className="font-medium">Deliverables</h4>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setIsEditing(!isEditing)}
        >
          {isEditing ? "Done" : "Edit"}
        </Button>
      </div>

      {isEditing ? (
        <div className="space-y-3">
          <ul className="space-y-2">
            {deliverables.map((item, index) => (
              <li key={index} className="flex items-center gap-2">
                <span className="flex-1 text-sm text-muted-foreground">• {item}</span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => removeDeliverable(index)}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>

          <div className="flex gap-2">
            <Input
              placeholder="Add new deliverable..."
              value={newDeliverable}
              onChange={(e) => setNewDeliverable(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && newDeliverable.trim()) {
                  e.preventDefault();
                  addDeliverable();
                }
              }}
            />
            <Button size="sm" onClick={addDeliverable}>
              Add
            </Button>
          </div>
        </div>
      ) : (
        <ul className="list-disc list-inside text-muted-foreground space-y-1">
          {deliverables.length > 0 ? (
            deliverables.map((item, index) => (
              <li key={index}>{item}</li>
            ))
          ) : (
            <li className="text-sm text-muted-foreground italic">No deliverables set yet</li>
          )}
        </ul>
      )}
    </Card>
  );
}
