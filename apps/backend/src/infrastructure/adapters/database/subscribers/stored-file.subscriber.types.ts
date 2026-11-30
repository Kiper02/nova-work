export interface StoredFileCreatedPayload {
  readonly id: string;
  readonly ownerId: string;
  readonly objectKey: string;
  readonly visibility: 'PUBLIC' | 'PRIVATE';
  readonly sizeBytes: number;
}
