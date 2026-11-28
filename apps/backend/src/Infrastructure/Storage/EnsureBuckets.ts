import { createHash, createHmac } from 'node:crypto';
import { ApplicationError } from '../../Core/Domain/Shared/Exceptions/ApplicationError.js';
import { SystemError } from '../../Core/Domain/Shared/Exceptions/SystemError.js';
import { loadConfiguration } from '../Configuration/Configuration.js';
import type { AppConfig } from '../Configuration/EnvironmentSchema.js';

export interface BucketAdminPort {
  exists(bucket: string): Promise<boolean>;
  create(bucket: string): Promise<void>;
}

export interface EnsureBucketsResult {
  readonly buckets: readonly string[];
  readonly created: readonly string[];
  readonly existing: readonly string[];
}

const BUCKET_NAME_PATTERN = /^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/;
const PAYLOAD_HASH = createHash('sha256').update('', 'utf8').digest('hex');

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

export class InMemoryBucketAdmin implements BucketAdminPort {
  private readonly buckets = new Set<string>();

  async exists(bucket: string): Promise<boolean> {
    return this.buckets.has(bucket);
  }

  async create(bucket: string): Promise<void> {
    this.buckets.add(bucket);
  }
}

export interface S3BucketAdminOptions {
  readonly endpoint: string;
  readonly region: string;
  readonly accessKey: string;
  readonly secretKey: string;
  readonly fetchImpl?: typeof fetch | undefined;
  readonly now?: (() => Date) | undefined;
}

function sha256(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

function hmac(key: string | Uint8Array, value: string): Uint8Array {
  return createHmac('sha256', key).update(value, 'utf8').digest();
}

export class S3BucketAdmin implements BucketAdminPort {
  private readonly endpoint: string;
  private readonly region: string;
  private readonly accessKey: string;
  private readonly secretKey: string;
  private readonly fetchImpl: typeof fetch;
  private readonly now: () => Date;

  constructor(options: S3BucketAdminOptions) {
    this.endpoint = options.endpoint.replace(/\/+$/, '');
    this.region = options.region;
    this.accessKey = options.accessKey;
    this.secretKey = options.secretKey;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch.bind(globalThis);
    this.now = options.now ?? (() => new Date());
  }

  async exists(bucket: string): Promise<boolean> {
    const response = await this.signedFetch('HEAD', bucket);
    if (response.status === 404) {
      return false;
    }
    if (response.status === 200 || response.status === 204 || response.status === 403) {
      return true;
    }
    throw new SystemError('SYSTEM.UNAVAILABLE', {
      bucket,
      operation: 'exists',
      status: response.status,
    });
  }

  async create(bucket: string): Promise<void> {
    const response = await this.signedFetch('PUT', bucket);
    if (response.status === 200 || response.status === 204 || response.status === 409) {
      return;
    }
    throw new SystemError('SYSTEM.UNAVAILABLE', {
      bucket,
      operation: 'create',
      status: response.status,
    });
  }

  private signedFetch(method: 'HEAD' | 'PUT', bucket: string): Promise<Response> {
    const url = new URL(`${this.endpoint}/${encodeURIComponent(bucket)}`);
    const amzDate = this.now()
      .toISOString()
      .replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.slice(0, 8);
    const signedHeaders = 'host;x-amz-content-sha256;x-amz-date';
    const canonicalHeaders =
      `host:${url.host}\n` + `x-amz-content-sha256:${PAYLOAD_HASH}\n` + `x-amz-date:${amzDate}\n`;
    const canonicalRequest = [
      method,
      url.pathname,
      '',
      canonicalHeaders,
      signedHeaders,
      PAYLOAD_HASH,
    ].join('\n');
    const scope = `${dateStamp}/${this.region}/s3/aws4_request`;
    const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256(canonicalRequest)].join('\n');
    const signingKey = hmac(
      hmac(hmac(hmac(`AWS4${this.secretKey}`, dateStamp), this.region), 's3'),
      'aws4_request',
    );
    const signature = hmac(signingKey, stringToSign);
    const authorization =
      `AWS4-HMAC-SHA256 Credential=${this.accessKey}/${scope}, ` +
      `SignedHeaders=${signedHeaders}, Signature=${Buffer.from(signature).toString('hex')}`;
    return this.fetchImpl(url, {
      method,
      headers: {
        'x-amz-content-sha256': PAYLOAD_HASH,
        'x-amz-date': amzDate,
        authorization,
      },
    });
  }
}

export function createBucketAdmin(
  config: AppConfig,
  fetchImpl?: typeof fetch | undefined,
): S3BucketAdmin {
  const configuredEndpoint = /^https?:\/\//.test(config.MINIO_ENDPOINT)
    ? config.MINIO_ENDPOINT.replace(/\/+$/, '')
    : `${config.MINIO_USE_SSL ? 'https' : 'http'}://${config.MINIO_ENDPOINT}:${config.MINIO_PORT}`;
  return new S3BucketAdmin({
    endpoint: configuredEndpoint,
    region: config.MINIO_REGION,
    accessKey: config.MINIO_ROOT_USER,
    secretKey: config.MINIO_ROOT_PASSWORD,
    fetchImpl,
  });
}

export function ensureConfiguredBuckets(
  config: AppConfig,
  admin: BucketAdminPort = createBucketAdmin(config),
): Promise<EnsureBucketsResult> {
  return ensureBuckets([config.MINIO_PUBLIC_BUCKET, config.MINIO_PRIVATE_BUCKET], admin);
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
