import { createHash, createHmac } from 'node:crypto';
import { SystemError } from '../../../core/domain/Shared/exceptions/system-error.js';
import { PAYLOAD_HASH } from './ensure-buckets.constants.js';
import type { BucketAdminPort, S3BucketAdminOptions } from './ensure-buckets.types.js';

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
