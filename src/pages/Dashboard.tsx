import { Sidebar } from "@/components/Sidebar";
import { ProjectCard } from "@/components/ProjectCard";
import { Button } from "@/components/ui/button";
import { Plus, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

const mockProjects = [
  {
    id: "1",
    title: "Brand Identity Redesign",
    client: "TechStart Inc.",
    status: "active" as const,
    stage: "Concept Development",
    messages: 12,
    files: 8,
    dueDate: "Dec 15, 2025",
  },
  {
    id: "2",
    title: "Website UI/UX Design",
    client: "GreenLeaf Solutions",
    status: "review" as const,
    stage: "Design Review",
    messages: 8,
    files: 15,
    dueDate: "Dec 20, 2025",
  },
  {
    id: "3",
    title: "Mobile App Design",
    client: "FinFlow Corp",
    status: "active" as const,
    stage: "Wireframing",
    messages: 5,
    files: 3,
    dueDate: "Jan 10, 2026",
  },
  {
    id: "4",
    title: "Marketing Materials",
    client: "Urban Lifestyle Co.",
    status: "completed" as const,
    stage: "Final Delivery",
    messages: 23,
    files: 42,
    dueDate: "Nov 28, 2025",
  },
];

const Dashboard = () => {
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
              <Button className="bg-gradient-hero hover:opacity-90">
                <Plus className="h-4 w-4 mr-2" />
                New Project
              </Button>
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="p-8 space-y-8">
          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[
              { label: "Active Projects", value: "6", trend: "+2 this week" },
              { label: "Pending Reviews", value: "3", trend: "2 urgent" },
              { label: "Messages", value: "24", trend: "8 unread" },
              { label: "Deliverables", value: "12", trend: "4 due soon" },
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
              />
            </div>
          </div>

          {/* Projects Grid */}
          <div>
            <h2 className="text-xl font-semibold mb-4">Active Projects</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {mockProjects.map((project) => (
                <ProjectCard key={project.id} {...project} />
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
