export interface FileUploadPolicy {
  readonly allowedMimeTypes: readonly string[];
  readonly unsupportedTypeMessage: string;
}
