import { Sidebar } from "@/components/Sidebar";
import { ProjectCard } from "@/components/ProjectCard";
import { Button } from "@/components/ui/button";
import { Plus, Search, Menu, FileText, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { useState, useRef } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

const Projects = () => {
  const [open, setOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [clientName, setClientName] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [sharePassword, setSharePassword] = useState("");
  const [contractFile, setContractFile] = useState<File | null>(null);
  const [uploadingContract, setUploadingContract] = useState(false);
  const contractInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: projects, isLoading } = useQuery({
    queryKey: ['all-projects'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('projects')
        .select(`
          *,
          messages:messages(count),
          files:files(count)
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
          dueDate: project.due_date ? format(new Date(project.due_date), 'MMM dd, yyyy') : 'No due date',
        };
      }) || [];
    },
  });

  const createProjectMutation = useMutation({
    mutationFn: async () => {
      let contractUrl = null;
      
      // Upload contract file if provided
      if (contractFile) {
        setUploadingContract(true);
        const sanitizedName = contractFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const fileName = `contracts/${sanitizedName}`;
        
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('project-files')
          .upload(fileName, contractFile);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('project-files')
          .getPublicUrl(fileName);
        
        contractUrl = publicUrl;
        setUploadingContract(false);
      }
      
      const { error } = await supabase
        .from('projects')
        .insert({
          title,
          client_name: clientName,
          description,
          due_date: dueDate || null,
          client_id: user?.id,
          status: 'active',
          share_password: sharePassword,
          contract_url: contractUrl
        });
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Project created",
        description: "Your new project has been created successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['all-projects'] });
      setOpen(false);
      setTitle("");
      setClientName("");
      setDescription("");
      setDueDate("");
      setSharePassword("");
      setContractFile(null);
      setUploadingContract(false);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast({
        title: "Error",
        description: "Project title is required",
        variant: "destructive",
      });
      return;
    }
    createProjectMutation.mutate();
  };

  return (
    <div className="flex min-h-screen">
      <Sidebar mobileOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />

      <main className="flex-1 lg:ml-64">
        {/* Header */}
        <header className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border">
          <div className="px-4 sm:px-8 py-6">
            {/* Mobile header */}
            <div className="flex items-center justify-between gap-4 mb-4 lg:hidden">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="p-2 hover:bg-secondary rounded-lg"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              
              <h1 className="text-xl font-bold">Projects</h1>
              
              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="bg-gradient-hero hover:opacity-90">
                    <Plus className="h-4 w-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create New Project</DialogTitle>
                    <DialogDescription>
                      Fill in the details to create a new project
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="title">Project Title *</Label>
                      <Input
                        id="title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Enter project title"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="clientName">Client Name</Label>
                      <Input
                        id="clientName"
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="Enter client name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Enter project description"
                        rows={3}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="dueDate">Due Date</Label>
                      <Input
                        id="dueDate"
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="sharePassword">Share Link Password</Label>
                      <Input
                        id="sharePassword"
                        type="text"
                        value={sharePassword}
                        onChange={(e) => setSharePassword(e.target.value)}
                        placeholder="Enter password for share link"
                      />
                      <p className="text-xs text-muted-foreground">
                        Clients will need this password to access the project via share link
                      </p>
                    </div>                    <div className="space-y-2">
                      <Label htmlFor="contract-mobile">Contract Document (Optional)</Label>
                      <div className="flex items-center gap-2">
                        <input
                          ref={contractInputRef}
                          type="file"
                          id="contract-mobile"
                          accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                          onChange={(e) => setContractFile(e.target.files?.[0] || null)}
                          className="hidden"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => contractInputRef.current?.click()}
                          className="flex-1"
                        >
                          <FileText className="h-4 w-4 mr-2" />
                          {contractFile ? "Change Contract" : "Upload Contract"}
                        </Button>
                        {contractFile && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setContractFile(null)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                      {contractFile && (
                        <p className="text-xs text-muted-foreground">
                          Selected: {contractFile.name}
                        </p>
                      )}
                    </div>                    <Button type="submit" className="w-full" disabled={createProjectMutation.isPending}>
                      {createProjectMutation.isPending ? "Creating..." : "Create Project"}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
            
            <p className="text-sm text-muted-foreground text-center lg:hidden">
              Browse and manage all projects in one place
            </p>
            
            {/* Desktop header */}
            <div className="hidden lg:flex items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold mb-1">Projects</h1>
                <p className="text-muted-foreground">
                  Browse and manage all projects in one place
                </p>
              </div>
              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-gradient-hero hover:opacity-90">
                    <Plus className="h-4 w-4 mr-2" />
                    New Project
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create New Project</DialogTitle>
                    <DialogDescription>
                      Fill in the details to create a new project
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="title">Project Title *</Label>
                      <Input
                        id="title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Enter project title"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="clientName">Client Name</Label>
                      <Input
                        id="clientName"
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="Enter client name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Enter project description"
                        rows={3}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="dueDate">Due Date</Label>
                      <Input
                        id="dueDate"
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="sharePassword">Share Link Password</Label>
                      <Input
                        id="sharePassword"
                        type="text"
                        value={sharePassword}
                        onChange={(e) => setSharePassword(e.target.value)}
                        placeholder="Enter password for share link"
                      />
                      <p className="text-xs text-muted-foreground">
                        Clients will need this password to access the project via share link
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="contract-desktop">Contract Document (Optional)</Label>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => contractInputRef.current?.click()}
                          className="flex-1"
                        >
                          <FileText className="h-4 w-4 mr-2" />
                          {contractFile ? "Change Contract" : "Upload Contract"}
                        </Button>
                        {contractFile && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setContractFile(null)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                      {contractFile && (
                        <p className="text-xs text-muted-foreground">
                          Selected: {contractFile.name}
                        </p>
                      )}
                    </div>
                    <Button type="submit" className="w-full" disabled={createProjectMutation.isPending}>
                      {createProjectMutation.isPending ? "Creating..." : "Create Project"}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="p-4 sm:p-8 space-y-8">
          {/* Search & Filter */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1 sm:max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search projects..." className="pl-9" />
            </div>
          </div>

          {/* Projects Grid */}
          <div>
            <h2 className="text-lg sm:text-xl font-semibold mb-4">All Projects</h2>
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

export default Projects;