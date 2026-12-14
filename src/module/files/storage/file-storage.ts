import type { Readable } from 'node:stream';

export const FILE_STORAGE = Symbol('FILE_STORAGE');

export interface FileStorage {
  put(buffer: Buffer): Promise<string>;
  openRead(key: string): Promise<{ stream: Readable; size: number }>;
  remove(key: string): Promise<void>;
}
