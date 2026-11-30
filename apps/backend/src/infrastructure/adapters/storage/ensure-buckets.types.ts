export interface BucketAdminPort {
  exists(bucket: string): Promise<boolean>;
  create(bucket: string): Promise<void>;
}

export interface EnsureBucketsResult {
  readonly buckets: readonly string[];
  readonly created: readonly string[];
  readonly existing: readonly string[];
}

export interface S3BucketAdminOptions {
  readonly endpoint: string;
  readonly region: string;
  readonly accessKey: string;
  readonly secretKey: string;
  readonly fetchImpl?: typeof fetch | undefined;
  readonly now?: (() => Date) | undefined;
}
