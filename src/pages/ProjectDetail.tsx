import { Sidebar } from "@/components/Sidebar";
import { MessageThread } from "@/components/MessageThread";
import { FeedbackCard } from "@/components/FeedbackCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ArrowLeft, Download, Upload, ExternalLink, Link2, X } from "lucide-react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow, format } from "date-fns";

const mockFeedback = [
  {
    id: "1",
    content: "The logo needs to be more modern and minimalist. Current version feels too busy.",
    status: "implemented" as const,
    timestamp: "3 days ago",
    stage: "Concept Phase",
  },
  {
    id: "2",
    content: "Love the color palette! Can we see this in a darker variation as well?",
    status: "reviewed" as const,
    timestamp: "2 days ago",
    stage: "Design Review",
  },
  {
    id: "3",
    content: "The typography hierarchy needs improvement on mobile devices.",
    status: "pending" as const,
    timestamp: "1 day ago",
    stage: "Design Review",
  },
];

const mockFiles = [
  { name: "Brand_Concept_v2.pdf", size: "2.4 MB", date: "Dec 5, 2025" },
  { name: "Logo_Variations.ai", size: "8.1 MB", date: "Dec 4, 2025" },
  { name: "Style_Guide_Draft.pdf", size: "1.8 MB", date: "Dec 3, 2025" },
  { name: "Mockups_Collection.zip", size: "24.3 MB", date: "Dec 2, 2025" },
];

const ProjectDetail = () => {
  const params = useParams();
  const projectId = params.id ?? "1";
  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/share/${projectId}` : "";
  const [project, setProject] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [currentStage, setCurrentStage] = useState('No active stage');
  const [deliverables, setDeliverables] = useState<string[]>([]);
  const [newDeliverable, setNewDeliverable] = useState("");
  const [isEditingDeliverables, setIsEditingDeliverables] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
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
        setProject(data);
        // Load deliverables from database
        setDeliverables(data.deliverables || []);
        // Find the active stage from timeline
        if (data?.timeline && Array.isArray(data.timeline)) {
          const activePhase = (data.timeline as any[]).find((phase: any) => phase.status === 'active');
          setCurrentStage(activePhase?.stage || 'No active stage');
        } else {
          setCurrentStage('No active stage');
        }
      }
      setLoading(false);
    }
    loadProject();
  }, [projectId]);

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

  // Fetch files from database
  const { data: filesData = [], refetch: refetchFiles } = useQuery({
    queryKey: ['files', projectId],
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

  // Fetch feedback from database
  const { data: feedbackData = [], refetch: refetchFeedback } = useQuery({
    queryKey: ['feedback', projectId],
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

      // Enrich with client names
      if (feedback && feedback.length > 0) {
        const clientIds = [...new Set(feedback.map(f => f.client_id).filter(Boolean))];
        
        if (clientIds.length > 0) {
          const { data: profiles } = await supabase
            .from('profiles')
            .select('id, full_name, email')
            .in('id', clientIds);

          const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

          return feedback.map(f => ({
            ...f,
            client_name: f.client_id 
              ? (profileMap.get(f.client_id)?.full_name || profileMap.get(f.client_id)?.email || 'User')
              : 'Anonymous Client',
          }));
        }

        // If no valid client IDs, mark all as anonymous
        return feedback.map(f => ({
          ...f,
          client_name: 'Anonymous Client',
        }));
      }

      return feedback || [];
    },
  });

  // Handle feedback status update
  async function handleFeedbackStatusUpdate(feedbackId: string, newStatus: string) {
    const { error } = await supabase
      .from('feedback')
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq('id', feedbackId);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to update feedback status",
        variant: "destructive",
      });
    } else {
      toast({
        title: "Status updated",
        description: `Feedback marked as ${newStatus}`,
      });
      refetchFeedback();
    }
  }

  // Handle admin response
  async function handleFeedbackResponse(feedbackId: string, response: string) {
    const { data: { user } } = await supabase.auth.getUser();

    const { error } = await supabase
      .from('feedback')
      .update({
        admin_response: response,
        responded_at: new Date().toISOString(),
        responded_by: user?.id || null,
        status: 'reviewed',
      })
      .eq('id', feedbackId);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to submit response",
        variant: "destructive",
      });
    } else {
      toast({
        title: "Response submitted",
        description: "Your response has been sent to the client",
      });
      refetchFeedback();
    }
  }

  // Handle file upload
  async function handleFileUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      // Upload file to Supabase Storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${projectId}/${Date.now()}.${fileExt}`;
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('project-files')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('project-files')
        .getPublicUrl(fileName);

      // Get current user
      const { data: { user } } = await supabase.auth.getUser();

      // Save file metadata to database
      const { error: dbError } = await supabase
        .from('files')
        .insert({
          project_id: projectId,
          name: file.name,
          file_url: publicUrl,
          file_type: file.type,
          size_bytes: file.size,
          uploaded_by: user?.id || null,
        });

      if (dbError) throw dbError;

      toast({
        title: "File uploaded",
        description: `${file.name} has been uploaded successfully.`,
      });

      refetchFiles();
    } catch (error: any) {
      console.error('Upload error:', error);
      toast({
        title: "Upload failed",
        description: error.message || "Failed to upload file",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  // Handle file delete
  async function handleFileDelete(fileId: string, fileUrl: string) {
    try {
      // Extract file path from URL
      const urlParts = fileUrl.split('/project-files/');
      const filePath = urlParts[1];

      // Delete from storage
      if (filePath) {
        await supabase.storage
          .from('project-files')
          .remove([filePath]);
      }

      // Delete from database
      const { error } = await supabase
        .from('files')
        .delete()
        .eq('id', fileId);

      if (error) throw error;

      toast({
        title: "File deleted",
        description: "File has been removed successfully.",
      });

      refetchFiles();
    } catch (error: any) {
      console.error('Delete error:', error);
      toast({
        title: "Delete failed",
        description: error.message || "Failed to delete file",
        variant: "destructive",
      });
    }
  }

  // Format file size
  function formatFileSize(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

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
              <TabsTrigger value="messages" onClick={handleMessagesTabClick}>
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
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium">Deliverables</h4>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setIsEditingDeliverables(!isEditingDeliverables)}
                      >
                        {isEditingDeliverables ? "Done" : "Edit"}
                      </Button>
                    </div>
                    
                    {isEditingDeliverables ? (
                      <div className="space-y-3">
                        {/* List existing deliverables with delete option */}
                        <ul className="space-y-2">
                          {deliverables.map((item, index) => (
                            <li key={index} className="flex items-center gap-2">
                              <span className="flex-1 text-sm text-muted-foreground">• {item}</span>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={async () => {
                                  const updated = deliverables.filter((_, i) => i !== index);
                                  setDeliverables(updated);
                                  
                                  const { error } = await supabase
                                    .from('projects')
                                    .update({ deliverables: updated })
                                    .eq('id', projectId);
                                  
                                  if (error) {
                                    toast({
                                      title: "Error",
                                      description: "Failed to remove deliverable",
                                      variant: "destructive",
                                    });
                                  } else {
                                    toast({
                                      title: "Removed",
                                      description: "Deliverable removed successfully",
                                    });
                                  }
                                }}
                              >
                                Remove
                              </Button>
                            </li>
                          ))}
                        </ul>
                        
                        {/* Add new deliverable */}
                        <div className="flex gap-2">
                          <Input
                            placeholder="Add new deliverable..."
                            value={newDeliverable}
                            onChange={(e) => setNewDeliverable(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && newDeliverable.trim()) {
                                e.preventDefault();
                                const updated = [...deliverables, newDeliverable.trim()];
                                setDeliverables(updated);
                                setNewDeliverable("");
                                
                                supabase
                                  .from('projects')
                                  .update({ deliverables: updated })
                                  .eq('id', projectId)
                                  .then(({ error }) => {
                                    if (error) {
                                      toast({
                                        title: "Error",
                                        description: "Failed to add deliverable",
                                        variant: "destructive",
                                      });
                                    } else {
                                      toast({
                                        title: "Added",
                                        description: "Deliverable added successfully",
                                      });
                                    }
                                  });
                              }
                            }}
                          />
                          <Button
                            size="sm"
                            onClick={async () => {
                              if (!newDeliverable.trim()) return;
                              
                              const updated = [...deliverables, newDeliverable.trim()];
                              setDeliverables(updated);
                              setNewDeliverable("");
                              
                              const { error } = await supabase
                                .from('projects')
                                .update({ deliverables: updated })
                                .eq('id', projectId);
                              
                              if (error) {
                                toast({
                                  title: "Error",
                                  description: "Failed to add deliverable",
                                  variant: "destructive",
                                });
                              } else {
                                toast({
                                  title: "Added",
                                  description: "Deliverable added successfully",
                                });
                              }
                            }}
                          >
                            Add
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <ul className="list-disc list-inside text-muted-foreground space-y-1">
                        {deliverables.length > 0 ? (
                          deliverables.map((item, index) => (
                            <li key={index}>{item}</li>
                          ))
                        ) : (
                          <li className="text-sm text-muted-foreground italic">No deliverables set yet</li>
                        )}
                      </ul>
                    )}
                  </div>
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
                  onTimelineUpdate={(timeline) => {
                    const activePhase = timeline.find((phase: any) => phase.status === 'active');
                    setCurrentStage(activePhase?.stage || 'No active stage');
                  }}
                />
              </Card>
            </TabsContent>

            {/* Messages - Enhanced with beautiful list */}
            <TabsContent value="messages" className="space-y-6">
              {/* Message Input */}
              <MessageThread 
                messages={messagesData} 
                projectId={projectId} 
                onMessageSent={() => refetchMessages()} 
              />

              {/* Messages List */}
            </TabsContent>

            {/* Feedback */}
            <TabsContent value="feedback" className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-lg">Client Feedback</h3>
                <div className="flex gap-2">
                  <Badge variant="secondary">
                    {feedbackData.filter((f: any) => f.status === 'pending').length} Pending
                  </Badge>
                  <Badge variant="secondary">
                    {feedbackData.length} Total
                  </Badge>
                </div>
              </div>
              {feedbackData.length > 0 ? (
                feedbackData.map((item: any) => (
                  <FeedbackCard 
                    key={item.id} 
                    feedback={item}
                    isAdmin={true}
                    onStatusUpdate={handleFeedbackStatusUpdate}
                    onResponseSubmit={handleFeedbackResponse}
                  />
                ))
              ) : (
                <Card className="p-8 text-center">
                  <p className="text-sm text-muted-foreground">
                    No feedback yet. Clients can submit feedback through the share link.
                  </p>
                </Card>
              )}
            </TabsContent>

            {/* Files */}
            <TabsContent value="files">
              <Card className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-semibold text-lg">Project Files</h3>
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      className="hidden"
                      onChange={handleFileUpload}
                    />
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      {uploading ? "Uploading..." : "Upload File"}
                    </Button>
                  </div>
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
                        <div className="flex gap-2">
                          <Button 
                            size="sm" 
                            variant="ghost"
                            onClick={() => window.open(file.file_url, '_blank')}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button 
                            size="sm" 
                            variant="ghost"
                            onClick={() => handleFileDelete(file.id, file.file_url)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-8">
                      No files uploaded yet. Click "Upload File" to add files.
                    </p>
                  )}
                </div>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
};

export default ProjectDetail;

// Timeline editor with database persistence
function TimelineEditor({ projectId, onTimelineUpdate }: { projectId: string; onTimelineUpdate?: (timeline: any[]) => void }) {
  type Phase = { stage: string; status: "completed" | "active" | "upcoming"; date: string };
  const { toast } = useToast();

  const [timeline, setTimeline] = useState<Phase[]>([]);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [draft, setDraft] = useState<Phase | null>(null);
  const [loading, setLoading] = useState(true);

  // Load timeline from database
  useEffect(() => {
    async function loadTimeline() {
      const { data, error } = await supabase
        .from('projects')
        .select('timeline')
        .eq('id', projectId)
        .maybeSingle();

      if (error) {
        console.error('Error loading timeline:', error);
        toast({ title: "Error loading timeline", variant: "destructive" });
      } else if (data?.timeline && Array.isArray(data.timeline)) {
        setTimeline(data.timeline as Phase[]);
      } else {
        // Initialize with default timeline if none exists
        const defaultTimeline = [
          { stage: "Discovery & Research", status: "completed" as const, date: "Nov 15 - Nov 22" },
          { stage: "Concept Development", status: "active" as const, date: "Nov 23 - Dec 10" },
          { stage: "Design Refinement", status: "upcoming" as const, date: "Dec 11 - Dec 18" },
          { stage: "Final Delivery", status: "upcoming" as const, date: "Dec 19 - Dec 22" },
        ];
        setTimeline(defaultTimeline);
        await saveTimelineToDb(defaultTimeline);
      }
      setLoading(false);
    }
    loadTimeline();
  }, [projectId]);

  // Save timeline to database
  async function saveTimelineToDb(newTimeline: Phase[]) {
    const { error } = await supabase
      .from('projects')
      .update({ timeline: newTimeline })
      .eq('id', projectId);

    if (error) {
      console.error('Error saving timeline:', error);
      toast({ title: "Error saving timeline", variant: "destructive" });
      return false;
    }
    return true;
  }

  function startEdit(i: number) {
    setEditingIndex(i);
    setDraft({ ...timeline[i] });
  }

  async function saveEdit() {
    if (editingIndex === null || !draft) return;
    const next = [...timeline];
    next[editingIndex] = draft;
    const success = await saveTimelineToDb(next);
    if (success) {
      setTimeline(next);
      setEditingIndex(null);
      setDraft(null);
      onTimelineUpdate?.(next);
      toast({ title: "Timeline updated" });
    }
  }

  function cancelEdit() {
    setEditingIndex(null);
    setDraft(null);
  }

  async function addPhase() {
    const next = [...timeline, { stage: "New Phase", status: "upcoming" as const, date: "TBD" }];
    const success = await saveTimelineToDb(next);
    if (success) {
      setTimeline(next);
      setEditingIndex(next.length - 1);
      setDraft({ ...next[next.length - 1] });
      onTimelineUpdate?.(next);
    }
  }

  async function deletePhase(i: number) {
    const next = timeline.filter((_, idx) => idx !== i);
    const success = await saveTimelineToDb(next);
    if (success) {
      setTimeline(next);
      setEditingIndex(null);
      setDraft(null);
      onTimelineUpdate?.(next);
      toast({ title: "Phase deleted" });
    }
  }

  if (loading) {
    return <div className="text-sm text-muted-foreground">Loading timeline...</div>;
  }

  return (
    <div className="space-y-4">
      {timeline.map((phase, i) => (
        <div key={i} className="flex items-center gap-4">
          <div
            className={`h-3 w-3 rounded-full ${
              phase.status === "completed" ? "bg-muted" : phase.status === "active" ? "bg-primary" : "bg-muted-foreground/20"
            }`}
          />

          {editingIndex === i && draft ? (
            <div className="flex-1 flex flex-col gap-2">
              <input
                className="w-full rounded border border-border px-3 py-2"
                value={draft.stage}
                onChange={(e) => setDraft({ ...draft, stage: e.target.value })}
              />
              <div className="flex gap-2">
                <select
                  className="rounded border border-border px-2 py-1"
                  value={draft.status}
                  onChange={(e) => setDraft({ ...draft, status: e.target.value as Phase['status'] })}
                >
                  <option value="completed">completed</option>
                  <option value="active">active</option>
                  <option value="upcoming">upcoming</option>
                </select>
                <input
                  className="flex-1 rounded border border-border px-3 py-2"
                  value={draft.date}
                  onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                />
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={saveEdit}>Save</Button>
                <Button size="sm" variant="outline" onClick={cancelEdit}>Cancel</Button>
                <Button size="sm" variant="ghost" onClick={() => deletePhase(i)}>Delete</Button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex-1">
                <p className="font-medium text-sm">{phase.stage}</p>
                <p className="text-xs text-muted-foreground">{phase.date}</p>
              </div>
              <div className="flex items-center gap-3">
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
                <Button size="sm" variant="outline" onClick={() => startEdit(i)}>Edit</Button>
              </div>
            </>
          )}
        </div>
      ))}

      <div>
        <Button size="sm" onClick={addPhase}>Add Phase</Button>
      </div>
    </div>
  );
}