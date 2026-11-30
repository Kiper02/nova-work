import type { TypeOrmEntitySchema } from './stored-file.schema.types.js';
import type { StoredFileSchema } from './stored-file.schema.types.js';

export const STORED_FILES_TABLE = 'stored_files';

export const storedFileSchema: TypeOrmEntitySchema<StoredFileSchema> = {
  name: 'StoredFile',
  tableName: STORED_FILES_TABLE,
  columns: {
    id: { name: 'id', type: 'uuid', primary: true },
    owner_id: { name: 'owner_id', type: 'uuid' },
    object_key: { name: 'object_key', type: 'varchar', length: 1024, unique: true },
    content_type: { name: 'content_type', type: 'varchar', length: 255 },
    size_bytes: { name: 'size_bytes', type: 'integer' },
    visibility: { name: 'visibility', type: 'varchar', length: 16 },
    created_at: { name: 'created_at', type: 'timestamp' },
  },
  checks: ["visibility IN ('PUBLIC','PRIVATE')", 'size_bytes >= 0'],
  indices: [
    { name: 'idx_stored_files_owner_id', columns: ['owner_id'] },
    { name: 'idx_stored_files_visibility', columns: ['visibility'] },
  ],
};
