import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, X, Upload } from "lucide-react";
import { format } from "date-fns";
import { useProjectFiles } from "@/hooks/use-project-files";
import { useFileUpload } from "@/hooks/use-file-upload";
import { formatFileSize } from "@/utils/formatters";
import type { ProjectFile } from "@/types/project";

interface FilesTabContentProps {
  projectId: string;
  canUpload?: boolean;
}

export function FilesTabContent({ projectId, canUpload = false }: FilesTabContentProps) {
  const { data: filesData = [], refetch } = useProjectFiles(projectId);
  const { uploading, uploadProgress, fileInputRef, handleFileUpload, deleteFile } = useFileUpload({
    projectId,
    onSuccess: () => refetch(),
  });

  const handleDownload = async (fileUrl: string, fileName: string) => {
    try {
      const response = await fetch(fileUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Download error:', error);
      // Fallback to opening in new tab
      window.open(fileUrl, '_blank');
    }
  };

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-semibold text-lg">Project Files</h3>
        {canUpload && (
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.gif,.svg,.zip,.rar,.txt,.xls,.xlsx,.ppt,.pptx"
              className="hidden"
              onChange={handleFileUpload}
              multiple
            />
            <Button
              size="sm"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              <Upload className="h-4 w-4 mr-2" />
              {uploading 
                ? `Uploading ${uploadProgress.current}/${uploadProgress.total}...` 
                : "Upload File"}
            </Button>
          </div>
        )}
      </div>

      <div className="space-y-3">
        {filesData.length > 0 ? (
          filesData.map((file: ProjectFile) => (
            <div
              key={file.id}
              className="flex items-center justify-between p-4 rounded-lg border border-border hover:bg-secondary/50 transition-colors"
            >
              <div className="flex-1">
                <p className="font-medium text-sm">{file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(file.size_bytes || 0)} •{' '}
                  {file.created_at ? format(new Date(file.created_at), 'MMM dd, yyyy') : 'Unknown date'}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDownload(file.file_url, file.name)}
                >
                  <Download className="h-4 w-4" />
                </Button>
                {canUpload && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => deleteFile(file.id, file.file_url, refetch)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted-foreground text-center py-8">
            {canUpload ? 'No files uploaded yet. Click "Upload File" to add files.' : 'No files available yet.'}
          </p>
        )}
      </div>
    </Card>
  );
}