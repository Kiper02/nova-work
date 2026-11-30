import type { FileVisibility } from './stored-file.entity.types.js';

export type { FileVisibility, CreateStoredFileInput } from './stored-file.entity.types.js';
export { StoredFileEntityService } from './stored-file.entity.service.js';

export class StoredFile {
  readonly id: string;
  readonly ownerId: string;
  readonly objectKey: string;
  readonly contentType: string;
  readonly sizeBytes: number;
  readonly visibility: FileVisibility;
  readonly createdAt: string;

  constructor(input: {
    readonly id: string;
    readonly ownerId: string;
    readonly objectKey: string;
    readonly contentType: string;
    readonly sizeBytes: number;
    readonly visibility: FileVisibility;
    readonly createdAt?: string;
  }) {
    if (!Number.isInteger(input.sizeBytes) || input.sizeBytes < 0) {
      throw new Error('File size must be a non-negative integer');
    }
    const expectedPrefix = input.visibility === 'PUBLIC' ? 'public/' : 'private/';
    if (!input.objectKey.startsWith(expectedPrefix)) {
      throw new Error(`Object key must start with ${expectedPrefix}`);
    }
    this.id = input.id;
    this.ownerId = input.ownerId;
    this.objectKey = input.objectKey;
    this.contentType = input.contentType;
    this.sizeBytes = input.sizeBytes;
    this.visibility = input.visibility;
    this.createdAt = input.createdAt ?? new Date().toISOString();
  }

  isOwnedBy(ownerId: string): boolean {
    return this.ownerId === ownerId;
  }

  isImage(): boolean {
    return this.contentType.startsWith('image/');
  }

  isPdf(): boolean {
    return this.contentType === 'application/pdf';
  }
}
