import { useState, useEffect } from "react";
import { Sidebar } from "@/components/Sidebar";
import { ProjectCard } from "@/components/ProjectCard";
import { Button } from "@/components/ui/button";
import { Plus, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";
import { useToast } from "@/hooks/use-toast";

const Dashboard = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { isAdmin } = useUserRole();
  const { toast } = useToast();

  useEffect(() => {
    fetchProjects();
  }, [user, isAdmin]);

  const fetchProjects = async () => {
    if (!user) return;

    try {
      let query = supabase
        .from('projects')
        .select(`
          *,
          profiles:client_id (full_name, email),
          messages (count),
          files (count)
        `)
        .order('created_at', { ascending: false });

      if (!isAdmin) {
        query = query.eq('client_id', user.id);
      }

      const { data, error } = await query;

      if (error) throw error;

      // Ensure all projects have access_token
      const projectsWithTokens = (data || []).map(project => ({
        ...project,
        access_token: project.access_token || 'generating...'
      }));

      setProjects(projectsWithTokens);
    } catch (error: any) {
      toast({
        title: 'Error loading projects',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const filteredProjects = projects.filter((project) =>
    searchQuery === "" ||
    project.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    project.profiles?.full_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeProjects = projects.filter(p => p.status === 'active').length;
  const reviewProjects = projects.filter(p => p.status === 'review').length;
  const totalMessages = projects.reduce((acc, p) => acc + (p.messages?.[0]?.count || 0), 0);
  const totalFiles = projects.reduce((acc, p) => acc + (p.files?.[0]?.count || 0), 0);

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      
      <main className="flex-1 ml-64">
        {/* Header */}
        <header className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border">
          <div className="px-8 py-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold mb-1">Dashboard</h1>
                <p className="text-muted-foreground">
                  Manage your design projects and client communications
                </p>
              </div>
              {isAdmin && (
                <Button className="bg-gradient-hero hover:opacity-90">
                  <Plus className="h-4 w-4 mr-2" />
                  New Project
                </Button>
              )}
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="p-8 space-y-8">
          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[
              { label: "Active Projects", value: activeProjects.toString(), trend: "In progress" },
              { label: "Pending Reviews", value: reviewProjects.toString(), trend: "Awaiting feedback" },
              { label: "Messages", value: totalMessages.toString(), trend: "Total communications" },
              { label: "Files", value: totalFiles.toString(), trend: "Total deliverables" },
            ].map((stat, i) => (
              <div
                key={i}
                className="bg-gradient-card p-6 rounded-xl border border-border shadow-soft"
              >
                <p className="text-sm text-muted-foreground mb-1">{stat.label}</p>
                <p className="text-3xl font-bold mb-1">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.trend}</p>
              </div>
            ))}
          </div>

          {/* Search & Filter */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search projects..."
                className="pl-9"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {/* Projects Grid */}
          <div>
            <h2 className="text-xl font-semibold mb-4">
              {isAdmin ? 'All Projects' : 'Your Projects'}
            </h2>
            {loading ? (
              <div className="text-center py-12 text-muted-foreground">
                Loading projects...
              </div>
            ) : filteredProjects.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProjects.map((project) => (
                  <ProjectCard
                    key={project.id}
                    id={project.id}
                    title={project.title}
                    client={project.profiles?.full_name || project.profiles?.email || 'Unknown'}
                    status={project.status}
                    stage={project.stage}
                    messages={project.messages?.[0]?.count || 0}
                    files={project.files?.[0]?.count || 0}
                    dueDate={project.due_date ? new Date(project.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : undefined}
                    accessToken={project.access_token}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                {searchQuery ? 'No projects found matching your search.' : 'No projects yet.'}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
