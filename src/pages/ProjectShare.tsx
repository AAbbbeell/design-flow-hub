import { MessageThread } from "@/components/MessageThread";
import { ProjectOverviewCard } from "@/components/ProjectOverviewCard";
import { FilesTabContent } from "@/components/FilesTabContent";
import { FeedbackTabContent } from "@/components/FeedbackTabContent";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LogOut } from "lucide-react";
import { useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useProjectMessages } from "@/hooks/use-project-messages";
import { useUnreadMessages } from "@/hooks/use-unread-messages";
import type { Project, TimelinePhase } from "@/types/project";

const ProjectShare = () => {
  const params = useParams();
  const projectId = params.id ?? "1";
  const { toast } = useToast();

  // Password protection state
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [password, setPassword] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [projectPassword, setProjectPassword] = useState<string>("");

  // Project state
  const [project, setProject] = useState<Project | null>(null);
  const [projectNotFound, setProjectNotFound] = useState(false);
  const [currentStage, setCurrentStage] = useState<string>("");

  // Check for existing session on mount
  useEffect(() => {
    const storageKey = `project_auth_${projectId}`;
    const authData = sessionStorage.getItem(storageKey);
    
    if (authData) {
      try {
        const { timestamp } = JSON.parse(authData);
        const now = Date.now();
        const thirtyMinutes = 30 * 60 * 1000; // 30 minutes in milliseconds
        
        // Check if session is still valid (within 30 minutes)
        if (now - timestamp < thirtyMinutes) {
          setIsUnlocked(true);
        } else {
          // Session expired, clear it
          sessionStorage.removeItem(storageKey);
        }
      } catch (err) {
        console.error('Error parsing auth data:', err);
        sessionStorage.removeItem(storageKey);
      }
    }
    
    fetchProjectPassword();
  }, [projectId]);

  // Load project when unlocked
  useEffect(() => {
    if (isUnlocked) {
      loadProject();
    }
  }, [isUnlocked, projectId]);

  async function fetchProjectPassword() {
    try {
      console.log('Fetching password for project ID:', projectId);
      const { data, error } = await supabase
        .from('projects')
        .select('share_password')
        .eq('id', projectId)
        .maybeSingle();

      console.log('Database response:', { data, error });

      if (error) {
        console.error('Error fetching project password:', error);
        toast({
          title: "Database Error",
          description: `Failed to fetch project password: ${error.message}`,
          variant: "destructive",
        });
        return;
      }

      if (!data) {
        console.error('No project found with ID:', projectId);
        toast({
          title: "Project Not Found",
          description: "Could not find this project in the database.",
          variant: "destructive",
        });
        return;
      }

      // Set the password from database
      if (data?.share_password) {
        setProjectPassword(data.share_password);
        console.log('Fetched password from database:', data.share_password);
      } else {
        console.log('No password set for this project (field is null/empty)');
        setProjectPassword('');
        // If no password is set, grant access immediately
        setIsUnlocked(true);
      }
    } catch (err) {
      console.error('Error fetching project password:', err);
      toast({
        title: "Error",
        description: "An unexpected error occurred while fetching the password.",
        variant: "destructive",
      });
    }
  }

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsChecking(true);

    console.log('Entered password:', password);
    console.log('Expected password:', projectPassword);
    console.log('Password match:', password === projectPassword);
    console.log('Password types:', typeof password, typeof projectPassword);

    // Trim whitespace from both passwords before comparing
    const trimmedPassword = password.trim();
    const trimmedProjectPassword = projectPassword.trim();

    // Allow access if no password is set OR if password matches
    if (!trimmedProjectPassword || trimmedProjectPassword === '') {
      // No password set, grant access
      const storageKey = `project_auth_${projectId}`;
      const authData = {
        timestamp: Date.now()
      };
      sessionStorage.setItem(storageKey, JSON.stringify(authData));
      
      setIsUnlocked(true);
      toast({
        title: "Access Granted",
        description: "You can now view the project.",
      });
    } else if (trimmedPassword === trimmedProjectPassword) {
      // Password matches, grant access
      const storageKey = `project_auth_${projectId}`;
      const authData = {
        timestamp: Date.now()
      };
      sessionStorage.setItem(storageKey, JSON.stringify(authData));
      
      setIsUnlocked(true);
      toast({
        title: "Access Granted",
        description: "You can now view the project.",
      });
    } else {
      toast({
        title: "Access Denied",
        description: "Incorrect password. Please try again.",
        variant: "destructive",
      });
    }
    
    setIsChecking(false);
  }

  function handleLock() {
    // Clear sessionStorage on lock
    const storageKey = `project_auth_${projectId}`;
    sessionStorage.removeItem(storageKey);
    
    setIsUnlocked(false);
    setPassword("");
    setProject(null);
    toast({
      title: "Locked",
      description: "Project has been locked.",
    });
  }

  async function loadProject() {
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('id', projectId)
        .maybeSingle();

      if (error) {
        console.error('Error loading project:', error);
        toast({
          title: "Error",
          description: `Failed to load project: ${error.message}`,
          variant: "destructive",
        });
        return;
      }
      
      if (!data) {
        toast({
          title: "Not Found",
          description: "This project doesn't exist or you don't have access to it.",
          variant: "destructive",
        });
        setProjectNotFound(true);
        return;
      }
      
      setProject(data as unknown as Project);
      if (data?.timeline && Array.isArray(data.timeline)) {
        const activePhase = (data.timeline as unknown as TimelinePhase[]).find((phase) => phase.status === 'active');
        setCurrentStage(activePhase?.stage || 'No active stage');
      }
    } catch (err: any) {
      console.error('Unexpected error loading project:', err);
      toast({
        title: "Error",
        description: `Unexpected error: ${err.message || 'Failed to load project'}`,
        variant: "destructive",
      });
    }
  }

  // Use hooks for data fetching
  const { data: messagesData = [], refetch: refetchMessages } = useProjectMessages(projectId, project, isUnlocked);
  const { unreadCount, markAsRead } = useUnreadMessages({
    messages: messagesData,
    projectId,
    storageKey: `lastViewed_share_${projectId}_messages`,
  });

  // Password Entry Screen
  if (!isUnlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
        <Card className="w-full max-w-md p-4 sm:p-6">
          <div className="text-center mb-6">
            <h1 className="text-xl sm:text-2xl font-bold mb-2">Project Access</h1>
            <p className="text-sm text-muted-foreground">
              Enter the password to view this project
            </p>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoFocus
              />
            </div>

            <Button 
              type="submit" 
              className="w-full bg-gradient-hero hover:opacity-90"
              disabled={isChecking}
            >
              {isChecking ? "Checking..." : "Unlock Project"}
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  // Main Project View (when unlocked)
  if (projectNotFound) {
    return (
      <main className="max-w-4xl mx-auto p-4 sm:p-8">
        <div className="text-center py-12 space-y-4">
          <h2 className="text-xl sm:text-2xl font-bold">Project Not Found</h2>
          <p className="text-muted-foreground">This project doesn't exist or you don't have access to it.</p>
          <Button onClick={() => window.location.reload()} variant="outline">
            Try Again
          </Button>
        </div>
      </main>
    );
  }

  if (!project) {
    return (
      <main className="max-w-4xl mx-auto p-4 sm:p-8">
        <div className="text-center py-12">
          <p className="text-muted-foreground">Loading project...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-4xl mx-auto p-4 sm:p-8">
      <header className="mb-6">
        <div className="flex flex-col gap-4 mb-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <h1 className="text-xl sm:text-2xl font-bold">{project.title}</h1>
              <Badge className="bg-primary/10 text-primary">{project.status}</Badge>
              <Badge variant="secondary" className="bg-primary/10 text-primary">Shared Project</Badge>
            </div>
            
            <Button size="sm" variant="outline" onClick={handleLock} className="shrink-0">
              <LogOut className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Lock</span>
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <div>
              <span className="text-muted-foreground">Client: </span>
              <span className="font-medium">{project.client_name || 'N/A'}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Stage: </span>
              <span className="font-medium">{currentStage}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Due: </span>
              <span className="font-medium">
                {project.due_date ? format(new Date(project.due_date), 'MMM dd, yyyy') : 'No due date'}
              </span>
            </div>
          </div>
        </div>
      </header>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="bg-muted w-full sm:w-auto overflow-x-auto flex">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="messages" onClick={markAsRead}>
            Messages
            {unreadCount > 0 && (
              <Badge variant="secondary" className="ml-2 bg-primary/10 text-primary">
                {unreadCount}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="feedback">Feedback</TabsTrigger>
          <TabsTrigger value="files">Files</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <ProjectOverviewCard 
            description={project.description}
            deliverables={project.deliverables}
            timeline={project.timeline}
          />
        </TabsContent>

        <TabsContent value="messages" className="space-y-6">
          <MessageThread 
            messages={messagesData} 
            projectId={projectId} 
            onMessageSent={() => refetchMessages()}
            forceClientMode={true}
          />
        </TabsContent>

        <TabsContent value="feedback" className="space-y-4">
          <FeedbackTabContent 
            projectId={projectId}
            currentStage={currentStage}
            isAdmin={false}
          />
        </TabsContent>

        <TabsContent value="files">
          <FilesTabContent projectId={projectId} canUpload={false} />
        </TabsContent>
      </Tabs>
    </main>
  );
};

export default ProjectShare;