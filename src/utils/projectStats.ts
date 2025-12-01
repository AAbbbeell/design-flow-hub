import { Project } from "@/hooks/useProjects";

export interface ProjectStats {
  activeProjects: number;
  pendingReviews: number;
  totalMessages: number;
  totalFiles: number;
}

export const calculateProjectStats = (projects: Project[] | undefined): ProjectStats => {
  if (!projects) {
    return {
      activeProjects: 0,
      pendingReviews: 0,
      totalMessages: 0,
      totalFiles: 0,
    };
  }

  return {
    activeProjects: projects.filter(p => p.status === 'active').length,
    pendingReviews: projects.filter(p => p.status === 'review').length,
    totalMessages: projects.reduce((sum, p) => sum + p.messages, 0),
    totalFiles: projects.reduce((sum, p) => sum + p.files, 0),
  };
};
