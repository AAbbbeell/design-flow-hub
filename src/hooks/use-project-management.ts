import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { TimelinePhase } from "@/types/project";

interface UseDeliverablesOptions {
  projectId: string;
  initialDeliverables?: string[];
}

/**
 * Hook to manage project deliverables
 */
export function useDeliverables({ projectId, initialDeliverables = [] }: UseDeliverablesOptions) {
  const { toast } = useToast();
  const [deliverables, setDeliverables] = useState<string[]>(initialDeliverables);
  const [newDeliverable, setNewDeliverable] = useState("");
  const [isEditing, setIsEditing] = useState(false);

  const saveDeliverables = async (updated: string[]) => {
    const { error } = await supabase
      .from('projects')
      .update({ deliverables: updated as any })
      .eq('id', projectId);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to save deliverables",
        variant: "destructive",
      });
      return false;
    }
    return true;
  };

  const addDeliverable = async () => {
    if (!newDeliverable.trim()) return;

    const updated = [...deliverables, newDeliverable.trim()];
    const success = await saveDeliverables(updated);

    if (success) {
      setDeliverables(updated);
      setNewDeliverable("");
      toast({
        title: "Added",
        description: "Deliverable added successfully",
      });
    }
  };

  const removeDeliverable = async (index: number) => {
    const updated = deliverables.filter((_, i) => i !== index);
    const success = await saveDeliverables(updated);

    if (success) {
      setDeliverables(updated);
      toast({
        title: "Removed",
        description: "Deliverable removed successfully",
      });
    }
  };

  return {
    deliverables,
    setDeliverables,
    newDeliverable,
    setNewDeliverable,
    isEditing,
    setIsEditing,
    addDeliverable,
    removeDeliverable,
  };
}

interface UseTimelineOptions {
  projectId: string;
  initialTimeline?: TimelinePhase[];
  onUpdate?: (timeline: TimelinePhase[]) => void;
}

/**
 * Hook to manage project timeline
 */
export function useTimeline({ projectId, initialTimeline = [], onUpdate }: UseTimelineOptions) {
  const { toast } = useToast();
  const [timeline, setTimeline] = useState<TimelinePhase[]>(initialTimeline);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [draft, setDraft] = useState<TimelinePhase | null>(null);

  const saveTimeline = async (newTimeline: TimelinePhase[]) => {
    const { error } = await supabase
      .from('projects')
      .update({ timeline: newTimeline as any })
      .eq('id', projectId);

    if (error) {
      console.error('Error saving timeline:', error);
      toast({ title: "Error saving timeline", variant: "destructive" });
      return false;
    }
    return true;
  };

  const startEdit = (index: number) => {
    setEditingIndex(index);
    setDraft({ ...timeline[index] });
  };

  const saveEdit = async () => {
    if (editingIndex === null || !draft) return;
    
    const next = [...timeline];
    next[editingIndex] = draft;
    const success = await saveTimeline(next);
    
    if (success) {
      setTimeline(next);
      setEditingIndex(null);
      setDraft(null);
      onUpdate?.(next);
      toast({ title: "Timeline updated" });
    }
  };

  const cancelEdit = () => {
    setEditingIndex(null);
    setDraft(null);
  };

  const addPhase = async () => {
    const next = [...timeline, { stage: "New Phase", status: "upcoming" as const, date: "TBD" }];
    const success = await saveTimeline(next);
    
    if (success) {
      setTimeline(next);
      setEditingIndex(next.length - 1);
      setDraft({ ...next[next.length - 1] });
      onUpdate?.(next);
    }
  };

  const deletePhase = async (index: number) => {
    const next = timeline.filter((_, idx) => idx !== index);
    const success = await saveTimeline(next);
    
    if (success) {
      setTimeline(next);
      setEditingIndex(null);
      setDraft(null);
      onUpdate?.(next);
      toast({ title: "Phase deleted" });
    }
  };

  return {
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
  };
}
