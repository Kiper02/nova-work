import type { StoredFile } from '../../../core/domain/Storage/entities/stored-file.entity.js';
import type { FileVisibility } from '../../../core/domain/Storage/entities/stored-file.entity.types.js';

export interface UploadStoredFileInput {
  readonly ownerId: string;
  readonly objectKey: string;
  readonly contentType: string;
  readonly visibility: FileVisibility;
  readonly content: Uint8Array;
  readonly id?: string;
  readonly createdAt?: string;
}

export interface StoredFileReadResult {
  readonly file: StoredFile;
  readonly content: Uint8Array;
}
