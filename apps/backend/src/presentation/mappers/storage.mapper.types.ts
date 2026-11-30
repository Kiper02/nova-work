import type { FileVisibility } from '../../core/domain/Storage/entities/stored-file.entity.types.js';

export interface UploadInput {
  readonly id: string;
  readonly ownerId: string;
  readonly objectKey: string;
  readonly contentType: string;
  readonly visibility: FileVisibility;
  readonly content: Uint8Array;
}
