import type { StoredFile } from '../Domain/Shared/Entities/StoredFile.js';

export interface StoragePort {
  put(file: StoredFile, content: Uint8Array): Promise<void>;
  get(objectKey: string): Promise<Uint8Array | null>;
  delete(objectKey: string): Promise<boolean>;
  url(objectKey: string): string;
}
