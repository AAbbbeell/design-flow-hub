import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { MessageThread } from '@/components/MessageThread';
import { FeedbackCard } from '@/components/FeedbackCard';
import { Button } from '@/components/ui/button';
import { Loader2, FileText, Download } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface PortalData {
  project: {
    id: string;
    title: string;
    description: string;
    status: string;
    stage: string;
    due_date: string;
    created_at: string;
    updated_at: string;
  };
  messages: any[];
  feedback: any[];
  files: any[];
}

export default function ClientPortal() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<PortalData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const verifyAccess = async () => {
      if (!token) {
        setError('Invalid access link');
        setLoading(false);
        return;
      }

      try {
        const { data: result, error: fnError } = await supabase.functions.invoke(
          'verify-portal-access',
          {
            body: { token },
          }
        );

        if (fnError || !result) {
          console.error('Access verification failed:', fnError);
          setError('Invalid or expired access link');
          toast({
            title: 'Access Denied',
            description: 'This portal link is invalid or has expired.',
            variant: 'destructive',
          });
        } else {
          setData(result);
        }
      } catch (err) {
        console.error('Error verifying access:', err);
        setError('Unable to access portal');
      } finally {
        setLoading(false);
      }
    };

    verifyAccess();
  }, [token, toast]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              {error || 'Unable to load portal. Please check your access link.'}
            </p>
            <Button onClick={() => navigate('/')} className="w-full">
              Go to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { project, messages, feedback, files } = data;

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-6 max-w-7xl">
        {/* Header */}
        <div className="mb-8 space-y-4">
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <h1 className="text-3xl font-bold">{project.title}</h1>
              <p className="text-muted-foreground">{project.description}</p>
            </div>
            <div className="flex gap-2">
              <Badge variant={project.status === 'active' ? 'default' : 'secondary'}>
                {project.status}
              </Badge>
              <Badge variant="outline">{project.stage}</Badge>
            </div>
          </div>
          
          {project.due_date && (
            <p className="text-sm text-muted-foreground">
              Due Date: {new Date(project.due_date).toLocaleDateString()}
            </p>
          )}
        </div>

        {/* Tabs */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="messages">Messages ({messages.length})</TabsTrigger>
            <TabsTrigger value="feedback">Feedback ({feedback.length})</TabsTrigger>
            <TabsTrigger value="files">Files ({files.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Project Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h3 className="font-semibold mb-2">Status</h3>
                  <p className="text-muted-foreground capitalize">{project.status}</p>
                </div>
                <div>
                  <h3 className="font-semibold mb-2">Current Stage</h3>
                  <p className="text-muted-foreground capitalize">{project.stage}</p>
                </div>
                <div>
                  <h3 className="font-semibold mb-2">Description</h3>
                  <p className="text-muted-foreground">{project.description || 'No description provided'}</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="messages">
            <MessageThread messages={messages} isClient={true} />
          </TabsContent>

          <TabsContent value="feedback" className="space-y-4">
            {feedback.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  No feedback yet
                </CardContent>
              </Card>
            ) : (
              feedback.map((item) => (
                <FeedbackCard key={item.id} feedback={item} />
              ))
            )}
          </TabsContent>

          <TabsContent value="files" className="space-y-4">
            {files.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  No files available
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {files.map((file) => (
                  <Card key={file.id}>
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-start gap-3">
                        <FileText className="h-8 w-8 text-primary shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{file.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {file.file_type || 'Unknown type'}
                          </p>
                          {file.size_bytes && (
                            <p className="text-xs text-muted-foreground">
                              {(file.size_bytes / 1024).toFixed(2)} KB
                            </p>
                          )}
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={() => window.open(file.file_url, '_blank')}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}