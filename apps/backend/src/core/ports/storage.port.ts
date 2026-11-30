import type { StoredFile } from '../domain/Storage/entities/stored-file.entity.js';

export abstract class StoragePort {
  abstract put(file: StoredFile, content: Uint8Array): Promise<void>;
  abstract get(objectKey: string): Promise<Uint8Array | null>;
  abstract delete(objectKey: string): Promise<boolean>;
  abstract url(objectKey: string): string;
}
