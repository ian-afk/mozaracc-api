import { StreamableFile } from '@nestjs/common';
import type { Request, Response } from 'express';
import type { Readable } from 'node:stream';

export function streamDownload(
  file: { stream: Readable; size: number; mimeType: string; filename: string },
  request: Request,
  response: Response,
) {
  response.setHeader('Cache-Control', 'private, no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.attachment(file.filename);
  response.type(file.mimeType);
  const close = () => file.stream.destroy();
  response.once('close', close);
  file.stream.once('close', () => response.off('close', close));
  if (request.aborted) file.stream.destroy();
  return new StreamableFile(file.stream, {
    type: file.mimeType,
    length: file.size,
  });
}
