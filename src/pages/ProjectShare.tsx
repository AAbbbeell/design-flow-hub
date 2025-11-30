import { MessageThread } from "@/components/MessageThread";
import { FeedbackCard } from "@/components/FeedbackCard";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download, Upload } from "lucide-react";
import { useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatDistanceToNow } from "date-fns";

const mockMessages = [
  {
    id: "1",
    sender: "Design Admin",
    senderType: "admin" as const,
    content: "Hi! I've uploaded the initial concepts for your review.",
    timestamp: "2 hours ago",
  },
  {
    id: "2",
    sender: "You",
    senderType: "client" as const,
    content: "Thanks! I like concept B. Could we try warmer colors?",
    timestamp: "1 hour ago",
  },
];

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
  const projectId = params.id ?? "1";

  // Fetch messages from Supabase
  const { data: messagesData = [], refetch: refetchMessages } = useQuery({
    queryKey: ['messages', projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('messages')
        .select('*, profiles(full_name, email)')
        .eq('project_id', projectId)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Error loading messages:', error);
        return [];
      }

      return (data || []).map((msg: any) => ({
        id: msg.id,
        sender: msg.profiles?.full_name || msg.profiles?.email || 'Unknown User',
        senderType: msg.sender_type === 'admin' ? ('admin' as const) : ('client' as const),
        content: msg.content,
        timestamp: msg.created_at ? formatDistanceToNow(new Date(msg.created_at), { addSuffix: true }) : 'unknown time',
      }));
    },
  });

  return (
    <main className="max-w-4xl mx-auto p-8">
      <header className="mb-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl font-bold">Brand Identity Redesign</h1>
              <Badge className="bg-primary/10 text-primary">Client View</Badge>
            </div>
            <p className="text-muted-foreground mb-4">This link is viewable by anyone with the URL. Project ID: {projectId}</p>

            <div className="flex items-center gap-6 text-sm">
              <div>
                <span className="text-muted-foreground">Client: </span>
                <span className="font-medium">TechStart Inc.</span>
              </div>
              <div>
                <span className="text-muted-foreground">Stage: </span>
                <span className="font-medium">Concept Development</span>
              </div>
              <div>
                <span className="text-muted-foreground">Due: </span>
                <span className="font-medium">Dec 15, 2025</span>
              </div>
              <div>
                <span className="text-muted-foreground">Progress: </span>
                <span className="font-medium">65%</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost">View Contract</Button>
          </div>
        </div>
      </header>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="bg-muted">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="messages">Messages</TabsTrigger>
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
                  Complete brand identity redesign including logo, color palette, typography system,
                  and brand guidelines. The new identity should reflect modern tech aesthetics while
                  maintaining approachability.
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
              {[
                { stage: "Discovery & Research", status: "completed", date: "Nov 15 - Nov 22" },
                { stage: "Concept Development", status: "active", date: "Nov 23 - Dec 10" },
                { stage: "Design Refinement", status: "upcoming", date: "Dec 11 - Dec 18" },
                { stage: "Final Delivery", status: "upcoming", date: "Dec 19 - Dec 22" },
              ].map((phase, i) => (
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
              ))}
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="messages">
          <MessageThread messages={messagesData} projectId={projectId} onMessageSent={() => refetchMessages()} />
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
              <button className="inline-flex items-center px-3 py-1 rounded border border-border text-sm" aria-disabled>
                <Upload className="h-4 w-4 mr-2" />
                Upload Disabled
              </button>
            </div>
            <div className="space-y-3">
              {mockFiles.map((file, i) => (
                <div key={i} className="flex items-center justify-between p-4 rounded-lg border border-border">
                  <div className="flex-1">
                    <p className="font-medium text-sm">{file.name}</p>
                    <p className="text-xs text-muted-foreground">{file.size} • {file.date}</p>
                  </div>
                  <a className="text-sm inline-flex items-center" href="#" onClick={(e) => e.preventDefault()}>
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </a>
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

