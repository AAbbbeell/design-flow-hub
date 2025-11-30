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
  const [projectPassword, setProjectPassword] = useState<string>("client123"); // Default fallback

  // Project state
  const [project, setProject] = useState<any>(null);
  const [projectNotFound, setProjectNotFound] = useState(false);
  const [currentStage, setCurrentStage] = useState<string>("");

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
      const { data, error } = await supabase
        .from('projects')
        .select('share_password')
        .eq('id', projectId)
        .maybeSingle();

      if (data?.share_password) {
        setProjectPassword(data.share_password);
      }
    } catch (err) {
      console.error('Error fetching project password:', err);
    }
  }

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsChecking(true);

    if (password === projectPassword) {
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
        return {
          id: msg.id,
          sender: profile?.full_name || profile?.email || msg.sender_id || 'Unknown User',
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
          <TabsTrigger value="messages">
            Messages
            {messagesData.length > 0 && (
              <Badge variant="secondary" className="ml-2 bg-primary/10 text-primary">
                {messagesData.length}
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
                  <li>Primary and secondary logo variations</li>
                  <li>Complete color palette with accessibility guidelines</li>
                  <li>Typography system and usage examples</li>
                  <li>Brand guidelines document (PDF)</li>
                  <li>Digital asset package (AI, SVG, PNG formats)</li>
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
          />

          {/* Messages List */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">Message History</h3>
            {messagesData.length > 0 ? (
              <div className="space-y-3">
                {messagesData.map((message: any) => (
                  <Card
                    key={message.id}
                    className={`p-4 ${
                      message.senderType === "admin"
                        ? "bg-primary/5 border-primary/20"
                        : "bg-card"
                    }`}
                  >
                    <div className="flex gap-3">
                      <Avatar className="h-10 w-10 shrink-0">
                        <AvatarFallback
                          className={
                            message.senderType === "admin"
                              ? "bg-gradient-hero text-white"
                              : "bg-secondary"
                          }
                        >
                          {message.sender.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 space-y-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm">{message.sender}</span>
                            {message.senderType === "admin" && (
                              <Badge variant="secondary" className="bg-primary/10 text-primary text-xs">
                                Admin
                              </Badge>
                            )}
                            {message.senderType === "client" && (
                              <Badge variant="secondary" className="text-xs">
                                Client
                              </Badge>
                            )}
                          </div>
                          <div className="text-xs text-muted-foreground whitespace-nowrap">
                            {message.created_at ? (
                              <div className="text-right">
                                {format(new Date(message.created_at), 'MMM dd, yyyy')}
                                <br />
                                <span className="text-[10px]">
                                  {format(new Date(message.created_at), 'h:mm a')}
                                </span>
                              </div>
                            ) : (
                              message.timestamp
                            )}
                          </div>
                        </div>
                        <p className="text-sm leading-relaxed">{message.content}</p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground">No messages yet. Start the conversation!</p>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="feedback" className="space-y-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-lg">Client Feedback</h3>
          </div>
          {mockFeedback.map((item) => (
            <FeedbackCard key={item.id} feedback={item} />
          ))}
        </TabsContent>

        <TabsContent value="files">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-semibold text-lg">Project Files</h3>
              <Button size="sm" variant="outline" disabled>
                <Upload className="h-4 w-4 mr-2" />
                Upload (Admin Only)
              </Button>
            </div>
            <div className="space-y-3">
              {mockFiles.map((file, i) => (
                <div key={i} className="flex items-center justify-between p-4 rounded-lg border border-border hover:bg-secondary/50 transition-colors">
                  <div className="flex-1">
                    <p className="font-medium text-sm">{file.name}</p>
                    <p className="text-xs text-muted-foreground">{file.size} • {file.date}</p>
                  </div>
                  <Button size="sm" variant="ghost">
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </main>
  );
};

export default ProjectShare;