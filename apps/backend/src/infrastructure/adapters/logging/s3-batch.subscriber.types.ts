import type { LogEvent } from '../../../core/domain/Shared/events/log-event.js';
import type { StoragePort } from '../../../core/ports/storage.port.js';
import type { S3StorageAdapterOptions } from '../storage/s3-storage.adapter.types.js';

export type ArchiveDelivery = (
  bucket: string,
  key: string,
  events: readonly LogEvent[],
) => void | Promise<void>;

export interface S3BatchSubscriberOptions {
  readonly bucket: string;
  readonly prefix: string;
  readonly batchSize?: number;
  readonly archive?: ArchiveDelivery;
  readonly storage?: StoragePort | undefined;
  readonly storageOptions?: S3StorageAdapterOptions | undefined;
  readonly keyPrefix?: string | undefined;
  readonly ownerId?: string | undefined;
  readonly contentType?: string | undefined;
}
