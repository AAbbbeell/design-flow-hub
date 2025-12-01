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

const mockFeedback = [
  {
    id: "1",
    content: "The logo needs to be more modern and minimalist.",
    status: "implemented" as const,
    timestamp: "3 days ago",
    stage: "Concept Phase",
  },
];

const mockFiles = [
  { name: "Brand_Concept_v2.pdf", size: "2.4 MB", date: "Dec 5, 2025" },
];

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
<<<<<<< HEAD
=======
  
  // Feedback form state
  const [feedbackContent, setFeedbackContent] = useState("");
  const [feedbackCategory, setFeedbackCategory] = useState("general");
  const [feedbackPriority, setFeedbackPriority] = useState("medium");
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
>>>>>>> a145a5fb83ae41e1800e17f43c53131ec1144e6c

  // Fetch project password on mount
  useEffect(() => {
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

    if (trimmedPassword === trimmedProjectPassword && trimmedProjectPassword !== '') {
      setIsUnlocked(true);
      toast({
        title: "Access Granted",
        description: "You can now view the project.",
      });
    } else {
      toast({
        title: "Access Denied",
        description: projectPassword === '' 
          ? "No password is set for this project. Contact the administrator."
          : "Incorrect password. Please try again.",
        variant: "destructive",
      });
    }
    
    setIsChecking(false);
  }

  function handleLock() {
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

<<<<<<< HEAD
  // Use hooks for data fetching
  const { data: messagesData = [], refetch: refetchMessages } = useProjectMessages(projectId, project, isUnlocked);
  const { unreadCount, markAsRead } = useUnreadMessages({
    messages: messagesData,
    projectId,
    storageKey: `lastViewed_share_${projectId}_messages`,
  });

=======
  // Fetch messages with enriched data
  const { data: messagesData = [], refetch: refetchMessages } = useQuery({
    queryKey: ['share-messages', projectId],
    enabled: isUnlocked,
    queryFn: async () => {
      const { data: messages, error } = await supabase
        .from('messages')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Error loading messages:', error);
        return [];
      }

      if (!messages || messages.length === 0) return [];

      const senderIds = [...new Set(messages.map(m => m.sender_id).filter(Boolean))];

      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', senderIds);

      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

      return messages.map((msg: any) => {
        const profile = profileMap.get(msg.sender_id);
        // For client messages without a sender_id, use the project's client_name
        const senderName = profile?.full_name || profile?.email || 
                          (msg.sender_type === 'client' && project?.client_name) || 
                          'Unknown User';
        return {
          id: msg.id,
          sender: senderName,
          senderType: msg.sender_type === 'admin' ? ('admin' as const) : ('client' as const),
          content: msg.content,
          timestamp: msg.created_at ? formatDistanceToNow(new Date(msg.created_at), { addSuffix: true }) : 'unknown time',
          created_at: msg.created_at,
          sender_id: msg.sender_id,
          profile: profile,
          is_read: msg.is_read
        };
      });
    },
  });

  // Calculate unread message count
  const unreadCount = messagesData.filter((msg: any) => !msg.is_read).length;

  // Mark messages as read when Messages tab is clicked
  async function handleMessagesTabClick() {
    // For client view, we'll mark messages as read without auth (using NULL for read_by)
    await supabase
      .from('messages')
      .update({ 
        is_read: true, 
        read_at: new Date().toISOString(),
        read_by: null // Client doesn't have auth, so NULL
      })
      .eq('project_id', projectId)
      .eq('is_read', false);
    
    refetchMessages();
  }

  // Fetch feedback from database
  const { data: feedbackData = [], refetch: refetchFeedback } = useQuery({
    queryKey: ['share-feedback', projectId],
    enabled: isUnlocked,
    queryFn: async () => {
      const { data: feedback, error } = await supabase
        .from('feedback')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error loading feedback:', error);
        return [];
      }

      return feedback || [];
    },
  });

  // Fetch files from database
  const { data: filesData = [] } = useQuery({
    queryKey: ['share-files', projectId],
    enabled: isUnlocked,
    queryFn: async () => {
      const { data: files, error } = await supabase
        .from('files')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error loading files:', error);
        return [];
      }

      return files || [];
    },
  });

  // Format file size
  function formatFileSize(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  // Handle feedback submission
  async function handleSubmitFeedback() {
    if (!feedbackContent.trim()) {
      toast({
        title: "Error",
        description: "Please enter your feedback",
        variant: "destructive",
      });
      return;
    }

    setIsSubmittingFeedback(true);
    try {
      // For client mode, we'll submit with null client_id (anonymous)
      const { error } = await supabase
        .from('feedback')
        .insert({
          project_id: projectId,
          content: feedbackContent.trim(),
          category: feedbackCategory,
          priority: feedbackPriority,
          stage: currentStage,
          status: 'pending',
          client_id: null, // Anonymous feedback
        });

      if (error) throw error;

      toast({
        title: "Feedback submitted",
        description: "Your feedback has been sent to the team",
      });

      setFeedbackContent("");
      setFeedbackCategory("general");
      setFeedbackPriority("medium");
      refetchFeedback();
    } catch (error: any) {
      console.error('Error submitting feedback:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to submit feedback",
        variant: "destructive",
      });
    } finally {
      setIsSubmittingFeedback(false);
    }
  }

>>>>>>> a145a5fb83ae41e1800e17f43c53131ec1144e6c
  // Password Entry Screen
  if (!isUnlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
        <Card className="w-full max-w-md p-6">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold mb-2">Project Access</h1>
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
      <main className="max-w-4xl mx-auto p-8">
        <div className="text-center py-12 space-y-4">
          <h2 className="text-2xl font-bold">Project Not Found</h2>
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
      <main className="max-w-4xl mx-auto p-8">
        <div className="text-center py-12">
          <p className="text-muted-foreground">Loading project...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-4xl mx-auto p-8">
      <header className="mb-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl font-bold">{project.title}</h1>
              <Badge className="bg-primary/10 text-primary">Shared Project</Badge>
            </div>

            <div className="flex items-center gap-6 text-sm flex-wrap">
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

          <Button size="sm" variant="outline" onClick={handleLock}>
            <LogOut className="h-4 w-4 mr-2" />
            Lock
          </Button>
        </div>
      </header>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="bg-muted">
          <TabsTrigger value="overview">Overview</TabsTrigger>
<<<<<<< HEAD
          <TabsTrigger value="messages" onClick={markAsRead}>
=======
          <TabsTrigger value="messages" onClick={handleMessagesTabClick}>
>>>>>>> a145a5fb83ae41e1800e17f43c53131ec1144e6c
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