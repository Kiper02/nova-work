import { randomUUID } from 'node:crypto';
import { ApplicationError } from '../../Core/Domain/Shared/Exceptions/ApplicationError.js';
import type { FileVisibility, StoredFile } from '../../Core/Domain/Shared/Entities/StoredFile.js';
import { createStoredFile } from '../../Core/Domain/Shared/Entities/StoredFile.js';
import type { StoragePort } from '../../Core/Ports/StoragePort.js';
import type { StoredFileRepository } from '../Persistence/Repositories/StoredFileRepository.js';

export interface UploadStoredFileInput {
  readonly ownerId: string;
  readonly objectKey: string;
  readonly contentType: string;
  readonly visibility: FileVisibility;
  readonly content: Uint8Array;
  readonly id?: string;
  readonly createdAt?: string;
}

export interface StoredFileReadResult {
  readonly file: StoredFile;
  readonly content: Uint8Array;
}

export class StorageService {
  constructor(
    private readonly storage: StoragePort,
    private readonly repository: StoredFileRepository,
  ) {}

  async upload(input: UploadStoredFileInput): Promise<StoredFile> {
    if (input.ownerId.trim().length === 0) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'ownerId' });
    }
    if (input.contentType.trim().length === 0) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'contentType' });
    }
    const existing = await this.repository.findByObjectKey(input.objectKey);
    if (existing !== null) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', {
        field: 'objectKey',
        reason: 'already-exists',
      });
    }
    const file = createStoredFile({
      id: input.id ?? randomUUID(),
      ownerId: input.ownerId,
      objectKey: input.objectKey,
      contentType: input.contentType,
      sizeBytes: input.content.byteLength,
      visibility: input.visibility,
      ...(input.createdAt === undefined ? {} : { createdAt: input.createdAt }),
    });
    await this.storage.put(file, input.content);
    await this.repository.save(file);
    return file;
  }

  async getByObjectKey(objectKey: string): Promise<StoredFileReadResult | null> {
    const file = await this.repository.findByObjectKey(objectKey);
    if (file === null) {
      return null;
    }
    const content = await this.storage.get(objectKey);
    if (content === null) {
      return null;
    }
    return { file, content };
  }

  async getMetadata(objectKey: string): Promise<StoredFile | null> {
    return this.repository.findByObjectKey(objectKey);
  }
}
