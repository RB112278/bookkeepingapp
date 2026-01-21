'use client';

import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, File, X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

interface ReceiptUploaderProps {
  onUpload: (files: File[]) => Promise<void>;
  disabled?: boolean;
  maxFiles?: number;
}

interface UploadingFile {
  file: File;
  progress: number;
  status: 'uploading' | 'complete' | 'error';
  error?: string;
}

export function ReceiptUploader({
  onUpload,
  disabled = false,
  maxFiles = 10,
}: ReceiptUploaderProps) {
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (acceptedFiles.length === 0) return;

      setIsUploading(true);
      setUploadingFiles(
        acceptedFiles.map((file) => ({
          file,
          progress: 0,
          status: 'uploading' as const,
        }))
      );

      try {
        // Simulate progress for better UX
        const progressInterval = setInterval(() => {
          setUploadingFiles((prev) =>
            prev.map((f) =>
              f.status === 'uploading' && f.progress < 90
                ? { ...f, progress: f.progress + 10 }
                : f
            )
          );
        }, 200);

        await onUpload(acceptedFiles);

        clearInterval(progressInterval);

        setUploadingFiles((prev) =>
          prev.map((f) => ({ ...f, progress: 100, status: 'complete' as const }))
        );

        // Clear completed files after a delay
        setTimeout(() => {
          setUploadingFiles([]);
        }, 2000);
      } catch (error) {
        setUploadingFiles((prev) =>
          prev.map((f) => ({
            ...f,
            status: 'error' as const,
            error: error instanceof Error ? error.message : 'Upload failed',
          }))
        );
      } finally {
        setIsUploading(false);
      }
    },
    [onUpload]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.webp', '.heic'],
      'application/pdf': ['.pdf'],
    },
    maxFiles,
    disabled: disabled || isUploading,
  });

  const removeFile = (index: number) => {
    setUploadingFiles((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-4">
      <div
        {...getRootProps()}
        className={cn(
          'relative flex min-h-[200px] cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 transition-colors',
          isDragActive
            ? 'border-primary bg-primary/5'
            : 'border-muted-foreground/25 hover:border-primary/50',
          (disabled || isUploading) && 'cursor-not-allowed opacity-50'
        )}
      >
        <input {...getInputProps()} />
        <Upload className="mb-4 h-10 w-10 text-muted-foreground" />
        {isDragActive ? (
          <p className="text-center text-lg font-medium">Drop your receipts here...</p>
        ) : (
          <>
            <p className="text-center text-lg font-medium">
              Drag & drop receipts here
            </p>
            <p className="mt-2 text-center text-sm text-muted-foreground">
              or click to browse
            </p>
            <p className="mt-1 text-center text-xs text-muted-foreground">
              Supports JPEG, PNG, WebP, HEIC, and PDF (max 50MB)
            </p>
          </>
        )}
      </div>

      {uploadingFiles.length > 0 && (
        <div className="space-y-2">
          {uploadingFiles.map((uploadingFile, index) => (
            <div
              key={index}
              className="flex items-center gap-3 rounded-lg border p-3"
            >
              <File className="h-8 w-8 text-muted-foreground" />
              <div className="flex-1 min-w-0">
                <p className="truncate text-sm font-medium">
                  {uploadingFile.file.name}
                </p>
                {uploadingFile.status === 'uploading' && (
                  <Progress value={uploadingFile.progress} className="mt-1 h-1" />
                )}
                {uploadingFile.status === 'complete' && (
                  <p className="text-xs text-green-600">Upload complete</p>
                )}
                {uploadingFile.status === 'error' && (
                  <p className="text-xs text-destructive">{uploadingFile.error}</p>
                )}
              </div>
              {uploadingFile.status === 'uploading' ? (
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              ) : (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => removeFile(index)}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
