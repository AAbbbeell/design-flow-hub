import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Copy, Link as LinkIcon, RefreshCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface ShareableLinkProps {
  projectId: string;
  accessToken: string;
  onTokenRegenerated: (newToken: string) => void;
}

export const ShareableLink = ({ projectId, accessToken, onTokenRegenerated }: ShareableLinkProps) => {
  const { toast } = useToast();
  const [regenerating, setRegenerating] = useState(false);
  const portalUrl = `${window.location.origin}/portal/${accessToken}`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(portalUrl);
    toast({
      title: 'Link copied!',
      description: 'Portal link has been copied to clipboard',
    });
  };

  const regenerateToken = async () => {
    setRegenerating(true);
    try {
      const { data, error } = await supabase.rpc('regenerate_project_access_token', {
        project_id: projectId,
      });

      if (error) throw error;

      onTokenRegenerated(data);
      toast({
        title: 'Link regenerated',
        description: 'A new portal link has been generated. The old link is now invalid.',
      });
    } catch (error) {
      console.error('Error regenerating token:', error);
      toast({
        title: 'Error',
        description: 'Failed to regenerate link. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <LinkIcon className="h-4 w-4 mr-2" />
          Share Portal
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Client Portal Link</DialogTitle>
          <DialogDescription>
            Share this link with your client for passwordless access to their project portal.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Input value={portalUrl} readOnly className="font-mono text-sm" />
            <Button size="icon" variant="outline" onClick={copyToClipboard}>
              <Copy className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
              Need a new link?
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={regenerateToken}
              disabled={regenerating}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${regenerating ? 'animate-spin' : ''}`} />
              Regenerate
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};