import { ApplicationError } from '../../../core/domain/Shared/exceptions/application-error.js';
import type { StoredFile } from '../../../core/domain/Storage/entities/stored-file.entity.js';
import type { FileVisibility } from '../../../core/domain/Storage/entities/stored-file.entity.types.js';
import type { StoragePort } from '../../../core/ports/storage.port.js';
import { createClient, endpointParts } from './s3-storage.adapter.internals.js';
import type { S3ClientPort, S3StorageAdapterOptions } from './s3-storage.adapter.types.js';

export { InMemoryS3StorageAdapter } from './in-memory-s3-storage.adapter.js';
export {
  createS3Client,
  createS3StorageAdapter,
  createS3StorageAdapterFromConfig,
} from './s3-storage.factories.js';
export type {
  S3ObjectStorageOptions,
  S3ClientPort,
  S3StorageAdapterOptions,
  S3ConfigLike,
} from './s3-storage.adapter.types.js';

function visibilityForObjectKey(objectKey: string): FileVisibility {
  return objectKey.startsWith('public/') ? 'PUBLIC' : 'PRIVATE';
}

export class S3StorageAdapter implements StoragePort {
  private readonly client: S3ClientPort;
  private readonly endpoint: string;
  private readonly options: S3StorageAdapterOptions;

  constructor(options: S3StorageAdapterOptions) {
    if (options.publicBucket.trim().length === 0 || options.privateBucket.trim().length === 0) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'bucket' });
    }
    this.options = options;
    this.client = createClient(options);
    this.endpoint = endpointParts(options).endpoint;
  }

  async put(file: StoredFile, content: Uint8Array): Promise<void> {
    const expectedPrefix = file.visibility === 'PUBLIC' ? 'public/' : 'private/';
    if (!file.objectKey.startsWith(expectedPrefix)) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', {
        field: 'objectKey',
        expected: expectedPrefix,
      });
    }
    const payload = Buffer.from(content);
    await this.client.putObject(
      this.bucketFor(file.visibility),
      file.objectKey,
      payload,
      payload.byteLength,
      {
        'content-type': file.contentType,
      },
    );
  }

  async get(objectKey: string): Promise<Uint8Array | null> {
    for (const visibility of ['PUBLIC', 'PRIVATE'] as const) {
      try {
        const stream = await this.client.getObject(this.bucketFor(visibility), objectKey);
        const chunks: Buffer[] = [];
        for await (const chunk of stream) {
          chunks.push(Buffer.from(chunk));
        }
        return new Uint8Array(Buffer.concat(chunks));
      } catch {
        continue;
      }
    }
    return null;
  }

  async delete(objectKey: string): Promise<boolean> {
    for (const visibility of ['PUBLIC', 'PRIVATE'] as const) {
      try {
        await this.client.removeObject(this.bucketFor(visibility), objectKey);
        return true;
      } catch {
        continue;
      }
    }
    return false;
  }

  url(objectKey: string): string {
    const bucket = this.bucketFor(visibilityForObjectKey(objectKey));
    return `${this.endpoint}/${bucket}/${objectKey}`;
  }

  async signedUrl(objectKey: string, expiresSeconds: number = 900): Promise<string> {
    const sign = this.client.presignedUrl;
    if (sign === undefined) {
      return this.url(objectKey);
    }
    const bucket = this.bucketFor(visibilityForObjectKey(objectKey));
    try {
      return await sign.call(this.client, 'GET', bucket, objectKey, expiresSeconds);
    } catch {
      return this.url(objectKey);
    }
  }

  private bucketFor(visibility: FileVisibility): string {
    return visibility === 'PUBLIC' ? this.options.publicBucket : this.options.privateBucket;
  }
}
