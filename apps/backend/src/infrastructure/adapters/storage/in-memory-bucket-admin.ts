import type { BucketAdminPort } from './ensure-buckets.types.js';

export class InMemoryBucketAdmin implements BucketAdminPort {
  private readonly buckets = new Set<string>();

  async exists(bucket: string): Promise<boolean> {
    return this.buckets.has(bucket);
  }

  async create(bucket: string): Promise<void> {
    this.buckets.add(bucket);
  }
}
