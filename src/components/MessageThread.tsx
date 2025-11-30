import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Message {
  id: string;
  sender: string;
  senderType: "admin" | "client";
  content: string;
  timestamp: string;
}

interface MessageThreadProps {
  messages: Message[];
  projectId: string;
  onMessageSent?: () => void;
  forceClientMode?: boolean; // When true, always send as client
}

export const MessageThread = ({ messages: initialMessages, projectId, onMessageSent, forceClientMode = false }: MessageThreadProps) => {
  const [newMessage, setNewMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const { toast } = useToast();

  // Check if user is admin (but will be overridden if forceClientMode is true)
  useEffect(() => {
    async function checkAdminStatus() {
      // If forceClientMode is true, always set as client
      if (forceClientMode) {
        setIsAdmin(false);
        setUserEmail("Client User");
        return;
      }

      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        setUserEmail(user.email || "");
        
        // Get user profile to check role
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single();
        
        // Check if user is admin by role or by specific email domains
        const adminEmails = ['admin@designhub.co', 'emekuabel@gmail.com']; // Add your admin emails
        const isAdminByEmail = user.email ? adminEmails.includes(user.email) : false;
        const isAdminByRole = profile?.role === 'admin';
        
        setIsAdmin(isAdminByEmail || isAdminByRole);
        
        console.log('User admin status:', { 
          email: user.email, 
          role: profile?.role, 
          isAdmin: isAdminByEmail || isAdminByRole 
        });
      }
    }
    
    checkAdminStatus();
  }, [forceClientMode]);

  const handleSend = async () => {
    if (!newMessage.trim()) return;
    
    setIsSending(true);
    try {
      // For client mode (ProjectShare), we don't need authentication
      // Messages will be sent anonymously as client
      let userId = null;
      
      if (!forceClientMode) {
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          throw new Error("You must be logged in to send messages");
        }
        userId = user.id;
      }

      const { error } = await supabase
        .from('messages')
        .insert({
          project_id: projectId,
          content: newMessage.trim(),
          sender_id: userId,
          sender_type: forceClientMode ? 'client' : (isAdmin ? 'admin' : 'client'),
        });
      
      if (error) throw error;
      
      setNewMessage("");
      toast({
        title: "Message sent",
        description: `Your message has been sent as ${isAdmin ? 'Admin' : 'Client'}.`,
      });
      
      // Call refetch to get fresh data from Supabase
      onMessageSent?.();
    } catch (err: any) {
      console.error("Error sending message:", err);
      toast({
        title: "Error",
        description: err.message || "Failed to send message. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Messages */}
      <div className="space-y-4">
        {initialMessages.map((message) => (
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
              <div className="flex-1 space-y-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-medium text-sm">{message.sender}</span>
                  <span className="text-xs text-muted-foreground">
                    {message.timestamp}
                  </span>
                </div>
                <p className="text-sm leading-relaxed">{message.content}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Input */}
      <Card className="p-4">
        <div className="space-y-3">
          {/* Status indicator */}
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Sending as: <strong className={isAdmin ? "text-primary" : "text-foreground"}>
                {isAdmin ? "Admin" : "Client"}
              </strong>
            </span>
            {userEmail && (
              <span>{userEmail}</span>
            )}
          </div>
          
          <Textarea
            placeholder="Type your message..."
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            className="min-h-[100px] resize-none"
          />
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">
              Press Enter to send, Shift+Enter for new line
            </span>
            <Button
              onClick={handleSend}
              disabled={isSending || !newMessage.trim()}
              className="bg-gradient-hero hover:opacity-90"
            >
              <Send className="h-4 w-4 mr-2" />
              {isSending ? "Sending..." : "Send Message"}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};