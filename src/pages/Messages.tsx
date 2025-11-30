import { Sidebar } from "@/components/Sidebar";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Link } from "react-router-dom";
import { MessageSquare, Search } from "lucide-react";
import { useState } from "react";

const Messages = () => {
  const [searchQuery, setSearchQuery] = useState("");

  const { data: messagesData, isLoading, error } = useQuery({
    queryKey: ['all-messages'],
    queryFn: async () => {
      // First, get messages
      const { data: messages, error: msgError } = await supabase
        .from('messages')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (msgError) {
        console.error('Error fetching messages:', msgError);
        throw msgError;
      }

      if (!messages || messages.length === 0) return [];

      // Get unique project IDs and sender IDs
      const projectIds = [...new Set(messages.map(m => m.project_id).filter(Boolean))];
      const senderIds = [...new Set(messages.map(m => m.sender_id).filter(Boolean))];

      // Fetch projects
      const { data: projects } = await supabase
        .from('projects')
        .select('id, title, client_name')
        .in('id', projectIds);

      // Fetch profiles
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', senderIds);

      // Create lookup maps
      const projectMap = new Map(projects?.map(p => [p.id, p]) || []);
      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

      // Enrich messages with project and profile data
      return messages.map(msg => ({
        ...msg,
        project: projectMap.get(msg.project_id),
        profile: profileMap.get(msg.sender_id)
      }));
    },
  });

  // Simple search filter
  const filteredMessages = messagesData?.filter((message: any) => {
    if (!searchQuery) return true;
    return message.content?.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      
      <main className="flex-1 ml-64">
        {/* Header */}
        <header className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border">
          <div className="px-8 py-6">
            <div className="flex items-center gap-3 mb-4">
              <MessageSquare className="h-8 w-8 text-primary" />
              <div>
                <h1 className="text-3xl font-bold">Messages</h1>
                <p className="text-muted-foreground">
                  All messages from your projects
                </p>
              </div>
            </div>

            {/* Search */}
            <div className="flex items-center gap-3 mt-4">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search messages..."
                  className="pl-9"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="p-8">
          {error ? (
            <div className="text-center py-12">
              <div className="text-destructive mb-2 font-semibold">Error loading messages</div>
              <div className="text-sm text-muted-foreground">{String(error)}</div>
            </div>
          ) : isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-muted-foreground">Loading messages...</div>
            </div>
          ) : filteredMessages && filteredMessages.length > 0 ? (
            <div className="space-y-3 max-w-4xl">
              {/* Results count */}
              <div className="text-sm text-muted-foreground mb-4">
                Showing {filteredMessages.length} message{filteredMessages.length !== 1 ? 's' : ''}
              </div>

              {/* Messages List */}
              {filteredMessages.map((message: any) => (
                <Card 
                  key={message.id}
                  className="p-5 hover:shadow-md hover:border-primary/20 transition-all"
                >
                  <div className="flex gap-4">
                    {/* Avatar */}
                    <Avatar className="h-10 w-10 shrink-0">
                      <AvatarFallback className={`${
                        message.sender_type === 'admin' 
                          ? 'bg-gradient-hero text-white' 
                          : 'bg-secondary'
                      }`}>
                        {message.profile?.full_name?.charAt(0)?.toUpperCase() || 
                         message.profile?.email?.charAt(0)?.toUpperCase() || 
                         message.sender_id?.charAt(0)?.toUpperCase() || 
                         'U'}
                      </AvatarFallback>
                    </Avatar>
                    
                    <div className="flex-1 min-w-0">
                      {/* Header */}
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-semibold text-sm">
                              {message.profile?.full_name || 
                               message.profile?.email || 
                               message.sender_id || 
                               'Unknown User'}
                            </p>
                            {message.sender_type === 'admin' && (
                              <Badge variant="secondary" className="bg-primary/10 text-primary text-xs">
                                Admin
                              </Badge>
                            )}
                            {message.sender_type === 'client' && (
                              <Badge variant="secondary" className="text-xs">
                                Client
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-2 flex-wrap">
                            {message.project ? (
                              <>
                                <Badge variant="outline" className="text-xs">
                                  {message.project.title}
                                </Badge>
                                {message.project.client_name && (
                                  <>
                                    <span className="text-xs text-muted-foreground">•</span>
                                    <span className="text-xs text-muted-foreground">
                                      {message.project.client_name}
                                    </span>
                                  </>
                                )}
                              </>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                Project ID: {message.project_id}
                              </span>
                            )}
                          </div>
                        </div>
                        
                        {/* Timestamp */}
                        <div className="text-xs text-muted-foreground whitespace-nowrap text-right">
                          {message.created_at ? (
                            <>
                              {format(new Date(message.created_at), 'MMM dd, yyyy')}
                              <br />
                              <span className="text-[10px]">
                                {format(new Date(message.created_at), 'h:mm a')}
                              </span>
                            </>
                          ) : (
                            'No date'
                          )}
                        </div>
                      </div>
                      
                      {/* Message Content */}
                      <p className="text-sm text-foreground/90 leading-relaxed">
                        {message.content}
                      </p>

                      {/* View Project Link */}
                      {message.project_id && (
                        <Link 
                          to={`/project/${message.project_id}`}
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
                {searchQuery ? "No messages found" : "No messages yet"}
              </p>
              <p className="text-sm text-muted-foreground">
                {searchQuery
                  ? "Try adjusting your search"
                  : "Messages from your projects will appear here"}
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Messages;