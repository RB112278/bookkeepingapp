import { createClient } from '@/lib/supabase/client';

export type FileType = 'pdf' | 'image';

export interface UploadResult {
  success: boolean;
  path?: string;
  url?: string;
  fileType?: FileType;
  error?: string;
}

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'];
const ALLOWED_PDF_TYPES = ['application/pdf'];
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

export function getFileType(mimeType: string): FileType | null {
  if (ALLOWED_IMAGE_TYPES.includes(mimeType)) {
    return 'image';
  }
  if (ALLOWED_PDF_TYPES.includes(mimeType)) {
    return 'pdf';
  }
  return null;
}

export function validateFile(file: File): { valid: boolean; error?: string } {
  // Check file size
  if (file.size > MAX_FILE_SIZE) {
    return { valid: false, error: 'File size must be less than 50MB' };
  }

  // Check file type
  const fileType = getFileType(file.type);
  if (!fileType) {
    return {
      valid: false,
      error: 'Invalid file type. Please upload a JPEG, PNG, WebP, HEIC, or PDF file.',
    };
  }

  return { valid: true };
}

export function generateStoragePath(
  userId: string,
  bucket: 'receipts' | 'statements',
  filename: string
): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const uuid = crypto.randomUUID();
  const sanitizedFilename = filename.replace(/[^a-zA-Z0-9.-]/g, '_');

  return `${userId}/${year}/${month}/${uuid}_${sanitizedFilename}`;
}

export async function uploadFile(
  file: File,
  bucket: 'receipts' | 'statements',
  userId: string
): Promise<UploadResult> {
  // Validate file
  const validation = validateFile(file);
  if (!validation.valid) {
    return { success: false, error: validation.error };
  }

  const supabase = createClient();
  const path = generateStoragePath(userId, bucket, file.name);
  const fileType = getFileType(file.type);

  // Upload to Supabase Storage
  const { data, error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  // Get public URL
  const {
    data: { publicUrl },
  } = supabase.storage.from(bucket).getPublicUrl(data.path);

  return {
    success: true,
    path: data.path,
    url: publicUrl,
    fileType: fileType!,
  };
}

export async function deleteFile(
  path: string,
  bucket: 'receipts' | 'statements'
): Promise<{ success: boolean; error?: string }> {
  const supabase = createClient();

  const { error } = await supabase.storage.from(bucket).remove([path]);

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

export async function getSignedUrl(
  path: string,
  bucket: 'receipts' | 'statements',
  expiresIn: number = 3600
): Promise<{ url?: string; error?: string }> {
  const supabase = createClient();

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, expiresIn);

  if (error) {
    return { error: error.message };
  }

  return { url: data.signedUrl };
}
