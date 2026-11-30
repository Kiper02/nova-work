import { randomUUID } from 'node:crypto';
import { ApplicationError } from '../../../core/domain/Shared/exceptions/application-error.js';
import { StoredFileEntityService } from '../../../core/domain/Storage/entities/stored-file.entity.service.js';
import type { StoredFile } from '../../../core/domain/Storage/entities/stored-file.entity.js';
import type { StoragePort } from '../../../core/ports/storage.port.js';
import type { StoredFileRepository } from '../database/repositories/stored-file.repository.types.js';
import type { StoredFileReadResult, UploadStoredFileInput } from './storage.service.types.js';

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
    const file = StoredFileEntityService.createStoredFile({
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
