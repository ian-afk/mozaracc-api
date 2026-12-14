import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { constants } from 'node:fs';
import { mkdir, open, unlink } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import type { FileStorage } from './storage/file-storage';

@Injectable()
export class LocalFileStorageService implements FileStorage {
  private readonly root: string;

  constructor(config: ConfigService) {
    const configuredRoot = config.get<string>('FILE_STORAGE_ROOT');
    if (config.get<string>('NODE_ENV') === 'production' && !configuredRoot) {
      throw new Error(
        'Configure a private persistent FILE_STORAGE_ROOT before enabling uploads in production',
      );
    }
    this.root = resolve(configuredRoot ?? './private-uploads');
  }

  async put(buffer: Buffer): Promise<string> {
    await mkdir(this.root, { recursive: true, mode: 0o700 });
    const key = randomUUID();
    const path = this.pathFor(key);
    const handle = await open(path, 'wx', 0o600);

    try {
      await handle.writeFile(buffer);
    } catch (error) {
      await handle.close().catch(() => undefined);
      await unlink(path).catch(() => undefined);
      throw error;
    }

    await handle.close();
    return key;
  }

  async openRead(key: string) {
    const handle = await open(
      this.pathFor(key),
      constants.O_RDONLY | constants.O_NOFOLLOW,
    );

    try {
      const stat = await handle.stat();
      if (!stat.isFile()) throw new Error('Stored object is not a file');

      return {
        stream: handle.createReadStream({ autoClose: true }),
        size: stat.size,
      };
    } catch (error) {
      await handle.close();
      throw error;
    }
  }

  async remove(key: string): Promise<void> {
    try {
      await unlink(this.pathFor(key));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }

  private pathFor(key: string): string {
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        key,
      )
    ) {
      throw new Error('Invalid internal storage key');
    }

    return join(this.root, key);
  }
}
