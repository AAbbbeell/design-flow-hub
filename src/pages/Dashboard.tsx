import { Sidebar } from "@/components/Sidebar";
import { ProjectCard } from "@/components/ProjectCard";
import { Search, LogOut, Menu } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

const Dashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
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

  const { data: projects, isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('projects')
        .select(`
          *,
          messages:messages(count),
          files:files(count),
          feedback:feedback(count)
        `)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      return data?.map(project => {
        // Extract active stage from timeline
        let currentStage = 'No active stage';
        if (project.timeline && Array.isArray(project.timeline)) {
          const activePhase = (project.timeline as any[]).find((phase: any) => phase.status === 'active');
          if (activePhase?.stage) {
            currentStage = activePhase.stage;
          }
        }
        
        return {
          id: project.id,
          title: project.title,
          client: project.client_name || 'Unknown Client',
          status: project.status as "active" | "review" | "completed",
          stage: currentStage,
          messages: project.messages?.[0]?.count || 0,
          files: project.files?.[0]?.count || 0,
          feedback: project.feedback?.[0]?.count || 0,
          dueDate: project.due_date ? format(new Date(project.due_date), 'MMM dd, yyyy') : 'No due date',
        };
      }) || [];
    },
  });

  // Calculate stats from real data
  const stats = {
    activeProjects: projects?.filter(p => p.status === 'active').length || 0,
    pendingReviews: projects?.filter(p => p.status === 'review').length || 0,
    totalMessages: projects?.reduce((sum, p) => sum + p.messages, 0) || 0,
    totalFiles: projects?.reduce((sum, p) => sum + p.files, 0) || 0,
    totalFeedback: projects?.reduce((sum, p) => sum + (p.feedback || 0), 0) || 0,
  };

  return (
    <div className="flex min-h-screen">
      <Sidebar mobileOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
      
      <main className="flex-1 lg:ml-64">
        {/* Header */}
        <header className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border">
          <div className="px-4 sm:px-8 py-6">
            <div className="flex items-center justify-between gap-4 lg:hidden">
              {/* Mobile menu button */}
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="p-2 hover:bg-secondary rounded-lg"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              
              <h1 className="text-xl font-bold">Dashboard</h1>
              
              <Button
                onClick={handleLogout}
                variant="outline"
                size="sm"
                className="gap-2 shrink-0"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
            
            <p className="text-sm text-muted-foreground mt-2 lg:hidden text-center">
              Manage your design projects and client communications
            </p>
            
            <div className="hidden lg:flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold mb-1">Dashboard</h1>
                <p className="text-sm sm:text-base text-muted-foreground">
                  Manage your design projects and client communications
                </p>
              </div>
              <Button
                onClick={handleLogout}
                variant="outline"
                size="default"
                className="gap-2 w-full sm:w-auto"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </Button>
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="p-4 sm:p-8 space-y-8">
          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-gradient-card p-6 rounded-xl border border-border shadow-soft">
              <p className="text-sm text-muted-foreground mb-1">Active Projects</p>
              <p className="text-3xl font-bold mb-1">{stats.activeProjects}</p>
              <p className="text-xs text-muted-foreground">
                {stats.activeProjects === 1 ? '1 project' : `${stats.activeProjects} projects`}
              </p>
            </div>
            <div className="bg-gradient-card p-6 rounded-xl border border-border shadow-soft">
              <p className="text-sm text-muted-foreground mb-1">Feedback</p>
              <p className="text-3xl font-bold mb-1">{stats.totalFeedback}</p>
              <p className="text-xs text-muted-foreground">
                {stats.totalFeedback === 1 ? '1 submission' : `${stats.totalFeedback} submissions`}
              </p>
            </div>
            <div className="bg-gradient-card p-6 rounded-xl border border-border shadow-soft">
              <p className="text-sm text-muted-foreground mb-1">Messages</p>
              <p className="text-3xl font-bold mb-1">{stats.totalMessages}</p>
              <p className="text-xs text-muted-foreground">Total across all projects</p>
            </div>
            <div className="bg-gradient-card p-6 rounded-xl border border-border shadow-soft">
              <p className="text-sm text-muted-foreground mb-1">Deliverables</p>
              <p className="text-3xl font-bold mb-1">{stats.totalFiles}</p>
              <p className="text-xs text-muted-foreground">Files uploaded</p>
            </div>
          </div>

          {/* Search & Filter */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1 sm:max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search projects..."
                className="pl-9"
              />
            </div>
          </div>

          {/* Projects Grid */}
          <div>
            <h2 className="text-lg sm:text-xl font-semibold mb-4">Active Projects</h2>
            {isLoading ? (
              <div className="text-muted-foreground">Loading projects...</div>
            ) : projects && projects.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
                {projects.map((project) => (
                  <ProjectCard key={project.id} {...project} />
                ))}
              </div>
            ) : (
              <div className="text-muted-foreground">No projects found</div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
