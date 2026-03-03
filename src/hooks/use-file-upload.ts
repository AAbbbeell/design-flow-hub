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
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadFile = async (file: File) => {
    setUploading(true);
    try {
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

      toast({
        title: "File uploaded",
        description: `${file.name} has been uploaded successfully.`,
      });

      onSuccess?.();
    } catch (error: any) {
      console.error('Upload error:', error);
      toast({
        title: "Upload failed",
        description: error.message || "Failed to upload file",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      // Upload all selected files
      for (let i = 0; i < files.length; i++) {
        await uploadFile(files[i]);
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
    fileInputRef,
    handleFileUpload,
    deleteFile,
  };
}
