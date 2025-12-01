import { CheckCircle2, Circle, Clock } from "lucide-react";

export const projectStatusConfig = {
  active: { 
    label: "Active", 
    className: "bg-primary/10 text-primary hover:bg-primary/20" 
  },
  review: { 
    label: "In Review", 
    className: "bg-accent/10 text-accent hover:bg-accent/20" 
  },
  completed: { 
    label: "Completed", 
    className: "bg-muted text-muted-foreground" 
  },
};

export const feedbackStatusConfig = {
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

export const categoryConfig = {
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

export const priorityConfig = {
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
