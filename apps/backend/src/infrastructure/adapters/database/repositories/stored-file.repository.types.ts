import type { StoredFile } from '../../../../core/domain/Storage/entities/stored-file.entity.js';

export interface StoredFileRepository {
  save(file: StoredFile): Promise<void>;
  findById(id: string): Promise<StoredFile | null>;
  findByObjectKey(objectKey: string): Promise<StoredFile | null>;
  listByOwnerId(ownerId: string): Promise<readonly StoredFile[]>;
}
