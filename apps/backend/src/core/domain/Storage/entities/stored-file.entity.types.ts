export type FileVisibility = 'PUBLIC' | 'PRIVATE';

export interface CreateStoredFileInput {
  readonly id: string;
  readonly ownerId: string;
  readonly objectKey: string;
  readonly contentType: string;
  readonly sizeBytes: number;
  readonly visibility: FileVisibility;
  readonly createdAt?: string;
}
