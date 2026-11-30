import type { StoredFile } from '../../../../core/domain/Storage/entities/stored-file.entity.js';
import { StoredFileEntityService } from '../../../../core/domain/Storage/entities/stored-file.entity.service.js';
import type { StoredFileSchema } from '../schemas/stored-file.schema.types.js';

export class StoredFileMapper {
  toDomain(schema: StoredFileSchema): StoredFile {
    return StoredFileEntityService.createStoredFile({
      id: schema.id,
      ownerId: schema.owner_id,
      objectKey: schema.object_key,
      contentType: schema.content_type,
      sizeBytes: schema.size_bytes,
      visibility: schema.visibility,
      createdAt: schema.created_at.toISOString(),
    });
  }

  toSchema(file: StoredFile): StoredFileSchema {
    return {
      id: file.id,
      owner_id: file.ownerId,
      object_key: file.objectKey,
      content_type: file.contentType,
      size_bytes: file.sizeBytes,
      visibility: file.visibility,
      created_at: new Date(file.createdAt),
    };
  }
}
