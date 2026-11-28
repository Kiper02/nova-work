import type {
  FileVisibility,
  StoredFile,
} from '../../../../Core/Domain/Shared/Entities/StoredFile.js';

export const STORED_FILES_TABLE = 'stored_files';

export interface StoredFileSchema {
  readonly id: string;
  readonly owner_id: string;
  readonly object_key: string;
  readonly content_type: string;
  readonly size_bytes: number;
  readonly visibility: FileVisibility;
  readonly created_at: Date;
}

export interface TypeOrmColumn {
  readonly name: string;
  readonly type: 'uuid' | 'varchar' | 'integer' | 'timestamp';
  readonly primary?: boolean;
  readonly unique?: boolean;
  readonly nullable?: boolean;
  readonly length?: number;
}

export interface TypeOrmEntitySchema<T> {
  readonly name: string;
  readonly tableName: string;
  readonly columns: Readonly<Record<keyof T & string, TypeOrmColumn>>;
  readonly checks?: readonly string[];
  readonly indices?: readonly { readonly name: string; readonly columns: readonly string[] }[];
}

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

export type StoredFileRecord = StoredFile;
