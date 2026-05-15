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
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, ExternalLink, Link2, Pencil, Menu, Upload, FileText, Trash2 } from "lucide-react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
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
  const [isEditingOverview, setIsEditingOverview] = useState(false);
  const [editedTitle, setEditedTitle] = useState('');
  const [editedClient, setEditedClient] = useState('');
  const [editedDescription, setEditedDescription] = useState('');
  const [editedDueDate, setEditedDueDate] = useState('');
  const [contractFile, setContractFile] = useState<File | null>(null);
  const [uploadingContract, setUploadingContract] = useState(false);
  const contractInputRef = useRef<HTMLInputElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const loadProject = async () => {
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
  };

  useEffect(() => {
    loadProject();
  }, [projectId]);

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

  const openEditDialog = () => {
    if (project) {
      setEditedTitle(project.title || '');
      setEditedClient(project.client_name || '');
      setEditedDescription(project.description || '');
      setEditedDueDate(project.due_date || '');
      setIsEditingOverview(true);
    }
  };

  const handleSaveOverview = async () => {
    try {
      let contractUrl = project?.contract_url;
      
      // Upload new contract if provided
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
        .update({
          title: editedTitle,
          client_name: editedClient,
          description: editedDescription,
          due_date: editedDueDate || null,
          contract_url: contractUrl,
        })
        .eq('id', projectId);

      if (error) throw error;

      toast({
        title: "Updated",
        description: "Project overview has been updated successfully.",
      });

      // Reload project data
      await loadProject();

      setIsEditingOverview(false);
      setContractFile(null);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update project overview",
        variant: "destructive",
      });
    }
  };

  const handleViewContract = () => {
    if (project?.contract_url) {
      window.open(project.contract_url, '_blank');
    } else {
      toast({
        title: "No Contract",
        description: "No contract has been uploaded for this project yet.",
        variant: "destructive",
      });
    }
  };

  const handleRemoveContract = async () => {
    if (!confirm('Are you sure you want to remove the contract from this project?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('projects')
        .update({ contract_url: null })
        .eq('id', projectId);

      if (error) throw error;

      toast({
        title: "Contract Removed",
        description: "The contract has been removed from this project.",
      });

      await loadProject();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to remove contract",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen">
        <Sidebar mobileOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
        <main className="flex-1 lg:ml-64 p-4 sm:p-8">
          <div className="text-muted-foreground">Loading project...</div>
        </main>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex min-h-screen">
        <Sidebar mobileOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
        <main className="flex-1 lg:ml-64 p-4 sm:p-8">
          <div className="space-y-4">
            <h1 className="text-xl sm:text-2xl font-bold">Project Not Found</h1>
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
      <Sidebar mobileOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
      
      <main className="flex-1 lg:ml-64">
        {/* Header */}
        <header className="bg-gradient-card border-b border-border">
          <div className="px-4 sm:px-8 py-6">
            {/* Mobile menu button */}
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden mb-4 p-2 hover:bg-secondary rounded-lg inline-flex items-center gap-2"
            >
              <Menu className="h-5 w-5" />
              <span className="text-sm">Menu</span>
            </button>
            
            <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-3 mb-2">
                  <h1 className="text-2xl sm:text-3xl font-bold">{project.title}</h1>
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
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Button variant="outline" size="sm" onClick={() => { navigator.clipboard?.writeText(shareUrl).then(()=> alert('Share link copied')) }} className="flex-1 sm:flex-none">
                  <Link2 className="h-4 w-4 sm:mr-2" />
                  <span className="hidden sm:inline">Share</span>
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleViewContract}
                  className="flex-1 sm:flex-none"
                  disabled={!project?.contract_url}
                >
                  {project?.contract_url ? (
                    <>
                      <ExternalLink className="h-4 w-4 sm:mr-2" />
                      <span className="hidden sm:inline">View Contract</span>
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 sm:mr-2" />
                      <span className="hidden sm:inline">No Contract</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="p-4 sm:p-8">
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
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-lg">Project Overview</h3>
                  <Button size="sm" variant="outline" onClick={openEditDialog}>
                    <Pencil className="h-4 w-4 mr-2" />
                    Edit
                  </Button>
                </div>
                <div className="space-y-4 text-sm">
                  <div>
                    <h4 className="font-medium mb-2">Objective</h4>
                    <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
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

      {/* Edit Overview Dialog */}
      <Dialog open={isEditingOverview} onOpenChange={setIsEditingOverview}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Project Overview</DialogTitle>
            <DialogDescription>
              Update the project information below
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-title">Project Title</Label>
              <Input
                id="edit-title"
                value={editedTitle}
                onChange={(e) => setEditedTitle(e.target.value)}
                placeholder="Enter project title"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-client">Client Name</Label>
              <Input
                id="edit-client"
                value={editedClient}
                onChange={(e) => setEditedClient(e.target.value)}
                placeholder="Enter client name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={editedDescription}
                onChange={(e) => setEditedDescription(e.target.value)}
                placeholder="Enter project description"
                rows={4}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-due-date">Due Date</Label>
              <Input
                id="edit-due-date"
                type="date"
                value={editedDueDate}
                onChange={(e) => setEditedDueDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-contract">Contract Document</Label>
              <div className="space-y-2">
                {project?.contract_url && (
                  <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm flex-1">Current contract uploaded</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => window.open(project.contract_url!, '_blank')}
                    >
                      View
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleRemoveContract}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <input
                    ref={contractInputRef}
                    type="file"
                    id="edit-contract"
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
                    <Upload className="h-4 w-4 mr-2" />
                    {contractFile ? "Change Contract" : project?.contract_url ? "Replace Contract" : "Upload Contract"}
                  </Button>
                </div>
                {contractFile && (
                  <p className="text-xs text-muted-foreground">
                    New file: {contractFile.name}
                  </p>
                )}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditingOverview(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveOverview} disabled={uploadingContract}>
              {uploadingContract ? "Uploading..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProjectDetail;
123r4u