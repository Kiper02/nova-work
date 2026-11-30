import { randomUUID } from 'node:crypto';
import { StoredFileEntityService } from '../../../core/domain/Storage/entities/stored-file.entity.service.js';
import type { LogEvent } from '../../../core/domain/Shared/events/log-event.js';
import type { StoragePort } from '../../../core/ports/storage.port.js';
import { createS3StorageAdapter } from '../storage/s3-storage.factories.js';
import type { S3StorageAdapterOptions } from '../storage/s3-storage.adapter.types.js';
import type { ArchiveDelivery } from './s3-batch.subscriber.types.js';

export interface StorageArchiveDeliveryOptions {
  readonly storage: StoragePort;
  readonly keyPrefix?: string | undefined;
  readonly ownerId?: string | undefined;
  readonly contentType?: string | undefined;
}

function isStoragePort(value: unknown): value is StoragePort {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  return (
    typeof Reflect.get(value, 'put') === 'function' &&
    typeof Reflect.get(value, 'get') === 'function' &&
    typeof Reflect.get(value, 'url') === 'function'
  );
}

function serialize(events: readonly LogEvent[]): Uint8Array {
  const payload = events.map((event) => JSON.stringify(event)).join('\n');
  return new TextEncoder().encode(payload.length === 0 ? '' : `${payload}\n`);
}

export function createStorageArchiveDelivery(
  options: StorageArchiveDeliveryOptions | StoragePort,
): ArchiveDelivery {
  const settings: StorageArchiveDeliveryOptions = isStoragePort(options)
    ? { storage: options }
    : options;
  const prefix = settings.keyPrefix ?? 'private/';
  const ownerId = settings.ownerId ?? 'log-archiver';
  const contentType = settings.contentType ?? 'application/x-ndjson';
  return async (_bucket: string, key: string, events: readonly LogEvent[]) => {
    try {
      const content = serialize(events);
      const file = StoredFileEntityService.createStoredFile({
        id: randomUUID(),
        ownerId,
        objectKey: `${prefix}${key}`,
        contentType,
        sizeBytes: content.byteLength,
        visibility: 'PRIVATE',
      });
      await settings.storage.put(file, content);
    } catch {
      return;
    }
  };
}

export function createS3ArchiveDeliveryFromOptions(
  options: S3StorageAdapterOptions,
): ArchiveDelivery {
  return createStorageArchiveDelivery({ storage: createS3StorageAdapter(options) });
}

export const createS3ArchiveDelivery = createStorageArchiveDelivery;
