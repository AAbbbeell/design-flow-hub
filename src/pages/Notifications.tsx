import { Sidebar } from "@/components/Sidebar";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Link } from "react-router-dom";
import { MessageSquare, Search, FileText, Upload, Menu } from "lucide-react";
import { useState } from "react";

const Notifications = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { data: activitiesData, isLoading, error } = useQuery({
    queryKey: ['all-activities'],
    queryFn: async () => {
      // Fetch messages
      const { data: messages, error: msgError } = await supabase
        .from('messages')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (msgError) {
        console.error('Error fetching messages:', msgError);
        throw msgError;
      }

      // Fetch feedback
      const { data: feedback, error: feedbackError } = await supabase
        .from('feedback')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (feedbackError) {
        console.error('Error fetching feedback:', feedbackError);
      }

      // Fetch files
      const { data: files, error: filesError } = await supabase
        .from('files')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (filesError) {
        console.error('Error fetching files:', filesError);
      }

      // Get unique project IDs and user IDs
      const allProjectIds = new Set();
      const allUserIds = new Set();
      
      messages?.forEach(m => {
        if (m.project_id) allProjectIds.add(m.project_id);
        if (m.sender_id) allUserIds.add(m.sender_id);
      });
      feedback?.forEach(f => {
        if (f.project_id) allProjectIds.add(f.project_id);
        if (f.client_id) allUserIds.add(f.client_id);
      });
      files?.forEach(f => {
        if (f.project_id) allProjectIds.add(f.project_id);
        if (f.uploaded_by) allUserIds.add(f.uploaded_by);
      });

      const projectIds = Array.from(allProjectIds) as string[];
      const userIds = Array.from(allUserIds) as string[];

      // Fetch projects
      const { data: projects } = await supabase
        .from('projects')
        .select('id, title, client_name')
        .in('id', projectIds);

      // Fetch profiles
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', userIds);

      // Create lookup maps
      const projectMap = new Map(projects?.map(p => [p.id, p]) || []);
      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

      // Transform all activities into a unified format
      const allActivities = [];

      // Add messages
      messages?.forEach(msg => {
        allActivities.push({
          id: msg.id,
          type: 'message',
          content: msg.content,
          created_at: msg.created_at,
          project_id: msg.project_id,
          user_id: msg.sender_id,
          user_type: msg.sender_type,
          project: projectMap.get(msg.project_id),
          profile: profileMap.get(msg.sender_id)
        });
      });

      // Add feedback
      feedback?.forEach(fb => {
        allActivities.push({
          id: fb.id,
          type: 'feedback',
          content: fb.content,
          stage: fb.stage,
          status: fb.status,
          admin_response: fb.admin_response,
          created_at: fb.created_at,
          project_id: fb.project_id,
          user_id: fb.client_id,
          user_type: 'client',
          project: projectMap.get(fb.project_id),
          profile: profileMap.get(fb.client_id)
        });
      });

      // Add files
      files?.forEach(file => {
        allActivities.push({
          id: file.id,
          type: 'file',
          content: file.name,
          file_size: file.size_bytes,
          file_type: file.file_type,
          created_at: file.created_at,
          project_id: file.project_id,
          user_id: file.uploaded_by,
          user_type: 'admin',
          project: projectMap.get(file.project_id),
          profile: profileMap.get(file.uploaded_by)
        });
      });

      // Sort all activities by created_at descending
      allActivities.sort((a, b) => 
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );

      return allActivities;
    },
  });

  // Simple search filter
  const filteredActivities = activitiesData?.filter((activity: any) => {
    if (!searchQuery) return true;
    return activity.content?.toLowerCase().includes(searchQuery.toLowerCase()) ||
           activity.project?.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
           activity.project?.client_name?.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className="flex min-h-screen">
      <Sidebar mobileOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
      
      <main className="flex-1 lg:ml-64">
        {/* Header */}
        <header className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border">
          <div className="px-4 sm:px-8 py-6">
            {/* Mobile header */}
            <div className="flex items-center gap-3 mb-4 lg:hidden">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="p-2 hover:bg-secondary rounded-lg shrink-0"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <MessageSquare className="h-6 w-6 text-primary shrink-0" />
                <h1 className="text-xl font-bold">Notifications</h1>
              </div>
            </div>
            
            <p className="text-xs text-muted-foreground text-center mb-4 lg:hidden">
              Messages, feedback, and file uploads from your projects
            </p>
            
            {/* Desktop header */}
            <div className="hidden lg:flex items-center gap-3 mb-4">
              <MessageSquare className="h-8 w-8 text-primary" />
              <div>
                <h1 className="text-3xl font-bold">Notifications</h1>
                <p className="text-muted-foreground text-sm">
                  Messages, feedback, and file uploads from your projects
                </p>
              </div>
            </div>

            {/* Search */}
            <div className="flex items-center gap-3 mt-4">
              <div className="relative flex-1 sm:max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search activities..."
                  className="pl-9"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="p-4 sm:p-8">
          {error ? (
            <div className="text-center py-12">
              <div className="text-destructive mb-2 font-semibold">Error loading activities</div>
              <div className="text-sm text-muted-foreground">{String(error)}</div>
            </div>
          ) : isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-muted-foreground">Loading activities...</div>
            </div>
          ) : filteredActivities && filteredActivities.length > 0 ? (
            <div className="space-y-3 w-full max-w-4xl mx-auto">
              {/* Results count */}
              <div className="text-sm text-muted-foreground mb-4">
                Showing {filteredActivities.length} activit{filteredActivities.length !== 1 ? 'ies' : 'y'}
              </div>

              {/* Activities List */}
              {filteredActivities.map((activity: any) => (
                <Card 
                  key={`${activity.type}-${activity.id}`}
                  className="p-4 sm:p-5 hover:shadow-md hover:border-primary/20 transition-all"
                >
                  <div className="flex gap-3 sm:gap-4">
                    {/* Icon/Avatar */}
                    {activity.type === 'message' ? (
                      <Avatar className="h-10 w-10 shrink-0">
                        <AvatarFallback className={`${
                          activity.user_type === 'admin' 
                            ? 'bg-gradient-hero text-white' 
                            : 'bg-secondary'
                        }`}>
                          {activity.profile?.full_name?.charAt(0)?.toUpperCase() || 
                           activity.profile?.email?.charAt(0)?.toUpperCase() || 
                           activity.user_id?.charAt(0)?.toUpperCase() || 
                           'U'}
                        </AvatarFallback>
                      </Avatar>
                    ) : activity.type === 'feedback' ? (
                      <div className="h-10 w-10 shrink-0 rounded-full bg-orange-500/10 flex items-center justify-center">
                        <FileText className="h-5 w-5 text-orange-600" />
                      </div>
                    ) : (
                      <div className="h-10 w-10 shrink-0 rounded-full bg-blue-500/10 flex items-center justify-center">
                        <Upload className="h-5 w-5 text-blue-600" />
                      </div>
                    )}
                    
                    <div className="flex-1 min-w-0">
                      {/* Header */}
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-semibold text-sm">
                              {activity.profile?.full_name || 
                               activity.profile?.email || 
                               (activity.user_type === 'client' ? activity.project?.client_name : null) ||
                               activity.user_id || 
                               'User'}
                            </p>
                            {activity.user_type === 'admin' && (
                              <Badge variant="secondary" className="bg-primary/10 text-primary text-xs">
                                Admin
                              </Badge>
                            )}
                            {activity.user_type === 'client' && (
                              <Badge variant="secondary" className="text-xs">
                                Client
                              </Badge>
                            )}
                            {activity.type === 'message' && (
                              <Badge variant="outline" className="text-xs">
                                <MessageSquare className="h-3 w-3 mr-1" />
                                Message
                              </Badge>
                            )}
                            {activity.type === 'feedback' && (
                              <Badge variant="outline" className="text-xs bg-orange-500/10 text-orange-700 border-orange-200">
                                <FileText className="h-3 w-3 mr-1" />
                                Feedback
                              </Badge>
                            )}
                            {activity.type === 'file' && (
                              <Badge variant="outline" className="text-xs bg-blue-500/10 text-blue-700 border-blue-200">
                                <Upload className="h-3 w-3 mr-1" />
                                File Upload
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-2 flex-wrap">
                            {activity.project ? (
                              <>
                                <Badge variant="outline" className="text-xs">
                                  {activity.project.title}
                                </Badge>
                                {activity.project.client_name && (
                                  <>
                                    <span className="text-xs text-muted-foreground">•</span>
                                    <span className="text-xs text-muted-foreground">
                                      {activity.project.client_name}
                                    </span>
                                  </>
                                )}
                              </>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                Project ID: {activity.project_id}
                              </span>
                            )}
                            {activity.type === 'feedback' && activity.stage && (
                              <>
                                <span className="text-xs text-muted-foreground">•</span>
                                <span className="text-xs text-muted-foreground">
                                  Stage: {activity.stage}
                                </span>
                              </>
                            )}
                            {activity.type === 'feedback' && activity.status && (
                              <Badge 
                                variant="secondary" 
                                className={`text-xs ${
                                  activity.status === 'resolved' 
                                    ? 'bg-green-500/10 text-green-700' 
                                    : activity.status === 'in-progress'
                                    ? 'bg-blue-500/10 text-blue-700'
                                    : 'bg-yellow-500/10 text-yellow-700'
                                }`}
                              >
                                {activity.status}
                              </Badge>
                            )}
                          </div>
                        </div>
                        
                        {/* Timestamp */}
                        <div className="text-xs text-muted-foreground whitespace-nowrap text-right">
                          {activity.created_at ? (
                            <>
                              {format(new Date(activity.created_at), 'MMM dd, yyyy')}
                              <br />
                              <span className="text-[10px]">
                                {format(new Date(activity.created_at), 'h:mm a')}
                              </span>
                            </>
                          ) : (
                            'No date'
                          )}
                        </div>
                      </div>
                      
                      {/* Activity Content */}
                      <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap">
                        {activity.content}
                      </p>

                      {/* Admin Response for Feedback */}
                      {activity.type === 'feedback' && activity.admin_response && (
                        <div className="mt-3 p-3 bg-primary/5 rounded-lg border border-primary/10">
                          <p className="text-xs font-semibold text-primary mb-1">Admin Response:</p>
                          <p className="text-sm text-foreground/80 whitespace-pre-wrap">
                            {activity.admin_response}
                          </p>
                        </div>
                      )}

                      {/* View Project Link */}
                      {activity.project_id && (
                        <Link 
                          to={`/project/${activity.project_id}`}
                          className="inline-block mt-2 text-xs text-primary hover:underline"
                        >
                          View project →
                        </Link>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
              <p className="text-muted-foreground text-lg font-medium mb-2">
                {searchQuery ? "No activities found" : "No activities yet"}
              </p>
              <p className="text-sm text-muted-foreground">
                {searchQuery
                  ? "Try adjusting your search"
                  : "Messages, feedback, and files from your projects will appear here"}
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Notifications;