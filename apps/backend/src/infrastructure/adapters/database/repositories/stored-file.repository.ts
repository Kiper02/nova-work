import type { StoredFile } from '../../../../core/domain/Storage/entities/stored-file.entity.js';
import { StoredFileMapper } from '../mappers/stored-file.mapper.js';
import type { StoredFileSchema } from '../schemas/stored-file.schema.types.js';
import type { StoredFileRepository } from './stored-file.repository.types.js';

export class InMemoryStoredFileRepository implements StoredFileRepository {
  private readonly records = new Map<string, StoredFileSchema>();
  private readonly mapper = new StoredFileMapper();

  async save(file: StoredFile): Promise<void> {
    this.records.set(file.id, this.mapper.toSchema(file));
  }

  async findById(id: string): Promise<StoredFile | null> {
    const schema = this.records.get(id);
    return schema === undefined ? null : this.mapper.toDomain(schema);
  }

  async findByObjectKey(objectKey: string): Promise<StoredFile | null> {
    for (const schema of this.records.values()) {
      if (schema.object_key === objectKey) {
        return this.mapper.toDomain(schema);
      }
    }
    return null;
  }

  async listByOwnerId(ownerId: string): Promise<readonly StoredFile[]> {
    const files: StoredFile[] = [];
    for (const schema of this.records.values()) {
      if (schema.owner_id === ownerId) {
        files.push(this.mapper.toDomain(schema));
      }
    }
    return files;
  }
}
