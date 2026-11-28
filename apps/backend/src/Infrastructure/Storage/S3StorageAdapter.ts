import { ApplicationError } from '../../Core/Domain/Shared/Exceptions/ApplicationError.js';
import type { StoragePort } from '../../Core/Ports/StoragePort.js';
import type { FileVisibility, StoredFile } from '../../Core/Domain/Shared/Entities/StoredFile.js';

export interface S3LikeOptions {
  readonly endpoint: string;
  readonly publicBucket: string;
  readonly privateBucket: string;
}

export class S3LikeStorageAdapter implements StoragePort {
  private readonly objects = new Map<string, Uint8Array>();

  constructor(private readonly options: S3LikeOptions) {}

  async put(file: StoredFile, content: Uint8Array): Promise<void> {
    const expectedPrefix = file.visibility === 'PUBLIC' ? 'public/' : 'private/';
    if (!file.objectKey.startsWith(expectedPrefix)) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', {
        field: 'objectKey',
        expected: expectedPrefix,
      });
    }
    this.objects.set(this.objectAddress(file.visibility, file.objectKey), new Uint8Array(content));
  }

  async get(objectKey: string): Promise<Uint8Array | null> {
    for (const visibility of ['PUBLIC', 'PRIVATE'] as const) {
      const stored = this.objects.get(this.objectAddress(visibility, objectKey));
      if (stored !== undefined) {
        return new Uint8Array(stored);
      }
    }
    return null;
  }

  async delete(objectKey: string): Promise<boolean> {
    let deleted = false;
    for (const visibility of ['PUBLIC', 'PRIVATE'] as const) {
      deleted = this.objects.delete(this.objectAddress(visibility, objectKey)) || deleted;
    }
    return deleted;
  }

  url(objectKey: string): string {
    const visibility: FileVisibility = objectKey.startsWith('public/') ? 'PUBLIC' : 'PRIVATE';
    const bucket = this.bucketFor(visibility);
    return `${this.options.endpoint.replace(/\/$/, '')}/${bucket}/${objectKey}`;
  }

  private objectAddress(visibility: FileVisibility, objectKey: string): string {
    return `${this.bucketFor(visibility)}/${objectKey}`;
  }

  private bucketFor(visibility: FileVisibility): string {
    return visibility === 'PUBLIC' ? this.options.publicBucket : this.options.privateBucket;
  }
}
