import { memoryStorage } from 'multer';
import { MAX_UPLOAD_BYTES } from './pipe/upload-validation.pipe';

export const FILE_UPLOAD_OPTIONS = {
  storage: memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
    fields: 0,
    fieldNameSize: 100,
  },
};
