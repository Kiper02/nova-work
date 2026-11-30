import { Client, type ClientOptions } from 'minio';
import type { S3ClientPort, S3StorageAdapterOptions } from './s3-storage.adapter.types.js';

export function normalizeEndpoint(
  endpoint: string,
  useSSL: boolean,
  port: number | undefined,
): string {
  const trimmed = endpoint.replace(/\/+$/, '');
  if (/^https?:\/\//.test(trimmed)) {
    return trimmed;
  }
  const suffix = port === undefined ? '' : `:${port}`;
  return `${useSSL ? 'https' : 'http'}://${trimmed}${suffix}`;
}

export function endpointParts(options: S3StorageAdapterOptions): {
  readonly url: URL;
  readonly endpoint: string;
} {
  const useSSL = options.useSSL ?? false;
  const endpoint = normalizeEndpoint(options.endpoint, useSSL, options.port);
  return { url: new URL(endpoint), endpoint };
}

export function createClient(options: S3StorageAdapterOptions): S3ClientPort {
  if (options.client !== undefined) {
    return options.client;
  }
  const { url } = endpointParts(options);
  const portFromUrl = url.port.length > 0 ? Number(url.port) : undefined;
  const clientOptions: ClientOptions = {
    endPoint: url.hostname,
    accessKey: options.accessKey ?? process.env['S3_ACCESS_KEY'] ?? '',
    secretKey: options.secretKey ?? process.env['S3_SECRET_KEY'] ?? '',
    useSSL: options.useSSL ?? url.protocol === 'https:',
    ...(options.port === undefined && portFromUrl === undefined
      ? {}
      : { port: options.port ?? portFromUrl ?? 9000 }),
    ...(options.region === undefined ? {} : { region: options.region }),
  };
  return new Client(clientOptions);
}
