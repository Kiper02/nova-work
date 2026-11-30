import type { StoredFileSchema } from './stored-file.schema.types.js';

export type {
  StoredFileSchema,
  TypeOrmColumn,
  TypeOrmEntitySchema,
  StoredFileRecord,
} from './stored-file.schema.types.js';
export { STORED_FILES_TABLE, storedFileSchema } from './stored-file.schema.constants.js';

export function isStoredFileSchema(value: unknown): value is StoredFileSchema {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    typeof record.owner_id === 'string' &&
    typeof record.object_key === 'string' &&
    typeof record.content_type === 'string' &&
    typeof record.size_bytes === 'number' &&
    (record.visibility === 'PUBLIC' || record.visibility === 'PRIVATE') &&
    record.created_at instanceof Date
  );
}
