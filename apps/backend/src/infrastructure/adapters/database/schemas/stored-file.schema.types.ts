import type { StoredFile } from '../../../../core/domain/Storage/entities/stored-file.entity.js';
import type { FileVisibility } from '../../../../core/domain/Storage/entities/stored-file.entity.types.js';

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

export type StoredFileRecord = StoredFile;
