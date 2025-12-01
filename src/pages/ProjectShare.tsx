import { MessageThread } from "@/components/MessageThread";
import { FeedbackCard } from "@/components/FeedbackCard";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Download, Upload, LogOut } from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatDistanceToNow, format } from "date-fns";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";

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
  const navigate = useNavigate();
  const projectId = params.id ?? "1";
  const { toast } = useToast();

  // Simple password protection
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [password, setPassword] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [projectPassword, setProjectPassword] = useState<string>(""); // No default

  // Project state
  const [project, setProject] = useState<any>(null);
  const [projectNotFound, setProjectNotFound] = useState(false);
  const [currentStage, setCurrentStage] = useState<string>("");
  
  // Feedback form state
  const [feedbackContent, setFeedbackContent] = useState("");
  const [feedbackCategory, setFeedbackCategory] = useState("general");
  const [feedbackPriority, setFeedbackPriority] = useState("medium");
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);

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
      
      setProject(data);
      if (data?.timeline && Array.isArray(data.timeline)) {
        const activePhase = (data.timeline as any[]).find((phase: any) => phase.status === 'active');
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
        // For client messages without sender_id, use the project's client name
        let senderName = profile?.full_name || profile?.email || msg.sender_id;
        if (!senderName && msg.sender_type === 'client') {
          senderName = project?.client_name || 'Client';
        } else if (!senderName) {
          senderName = 'User';
        }
        return {
          id: msg.id,
          sender: senderName,
          senderType: msg.sender_type === 'admin' ? ('admin' as const) : ('client' as const),
          content: msg.content,
          timestamp: msg.created_at ? formatDistanceToNow(new Date(msg.created_at), { addSuffix: true }) : 'unknown time',
          created_at: msg.created_at,
          sender_id: msg.sender_id,
          profile: profile
        };
      });
    },
  });

  // Calculate unread messages
  useEffect(() => {
    if (messagesData.length > 0) {
      const lastViewedKey = `lastViewed_share_${projectId}_messages`;
      const lastViewedTime = localStorage.getItem(lastViewedKey);
      
      if (lastViewedTime) {
        const unread = messagesData.filter((msg: any) => {
          return new Date(msg.created_at) > new Date(lastViewedTime);
        }).length;
        setUnreadMessagesCount(unread);
      } else {
        // First time viewing, count all messages as unread
        setUnreadMessagesCount(messagesData.length);
      }
    } else {
      setUnreadMessagesCount(0);
    }
  }, [messagesData, projectId]);

  // Mark messages as read when viewing the Messages tab
  const handleMarkMessagesRead = () => {
    const lastViewedKey = `lastViewed_share_${projectId}_messages`;
    localStorage.setItem(lastViewedKey, new Date().toISOString());
    setUnreadMessagesCount(0);
  };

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
          <TabsTrigger value="messages" onClick={handleMarkMessagesRead}>
            Messages
            {unreadMessagesCount > 0 && (
              <Badge variant="secondary" className="ml-2 bg-primary/10 text-primary">
                {unreadMessagesCount}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="feedback">Feedback</TabsTrigger>
          <TabsTrigger value="files">Files</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <Card className="p-6">
            <h3 className="font-semibold text-lg mb-4">Project Overview</h3>
            <div className="space-y-4 text-sm">
              <div>
                <h4 className="font-medium mb-2">Objective</h4>
                <p className="text-muted-foreground leading-relaxed">
                  {project.description || 'Complete brand identity redesign including logo, color palette, typography system, and brand guidelines. The new identity should reflect modern tech aesthetics while maintaining approachability.'}
                </p>
              </div>
              <div>
                <h4 className="font-medium mb-2">Deliverables</h4>
                <ul className="list-disc list-inside text-muted-foreground space-y-1">
                  {project.deliverables && project.deliverables.length > 0 ? (
                    project.deliverables.map((item: string, index: number) => (
                      <li key={index}>{item}</li>
                    ))
                  ) : (
                    <li className="text-sm italic">No deliverables specified yet</li>
                  )}
                </ul>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="font-semibold text-lg mb-4">Project Timeline</h3>
            <div className="space-y-4">
              {project.timeline && Array.isArray(project.timeline) ? (
                (project.timeline as any[]).map((phase: any, i: number) => (
                  <div key={i} className="flex items-center gap-4">
                    <div
                      className={`h-3 w-3 rounded-full ${
                        phase.status === "completed"
                          ? "bg-muted"
                          : phase.status === "active"
                          ? "bg-primary"
                          : "bg-muted-foreground/20"
                      }`}
                    />
                    <div className="flex-1">
                      <p className="font-medium text-sm">{phase.stage}</p>
                      <p className="text-xs text-muted-foreground">{phase.date}</p>
                    </div>
                    <Badge
                      variant="secondary"
                      className={
                        phase.status === "completed"
                          ? "bg-muted text-muted-foreground"
                          : phase.status === "active"
                          ? "bg-primary/10 text-primary"
                          : ""
                      }
                    >
                      {phase.status}
                    </Badge>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No timeline available</p>
              )}
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="messages" className="space-y-6">
          {/* Message Input */}
          <MessageThread 
            messages={messagesData} 
            projectId={projectId} 
            onMessageSent={() => refetchMessages()}
            forceClientMode={true}
          />

          {/* Messages List */}
        </TabsContent>

        <TabsContent value="feedback" className="space-y-4">
          {/* Feedback Submission Form */}
          <Card className="p-6">
            <h3 className="font-semibold text-lg mb-4">Submit Feedback</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Your Feedback</Label>
                <Textarea
                  placeholder="Share your thoughts, report issues, or request features..."
                  value={feedbackContent}
                  onChange={(e) => setFeedbackContent(e.target.value)}
                  className="min-h-[120px]"
                />
              </div>
              <Button
                onClick={handleSubmitFeedback}
                disabled={isSubmittingFeedback || !feedbackContent.trim()}
                className="w-full bg-gradient-hero hover:opacity-90"
              >
                {isSubmittingFeedback ? "Submitting..." : "Submit Feedback"}
              </Button>
            </div>
          </Card>

          {/* Previous Feedback */}
          <div className="space-y-3">
            <h3 className="font-semibold text-lg">Your Previous Feedback</h3>
            {feedbackData.length > 0 ? (
              feedbackData.map((item: any) => (
                <FeedbackCard key={item.id} feedback={item} isAdmin={false} />
              ))
            ) : (
              <Card className="p-8 text-center">
                <p className="text-sm text-muted-foreground">
                  No feedback submitted yet. Use the form above to share your thoughts!
                </p>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="files">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-semibold text-lg">Project Files</h3>
              <Badge variant="secondary">
                {filesData.length} {filesData.length === 1 ? 'File' : 'Files'}
              </Badge>
            </div>
            <div className="space-y-3">
              {filesData.length > 0 ? (
                filesData.map((file: any) => (
                  <div 
                    key={file.id} 
                    className="flex items-center justify-between p-4 rounded-lg border border-border hover:bg-secondary/50 transition-colors"
                  >
                    <div className="flex-1">
                      <p className="font-medium text-sm">{file.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatFileSize(file.size_bytes || 0)} • {file.created_at ? format(new Date(file.created_at), 'MMM dd, yyyy') : 'Unknown date'}
                      </p>
                    </div>
                    <Button 
                      size="sm" 
                      variant="ghost"
                      onClick={() => window.open(file.file_url, '_blank')}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No files available yet.
                </p>
              )}
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </main>
  );
};

export default ProjectShare;