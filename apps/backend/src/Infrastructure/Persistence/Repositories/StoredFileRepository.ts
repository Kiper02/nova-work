import type { StoredFile } from '../../../Core/Domain/Shared/Entities/StoredFile.js';
import { StoredFileMapper } from '../Mappers/StoredFileMapper.js';
import type { StoredFileSchema } from '../Entities/StoredFile/StoredFileSchema.js';

export interface StoredFileRepository {
  save(file: StoredFile): Promise<void>;
  findById(id: string): Promise<StoredFile | null>;
  findByObjectKey(objectKey: string): Promise<StoredFile | null>;
  listByOwnerId(ownerId: string): Promise<readonly StoredFile[]>;
}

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
