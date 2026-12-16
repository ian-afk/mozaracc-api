import type { FileUploadPolicy } from '../../files/file-upload-policy';
import {
  MAX_UPLOAD_BYTES,
  MIME_BY_EXTENSION,
} from '../../files/pipe/upload-validation.pipe';

export const MAX_ESTIMATE_ATTACHMENTS = 2;
export const ESTIMATE_FILE_POLICY: FileUploadPolicy = {
  allowedMimeTypes: Object.values(MIME_BY_EXTENSION),
  unsupportedTypeMessage:
    'Only PDF, CSV, and XLSX files are allowed for estimate attachments',
};

export function estimateUploadPolicy(status: string, attachmentCount: number) {
  return {
    allowedExtensions: Object.keys(MIME_BY_EXTENSION),
    maxFileSize: MAX_UPLOAD_BYTES,
    maxAttachments: MAX_ESTIMATE_ATTACHMENTS,
    canUpload:
      !['APPROVED', 'CANCELLED'].includes(status.toUpperCase()) &&
      attachmentCount < MAX_ESTIMATE_ATTACHMENTS,
  };
}
