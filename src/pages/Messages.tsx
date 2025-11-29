import { Sidebar } from "@/components/Sidebar";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import { MessageSquare } from "lucide-react";

const Messages = () => {
  const { data: messagesData, isLoading } = useQuery({
    queryKey: ['all-messages'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          projects:project_id (
            id,
            title,
            client_name
          ),
          profiles:sender_id (
            full_name,
            email
          )
        `)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      
      <main className="flex-1 ml-64">
        {/* Header */}
        <header className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border">
          <div className="px-8 py-6">
            <div className="flex items-center gap-3">
              <MessageSquare className="h-8 w-8 text-primary" />
              <div>
                <h1 className="text-3xl font-bold">Messages</h1>
                <p className="text-muted-foreground">
                  All messages from your project boards
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="p-8">
          {isLoading ? (
            <div className="text-muted-foreground">Loading messages...</div>
          ) : messagesData && messagesData.length > 0 ? (
            <div className="space-y-4 max-w-4xl">
              {messagesData.map((message: any) => (
                <Link 
                  key={message.id}
                  to={`/project/${message.project_id}`}
                >
                  <Card className="p-6 hover:shadow-md transition-shadow">
                    <div className="flex gap-4">
                      <Avatar>
                        <AvatarFallback className="bg-gradient-hero text-white">
                          {message.profiles?.full_name?.charAt(0) || message.profiles?.email?.charAt(0) || '?'}
                        </AvatarFallback>
                      </Avatar>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <div>
                            <p className="font-semibold">
                              {message.profiles?.full_name || message.profiles?.email || 'Unknown User'}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="outline" className="text-xs">
                                {message.projects?.title || 'Unknown Project'}
                              </Badge>
                              {message.projects?.client_name && (
                                <span className="text-xs text-muted-foreground">
                                  • {message.projects.client_name}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="text-sm text-muted-foreground whitespace-nowrap">
                            {format(new Date(message.created_at), 'MMM dd, yyyy • h:mm a')}
                          </div>
                        </div>
                        
                        <p className="text-sm text-foreground/80 line-clamp-2">
                          {message.content}
                        </p>
                      </div>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No messages yet</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Messages;
