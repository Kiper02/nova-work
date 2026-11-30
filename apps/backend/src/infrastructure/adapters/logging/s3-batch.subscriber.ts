import type { LogEvent } from '../../../core/domain/Shared/events/log-event.js';
import type { LogSubscriber } from '../../../core/ports/log-subscriber.port.js';
import {
  createS3ArchiveDeliveryFromOptions,
  createStorageArchiveDelivery,
} from './archive.delivery.js';
import type { ArchiveDelivery, S3BatchSubscriberOptions } from './s3-batch.subscriber.types.js';

export class S3BatchSubscriber implements LogSubscriber {
  readonly name = 's3-batch';
  readonly bucket: string;
  readonly prefix: string;

  private readonly batchSize: number;
  private readonly archive: ArchiveDelivery;
  private readonly buffer: LogEvent[] = [];

  constructor(options: S3BatchSubscriberOptions) {
    if (options.bucket.trim().length === 0) {
      throw new Error('S3 batch bucket must not be empty');
    }
    this.bucket = options.bucket;
    this.prefix = options.prefix.replace(/^\/+|\/+$/g, '');
    this.batchSize = Math.max(1, options.batchSize ?? 100);
    this.archive =
      options.archive ??
      (options.storage !== undefined
        ? createStorageArchiveDelivery({
            storage: options.storage,
            keyPrefix: options.keyPrefix,
            ownerId: options.ownerId,
            contentType: options.contentType,
          })
        : options.storageOptions === undefined
          ? () => undefined
          : createS3ArchiveDeliveryFromOptions(options.storageOptions));
  }

  onLog(event: LogEvent): void {
    this.buffer.push(event);
    if (this.buffer.length >= this.batchSize) {
      void this.flush();
    }
  }

  async flush(): Promise<readonly LogEvent[]> {
    if (this.buffer.length === 0) {
      return [];
    }
    const batch = [...this.buffer];
    this.buffer.length = 0;
    const key = this.archiveKey(batch);
    await this.archive(this.bucket, key, batch);
    return batch;
  }

  archiveKey(batch: readonly LogEvent[]): string {
    const timestamp = batch[0]?.timestamp ?? new Date().toISOString();
    const date = timestamp.slice(0, 10);
    const prefix = this.prefix.length > 0 ? `${this.prefix}/` : '';
    return `${prefix}${date}/${timestamp.replace(/[:.]/g, '-')}-${batch.length}.json`;
  }

  pendingCount(): number {
    return this.buffer.length;
  }
}
