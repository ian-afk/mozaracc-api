import {
  BadRequestException,
  FileTypeValidator,
  Injectable,
  PayloadTooLargeException,
  PipeTransform,
} from '@nestjs/common';
import { extname } from 'node:path';

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export const MIME_BY_EXTENSION: Readonly<Record<string, string>> = {
  '.pdf': 'application/pdf',
  '.csv': 'text/csv',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

@Injectable()
export class UploadValidationPipe implements PipeTransform<
  Express.Multer.File | undefined
> {
  async transform(file: Express.Multer.File | undefined) {
    if (!file || !Buffer.isBuffer(file.buffer) || !file.buffer.length) {
      throw new BadRequestException('A nonempty file is required');
    }

    if (file.buffer.length > MAX_UPLOAD_BYTES) {
      throw new PayloadTooLargeException('Maximum file size is 10 MiB');
    }

    const extension = extname(file.originalname).toLowerCase();
    const expectedMimeType = MIME_BY_EXTENSION[extension];

    if (!expectedMimeType) {
      throw new BadRequestException(
        'Only PDF, CSV, and XLSX files are allowed',
      );
    }

    if (
      file.originalname.length > 255 ||
      Array.from(file.originalname).some(
        (character) =>
          character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127,
      )
    ) {
      throw new BadRequestException(
        'Filename is too long or contains control characters',
      );
    }

    if (extension === '.csv') {
      this.validateCsv(file.buffer);
    } else {
      const validator = new FileTypeValidator({
        fileType: new RegExp(
          '^' + expectedMimeType.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$',
        ),
      });
      if (!(await validator.isValid(file))) {
        throw new BadRequestException(
          'File content does not match its extension',
        );
      }
    }
    return { ...file, mimetype: expectedMimeType };
  }

  private validateCsv(buffer: Buffer): void {
    let text: string;
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
    } catch {
      throw new BadRequestException('CSV files must contain valid UTF-8 text');
    }
    if (
      !text.trim() ||
      /^\s*(?:%PDF-|<(?:!doctype|html|script|svg|\?xml|\?php))/i.test(text)
    ) {
      throw new BadRequestException('File content is not supported CSV text');
    }
    for (const character of text) {
      const code = character.charCodeAt(0);
      if (
        (code < 32 &&
          character !== '\t' &&
          character !== '\r' &&
          character !== '\n') ||
        code === 127
      ) {
        throw new BadRequestException(
          'CSV files cannot contain binary control characters',
        );
      }
    }
  }
}
