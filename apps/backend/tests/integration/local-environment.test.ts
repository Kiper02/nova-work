import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadConfiguration } from '../../src/infrastructure/config/configuration.js';
import {
  createBucketAdmin,
  ensureBuckets,
} from '../../src/infrastructure/adapters/storage/ensure-buckets.js';
import { InMemoryBucketAdmin } from '../../src/infrastructure/adapters/storage/in-memory-bucket-admin.js';
import { S3BucketAdmin } from '../../src/infrastructure/adapters/storage/s3-bucket-admin.js';
import type { BucketAdminPort } from '../../src/infrastructure/adapters/storage/ensure-buckets.types.js';
import { createTestApp } from '../support/test-app.factory.js';

const compose = readFileSync(new URL('../../../../docker-compose.yml', import.meta.url), 'utf8');

function serviceBlock(name: string): string {
  const lines = compose.split('\n');
  const start = lines.findIndex((line) => new RegExp(`^  ${name}:\\s*$`).test(line));
  if (start < 0) {
    return '';
  }
  const block: string[] = [];
  for (let index = start + 1; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    if (/^\S/.test(line) || /^  [A-Za-z][\w-]*:\s*$/.test(line)) {
      break;
    }
    block.push(line);
  }
  return block.join('\n');
}

class ConflictAfterCreateAdmin implements BucketAdminPort {
  private readonly buckets = new Set<string>();

  async exists(bucket: string): Promise<boolean> {
    return this.buckets.has(bucket);
  }

  async create(bucket: string): Promise<void> {
    this.buckets.add(bucket);
    throw new Error('BucketAlreadyOwnedByYou');
  }
}

describe('local environment integration', () => {
  it('declares healthchecked postgres, redis and minio services', () => {
    for (const service of ['postgres', 'redis', 'minio']) {
      expect(serviceBlock(service)).toContain('healthcheck:');
    }
    expect(serviceBlock('minio-init')).toContain('service_healthy');
    expect(serviceBlock('minio')).toContain('context: ./docker/minio');
    expect(serviceBlock('minio-init')).toContain('context: ./docker/minio-client');
  });

  it('creates both configured buckets without manual setup', () => {
    const minioInit = serviceBlock('minio-init');
    expect(minioInit).toContain('${S3_PUBLIC_BUCKET}');
    expect(minioInit).toContain('${S3_PRIVATE_BUCKET}');
    expect(minioInit).toContain('mc mb --ignore-existing');

    const config = loadConfiguration();
    expect(config.S3_PUBLIC_BUCKET.length).toBeGreaterThan(0);
    expect(config.S3_PRIVATE_BUCKET.length).toBeGreaterThan(0);
    expect(config.S3_PUBLIC_BUCKET).not.toBe(config.S3_PRIVATE_BUCKET);
    expect(createBucketAdmin(config)).toBeInstanceOf(S3BucketAdmin);
  });

  it('exposes a backend health route and keeps it compatible with compose', async () => {
    const app = await createTestApp();
    try {
      const response = await app.request('/health');
      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ status: 'ok' });
    } finally {
      await app.close();
    }
    if (serviceBlock('backend').length > 0) {
      expect(serviceBlock('backend')).toContain('healthcheck:');
    }
  });

  it('initialises buckets idempotently and tolerates create races', async () => {
    const admin = new InMemoryBucketAdmin();
    const first = await ensureBuckets(['nova-public', 'nova-private', 'nova-public'], admin);
    expect(first.buckets).toEqual(['nova-public', 'nova-private']);
    expect(first.created).toEqual(['nova-public', 'nova-private']);

    const second = await ensureBuckets(['nova-public', 'nova-private'], admin);
    expect(second.created).toEqual([]);
    expect(second.existing).toEqual(['nova-public', 'nova-private']);

    const raced = await ensureBuckets(['nova-public'], new ConflictAfterCreateAdmin());
    expect(raced.created).toEqual(['nova-public']);
    await expect(ensureBuckets(['Invalid Bucket'], admin)).rejects.toThrow();
  });

  it('signs S3-compatible bucket requests with a fixed timestamp', async () => {
    const calls: Array<{ readonly url: URL; readonly init: RequestInit }> = [];
    const fetchImpl: typeof fetch = async (input, init) => {
      const url =
        input instanceof URL ? input : new URL(typeof input === 'string' ? input : input.url);
      calls.push({ url, init: init ?? {} });
      return new Response(null, { status: calls.length === 1 ? 404 : 200 });
    };
    const admin = new S3BucketAdmin({
      endpoint: 'http://localhost:9000',
      region: 'us-east-1',
      accessKey: 'minioadmin',
      secretKey: 'local-secret',
      fetchImpl,
      now: () => new Date('2026-11-28T12:00:00Z'),
    });

    expect(await admin.exists('nova-public')).toBe(false);
    await admin.create('nova-public');

    expect(calls).toHaveLength(2);
    expect(calls[0]?.url.pathname).toBe('/nova-public');
    expect(calls[0]?.init.method).toBe('HEAD');
    expect(calls[1]?.init.method).toBe('PUT');
    const headers = calls[1]?.init.headers as Record<string, string> | undefined;
    expect(headers?.['x-amz-date']).toBe('20261128T120000Z');
    expect(headers?.authorization).toMatch(/^AWS4-HMAC-SHA256 Credential=minioadmin\//);
  });
});
