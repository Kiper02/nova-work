export type FileVisibility = 'PUBLIC' | 'PRIVATE';

export interface StoredFile {
  readonly id: string;
  readonly ownerId: string;
  readonly objectKey: string;
  readonly contentType: string;
  readonly sizeBytes: number;
  readonly visibility: FileVisibility;
  readonly createdAt: string;
}

export interface CreateStoredFileInput {
  readonly id: string;
  readonly ownerId: string;
  readonly objectKey: string;
  readonly contentType: string;
  readonly sizeBytes: number;
  readonly visibility: FileVisibility;
  readonly createdAt?: string;
}

export function createStoredFile(input: CreateStoredFileInput): StoredFile {
  if (!Number.isInteger(input.sizeBytes) || input.sizeBytes < 0) {
    throw new Error('File size must be a non-negative integer');
  }
  const expectedPrefix = input.visibility === 'PUBLIC' ? 'public/' : 'private/';
  if (!input.objectKey.startsWith(expectedPrefix)) {
    throw new Error(`Object key must start with ${expectedPrefix}`);
  }
  return {
    id: input.id,
    ownerId: input.ownerId,
    objectKey: input.objectKey,
    contentType: input.contentType,
    sizeBytes: input.sizeBytes,
    visibility: input.visibility,
    createdAt: input.createdAt ?? new Date().toISOString(),
  };
}

export function isStoredFile(value: unknown): value is StoredFile {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  return (
    typeof Reflect.get(value, 'id') === 'string' &&
    typeof Reflect.get(value, 'ownerId') === 'string' &&
    typeof Reflect.get(value, 'objectKey') === 'string' &&
    typeof Reflect.get(value, 'contentType') === 'string' &&
    typeof Reflect.get(value, 'sizeBytes') === 'number' &&
    (Reflect.get(value, 'visibility') === 'PUBLIC' ||
      Reflect.get(value, 'visibility') === 'PRIVATE') &&
    typeof Reflect.get(value, 'createdAt') === 'string'
  );
}
