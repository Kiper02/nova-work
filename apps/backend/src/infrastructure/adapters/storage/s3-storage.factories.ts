import { createClient, normalizeEndpoint } from './s3-storage.adapter.internals.js';
import { S3StorageAdapter } from './s3-storage.adapter.js';
import type {
  S3ClientPort,
  S3ConfigLike,
  S3StorageAdapterOptions,
} from './s3-storage.adapter.types.js';

export function createS3Client(options: S3StorageAdapterOptions): S3ClientPort {
  return createClient(options);
}

export function createS3StorageAdapter(options: S3StorageAdapterOptions): S3StorageAdapter {
  return new S3StorageAdapter(options);
}

export function createS3StorageAdapterFromConfig(config: S3ConfigLike): S3StorageAdapter {
  return new S3StorageAdapter({
    endpoint: normalizeEndpoint(config.S3_ENDPOINT, config.S3_USE_SSL, config.S3_PORT),
    publicBucket: config.S3_PUBLIC_BUCKET,
    privateBucket: config.S3_PRIVATE_BUCKET,
    accessKey: config.S3_ACCESS_KEY,
    secretKey: config.S3_SECRET_KEY,
    useSSL: config.S3_USE_SSL,
    port: config.S3_PORT,
    region: config.S3_REGION,
  });
}
