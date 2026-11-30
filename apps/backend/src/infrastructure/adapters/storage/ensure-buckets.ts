import { ApplicationError } from '../../../core/domain/Shared/exceptions/application-error.js';
import { loadConfiguration } from '../../config/configuration.js';
import type { AppConfig } from '../../config/environment.schema.js';
import { BUCKET_NAME_PATTERN } from './ensure-buckets.constants.js';
import type { BucketAdminPort, EnsureBucketsResult } from './ensure-buckets.types.js';
import { S3BucketAdmin } from './s3-bucket-admin.js';

export { InMemoryBucketAdmin } from './in-memory-bucket-admin.js';
export { S3BucketAdmin } from './s3-bucket-admin.js';
export type {
  BucketAdminPort,
  EnsureBucketsResult,
  S3BucketAdminOptions,
} from './ensure-buckets.types.js';

export async function ensureBuckets(
  buckets: readonly string[],
  admin: BucketAdminPort,
): Promise<EnsureBucketsResult> {
  const uniqueBuckets = [...new Set(buckets)];
  const created: string[] = [];
  const existing: string[] = [];
  for (const bucket of uniqueBuckets) {
    if (!BUCKET_NAME_PATTERN.test(bucket)) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'bucket', value: bucket });
    }
    if (await admin.exists(bucket)) {
      existing.push(bucket);
      continue;
    }
    try {
      await admin.create(bucket);
    } catch (error) {
      if (!(await admin.exists(bucket))) {
        throw error;
      }
    }
    created.push(bucket);
  }
  return { buckets: uniqueBuckets, created, existing };
}

export function createBucketAdmin(
  config: AppConfig,
  fetchImpl?: typeof fetch | undefined,
): S3BucketAdmin {
  const configuredEndpoint = /^https?:\/\//.test(config.S3_ENDPOINT)
    ? config.S3_ENDPOINT.replace(/\/+$/, '')
    : `${config.S3_USE_SSL ? 'https' : 'http'}://${config.S3_ENDPOINT}:${config.S3_PORT}`;
  return new S3BucketAdmin({
    endpoint: configuredEndpoint,
    region: config.S3_REGION,
    accessKey: config.S3_ACCESS_KEY,
    secretKey: config.S3_SECRET_KEY,
    fetchImpl,
  });
}

export function ensureConfiguredBuckets(
  config: AppConfig,
  admin: BucketAdminPort = createBucketAdmin(config),
): Promise<EnsureBucketsResult> {
  return ensureBuckets([config.S3_PUBLIC_BUCKET, config.S3_PRIVATE_BUCKET], admin);
}

const invokedDirectly =
  process.argv[1]?.endsWith('ensure-buckets.ts') === true ||
  process.argv[1]?.endsWith('ensure-buckets.js') === true;

if (invokedDirectly) {
  void ensureConfiguredBuckets(loadConfiguration())
    .then((result) => {
      process.stdout.write(`${JSON.stringify(result)}\n`);
    })
    .catch((error: unknown) => {
      const message = error instanceof Error ? error.message : 'Bucket initialization failed';
      process.stderr.write(`${message}\n`);
      process.exitCode = 1;
    });
}
