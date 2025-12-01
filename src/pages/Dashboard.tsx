import { Sidebar } from "@/components/Sidebar";
import { ProjectCard } from "@/components/ProjectCard";
import { EmptyState } from "@/components/EmptyState";
import { StatCard } from "@/components/StatCard";
import { PageHeader } from "@/components/PageHeader";
import { Search, LogOut, FolderOpen } from "lucide-react";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { useProjects } from "@/hooks/useProjects";
import { calculateProjectStats } from "@/utils/projectStats";

const Dashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      toast({
        title: "Logged out successfully",
        description: "You have been signed out of your account.",
      });
      navigate('/login');
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to log out. Please try again.",
        variant: "destructive",
      });
    }
  };

  const { projects, isLoading } = useProjects();
  const stats = calculateProjectStats(projects);

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      
      <main className="flex-1 ml-64">
        <PageHeader
          title="Dashboard"
          description="Manage your design projects and client communications"
          action={{
            label: "Logout",
            icon: <LogOut className="h-4 w-4" />,
            onClick: handleLogout,
            variant: "outline",
          }}
        />

        {/* Content */}
        <div className="p-8 space-y-8">
          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <StatCard
              label="Active Projects"
              value={stats.activeProjects}
              description={stats.activeProjects === 1 ? '1 project' : `${stats.activeProjects} projects`}
            />
            <StatCard
              label="Pending Reviews"
              value={stats.pendingReviews}
              description={stats.pendingReviews === 1 ? '1 project' : `${stats.pendingReviews} projects`}
            />
            <StatCard
              label="Messages"
              value={stats.totalMessages}
              description="Total across all projects"
            />
            <StatCard
              label="Deliverables"
              value={stats.totalFiles}
              description="Files uploaded"
            />
          </div>

          {/* Search & Filter */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search projects..."
                className="pl-9"
              />
            </div>
          </div>

          {/* Projects Grid */}
          <div>
            <h2 className="text-xl font-semibold mb-4">Active Projects</h2>
            {isLoading ? (
              <div className="text-muted-foreground">Loading projects...</div>
            ) : projects && projects.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {projects.map((project) => (
                  <ProjectCard key={project.id} {...project} />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={FolderOpen}
                title="No projects yet"
                description="Get started by creating your first project"
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
