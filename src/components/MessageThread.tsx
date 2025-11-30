import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send } from "lucide-react";
import { useState } from "react";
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
}

export const MessageThread = ({ messages: initialMessages, projectId, onMessageSent }: MessageThreadProps) => {
  const [newMessage, setNewMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const { toast } = useToast();

  const handleSend = async () => {
    if (!newMessage.trim()) return;
    
    setIsSending(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from('messages')
        .insert({
          project_id: projectId,
          content: newMessage.trim(),
          sender_id: user?.id || 'anonymous',
          sender_type: 'client',
        });
      
      if (error) throw error;
      
      setNewMessage("");
      toast({
        title: "Message sent",
        description: "Your message has been sent successfully.",
      });
      
      // Call refetch to get fresh data from Supabase
      onMessageSent?.();
    } catch (err) {
      console.error("Error sending message:", err);
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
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
          <Textarea
            placeholder="Type your message..."
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            className="min-h-[100px] resize-none"
          />
          <div className="flex justify-end">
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
