'use client';

import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileText, Image, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

interface StatementUploaderProps {
  onUploadPDF: (file: File) => Promise<void>;
  onUploadCSV: (file: File) => Promise<void>;
  disabled?: boolean;
}

const ACCEPTED_FILE_TYPES = {
  'application/pdf': ['.pdf'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'text/csv': ['.csv'],
  'application/vnd.ms-excel': ['.csv'],
};

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export function StatementUploader({
  onUploadPDF,
  onUploadCSV,
  disabled = false,
}: StatementUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (acceptedFiles.length === 0) return;

      setIsUploading(true);
      try {
        for (const file of acceptedFiles) {
          const isCSV =
            file.type === 'text/csv' ||
            file.type === 'application/vnd.ms-excel' ||
            file.name.endsWith('.csv');

          if (isCSV) {
            await onUploadCSV(file);
          } else {
            await onUploadPDF(file);
          }
        }
      } finally {
        setIsUploading(false);
      }
    },
    [onUploadPDF, onUploadCSV]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED_FILE_TYPES,
    maxSize: MAX_FILE_SIZE,
    disabled: disabled || isUploading,
    multiple: true,
  });

  return (
    <Card>
      <CardContent className="p-6">
        <div
          {...getRootProps()}
          className={cn(
            'relative cursor-pointer rounded-lg border-2 border-dashed p-8 text-center transition-colors',
            isDragActive
              ? 'border-primary bg-primary/5'
              : 'border-muted-foreground/25 hover:border-primary/50',
            (disabled || isUploading) && 'cursor-not-allowed opacity-50'
          )}
        >
          <input {...getInputProps()} />
          <div className="flex flex-col items-center gap-4">
            {isUploading ? (
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
            ) : (
              <div className="flex items-center gap-2">
                <FileText className="h-10 w-10 text-muted-foreground" />
                <Image className="h-10 w-10 text-muted-foreground" />
              </div>
            )}
            <div className="space-y-2">
              <p className="text-lg font-medium">
                {isUploading
                  ? 'Processing...'
                  : isDragActive
                    ? 'Drop your files here'
                    : 'Drop your bank statements here'}
              </p>
              <p className="text-sm text-muted-foreground">
                PDF, JPG, PNG, or CSV up to 10MB
              </p>
            </div>
            <Button type="button" variant="secondary" disabled={disabled || isUploading}>
              <Upload className="mr-2 h-4 w-4" />
              Browse Files
            </Button>
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border p-4">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              <span className="font-medium">PDF / Image</span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              AI will extract transactions automatically from your bank statement
            </p>
          </div>
          <div className="rounded-lg border p-4">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-green-600" />
              <span className="font-medium">CSV Export</span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Import transactions from your bank&apos;s CSV export with column mapping
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
