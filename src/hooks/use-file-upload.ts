import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useState, useRef } from "react";

interface UseFileUploadOptions {
  projectId: string;
  onSuccess?: () => void;
}

/**
 * Hook to handle file upload operations
 */
export function useFileUpload({ projectId, onSuccess }: UseFileUploadOptions) {
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadSingleFile = async (file: File) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${projectId}/${Date.now()}.${fileExt}`;
    
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('project-files')
      .upload(fileName, file);

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from('project-files')
      .getPublicUrl(fileName);

    const { data: { user } } = await supabase.auth.getUser();

    const { error: dbError } = await supabase
      .from('files')
      .insert({
        project_id: projectId,
        name: file.name,
        file_url: publicUrl,
        file_type: file.type,
        size_bytes: file.size,
        uploaded_by: user?.id || null,
      });

    if (dbError) throw dbError;
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    const fileArray = Array.from(files);
    setUploadProgress({ current: 0, total: fileArray.length });
    let successCount = 0;
    let failedFiles: string[] = [];

    try {
      // Upload files sequentially
      for (let i = 0; i < fileArray.length; i++) {
        const file = fileArray[i];
        setUploadProgress({ current: i + 1, total: fileArray.length });
        
        try {
          await uploadSingleFile(file);
          successCount++;
          
          toast({
            title: "File uploaded",
            description: `${file.name} (${i + 1}/${fileArray.length})`,
          });
        } catch (error: any) {
          console.error(`Upload error for ${file.name}:`, error);
          failedFiles.push(file.name);
          
          toast({
            title: "Upload failed",
            description: `${file.name}: ${error.message || "Failed to upload"}`,
            variant: "destructive",
          });
        }
      }

      // Show summary if multiple files
      if (fileArray.length > 1) {
        toast({
          title: "Upload complete",
          description: `${successCount} of ${fileArray.length} files uploaded successfully.`,
        });
      }

      // Only call onSuccess if at least one file was uploaded
      if (successCount > 0) {
        onSuccess?.();
      }
    } finally {
      setUploading(false);
      setUploadProgress({ current: 0, total: 0 });
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const deleteFile = async (fileId: string, fileUrl: string, onDeleteSuccess?: () => void) => {
    try {
      const urlParts = fileUrl.split('/project-files/');
      const filePath = urlParts[1];

      if (filePath) {
        await supabase.storage
          .from('project-files')
          .remove([filePath]);
      }

      const { error } = await supabase
        .from('files')
        .delete()
        .eq('id', fileId);

      if (error) throw error;

      toast({
        title: "File deleted",
        description: "File has been removed successfully.",
      });

      onDeleteSuccess?.();
    } catch (error: any) {
      console.error('Delete error:', error);
      toast({
        title: "Delete failed",
        description: error.message || "Failed to delete file",
        variant: "destructive",
      });
    }
  };

  return {
    uploading,
    uploadProgress,
    fileInputRef,
    handleFileUpload,
    deleteFile,
  };
}
