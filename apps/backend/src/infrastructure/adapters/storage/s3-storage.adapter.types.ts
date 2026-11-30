export interface S3ObjectStorageOptions {
  readonly endpoint: string;
  readonly publicBucket: string;
  readonly privateBucket: string;
}

export interface S3ClientPort {
  putObject(
    bucketName: string,
    objectName: string,
    content: Buffer | string,
    size?: number,
    metaData?: Record<string, string>,
  ): Promise<unknown>;
  getObject(bucketName: string, objectName: string): Promise<AsyncIterable<Uint8Array>>;
  removeObject(bucketName: string, objectName: string): Promise<void>;
  statObject(bucketName: string, objectName: string): Promise<unknown>;
  presignedUrl?(
    method: string,
    bucketName: string,
    objectName: string,
    expires?: number,
  ): Promise<string>;
}

export interface S3StorageAdapterOptions {
  readonly endpoint: string;
  readonly publicBucket: string;
  readonly privateBucket: string;
  readonly accessKey?: string | undefined;
  readonly secretKey?: string | undefined;
  readonly useSSL?: boolean | undefined;
  readonly port?: number | undefined;
  readonly region?: string | undefined;
  readonly client?: S3ClientPort | undefined;
}

export interface S3ConfigLike {
  readonly S3_ENDPOINT: string;
  readonly S3_PORT: number;
  readonly S3_USE_SSL: boolean;
  readonly S3_ACCESS_KEY: string;
  readonly S3_SECRET_KEY: string;
  readonly S3_PUBLIC_BUCKET: string;
  readonly S3_PRIVATE_BUCKET: string;
  readonly S3_REGION: string;
}
