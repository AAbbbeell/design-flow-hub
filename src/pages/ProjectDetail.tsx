import { Sidebar } from "@/components/Sidebar";
import { MessageThread } from "@/components/MessageThread";
import { TimelineEditor } from "@/components/TimelineEditor";
import { DeliverablesCard } from "@/components/DeliverablesCard";
import { FilesTabContent } from "@/components/FilesTabContent";
import { FeedbackTabContent } from "@/components/FeedbackTabContent";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { ArrowLeft, ExternalLink, Link2 } from "lucide-react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useProjectMessages } from "@/hooks/use-project-messages";
import { useProjectFeedback } from "@/hooks/use-project-feedback";
import { useUnreadMessages } from "@/hooks/use-unread-messages";
import type { Project, TimelinePhase } from "@/types/project";

const ProjectDetail = () => {
  const params = useParams();
  const projectId = params.id ?? "1";
  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/share/${projectId}` : "";
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentStage, setCurrentStage] = useState('No active stage');
<<<<<<< HEAD
=======
  const [deliverables, setDeliverables] = useState<string[]>([]);
  const [newDeliverable, setNewDeliverable] = useState("");
  const [isEditingDeliverables, setIsEditingDeliverables] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
>>>>>>> a145a5fb83ae41e1800e17f43c53131ec1144e6c
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    async function loadProject() {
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
      } else if (!data) {
        console.error('Project not found');
        toast({
          title: "Not Found",
          description: "This project doesn't exist or you don't have access to it.",
          variant: "destructive",
        });
      } else {
        setProject(data as unknown as Project);
        if (data?.timeline && Array.isArray(data.timeline)) {
          const activePhase = (data.timeline as unknown as TimelinePhase[]).find((phase) => phase.status === 'active');
          setCurrentStage(activePhase?.stage || 'No active stage');
        } else {
          setCurrentStage('No active stage');
        }
      }
      setLoading(false);
    }
    loadProject();
  }, [projectId]);

<<<<<<< HEAD
  const { data: messagesData = [], refetch: refetchMessages } = useProjectMessages(projectId, project);
  const { data: feedbackData = [] } = useProjectFeedback(projectId);
  const { unreadCount, markAsRead } = useUnreadMessages({
    messages: messagesData,
    projectId,
    storageKey: `lastViewed_${projectId}_messages`,
  });

  const handleTimelineUpdate = (timeline: TimelinePhase[]) => {
    const activePhase = timeline.find((phase) => phase.status === 'active');
    setCurrentStage(activePhase?.stage || 'No active stage');
  };
=======
  // Mark messages as read when viewing the Messages tab
  useEffect(() => {
    async function markMessagesAsRead() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Mark all unread messages in this project as read
      await supabase
        .from('messages')
        .update({ 
          is_read: true, 
          read_at: new Date().toISOString(),
          read_by: user.id 
        })
        .eq('project_id', projectId)
        .eq('is_read', false);
    }

    // Only mark as read when messages are actually being viewed
    // We'll trigger this manually when the Messages tab is clicked
  }, [projectId]);

  // Fetch messages with enriched data
  const { data: messagesData = [], refetch: refetchMessages } = useQuery({
    queryKey: ['messages', projectId],
    queryFn: async () => {
      // Get messages for this project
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

      // Get unique sender IDs
      const senderIds = [...new Set(messages.map(m => m.sender_id).filter(Boolean))];

      // Fetch profiles
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', senderIds);

      // Create lookup map
      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

      // Enrich messages with profile data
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
          is_read: msg.is_read,
          profile: profile
        };
      });
    },
  });

  // Count unread messages
  const unreadCount = messagesData.filter((msg: any) => !msg.is_read).length;

  // Mark messages as read when Messages tab is clicked
  async function handleMessagesTabClick() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from('messages')
      .update({ 
        is_read: true, 
        read_at: new Date().toISOString(),
        read_by: user.id 
      })
      .eq('project_id', projectId)
      .eq('is_read', false);

    // Refetch to update the badge
    refetchMessages();
  }
>>>>>>> a145a5fb83ae41e1800e17f43c53131ec1144e6c

  if (loading) {
    return (
      <div className="flex min-h-screen">
        <Sidebar />
        <main className="flex-1 ml-64 p-8">
          <div className="text-muted-foreground">Loading project...</div>
        </main>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex min-h-screen">
        <Sidebar />
        <main className="flex-1 ml-64 p-8">
          <div className="space-y-4">
            <h1 className="text-2xl font-bold">Project Not Found</h1>
            <p className="text-muted-foreground">This project doesn't exist or you don't have access to it.</p>
            <Button onClick={() => navigate('/projects')} variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Projects
            </Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      
      <main className="flex-1 ml-64">
        {/* Header */}
        <header className="bg-gradient-card border-b border-border">
          <div className="px-8 py-6">
            <Link to="/">
              <Button variant="ghost" size="sm" className="mb-4 -ml-2">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
            
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <h1 className="text-3xl font-bold">{project.title}</h1>
                  <Badge className="bg-primary/10 text-primary">{project.status}</Badge>
                </div>
                <p className="text-muted-foreground mb-4">{project.client_name || 'No client'}</p>
                <div className="flex items-center gap-6 text-sm">
                  <div>
                    <span className="text-muted-foreground">Stage: </span>
                    <span className="font-medium">{currentStage}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Due: </span>
                    <span className="font-medium">{project.due_date ? new Date(project.due_date).toLocaleDateString() : 'No due date'}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" onClick={() => { navigator.clipboard?.writeText(shareUrl).then(()=> alert('Share link copied')) }}>
                  <Link2 className="h-4 w-4 mr-2" />
                  Share
                </Button>
                <Button variant="outline">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  View Contract
                </Button>
              </div>
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="p-8">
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
              <TabsTrigger value="feedback">
                Feedback
                {feedbackData.filter((f: any) => f.status === 'pending').length > 0 && (
                  <Badge variant="secondary" className="ml-2 bg-yellow-500/20 text-yellow-700">
                    {feedbackData.filter((f: any) => f.status === 'pending').length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="files">Files</TabsTrigger>
            </TabsList>

            {/* Overview */}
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
                  <DeliverablesCard projectId={projectId} initialDeliverables={project.deliverables || []} />
                </div>
              </Card>

              {/* Share Link Password */}
              <Card className="p-6">
                <h3 className="font-semibold text-lg mb-4">Share Link Access</h3>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="sharePassword">Client Password</Label>
                    <div className="flex gap-2 mt-2">
                      <Input
                        id="sharePassword"
                        type="text"
                        value={project.share_password || ''}
                        placeholder="Password is set (cannot be edited here)"
                        disabled
                        className="flex-1"
                      />
                      <Button
                        variant="outline"
                        onClick={() => {
                          const passwordToCopy = project.share_password || '';
                          if (passwordToCopy) {
                            navigator.clipboard?.writeText(passwordToCopy);
                            toast({
                              title: "Copied!",
                              description: "Password copied to clipboard",
                            });
                          } else {
                            toast({
                              title: "No password set",
                              description: "Please set a password first",
                              variant: "destructive",
                            });
                          }
                        }}
                      >
                        Copy
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>

              {/* Timeline */}
              <Card className="p-6">
                <h3 className="font-semibold text-lg mb-4">Project Timeline</h3>
                <TimelineEditor 
                  projectId={projectId} 
                  initialTimeline={project.timeline || []}
                  onTimelineUpdate={handleTimelineUpdate}
                />
              </Card>
            </TabsContent>

            {/* Messages */}
            <TabsContent value="messages" className="space-y-6">
              <MessageThread 
                messages={messagesData} 
                projectId={projectId} 
                onMessageSent={() => refetchMessages()} 
              />
            </TabsContent>

            {/* Feedback */}
            <TabsContent value="feedback" className="space-y-4">
              <FeedbackTabContent 
                projectId={projectId}
                currentStage={currentStage}
                isAdmin={true}
              />
            </TabsContent>

            {/* Files */}
            <TabsContent value="files">
              <FilesTabContent projectId={projectId} canUpload={true} />
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
};

export default ProjectDetail;