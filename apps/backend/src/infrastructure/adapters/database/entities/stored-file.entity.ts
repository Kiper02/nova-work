import type { FileVisibility } from '../../../../core/domain/Storage/entities/stored-file.entity.types.js';
import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity('stored_files')
export class StoredFileEntity {
  @PrimaryColumn({ name: 'id', type: 'uuid' })
  id!: string;

  @Index('idx_stored_files_owner_id')
  @Column({ name: 'owner_id', type: 'uuid' })
  ownerId!: string;

  @Column({ name: 'object_key', type: 'varchar', length: 1024, unique: true })
  objectKey!: string;

  @Column({ name: 'content_type', type: 'varchar', length: 255 })
  contentType!: string;

  @Column({ name: 'size_bytes', type: 'integer' })
  sizeBytes!: number;

  @Index('idx_stored_files_visibility')
  @Column({ name: 'visibility', type: 'varchar', length: 16 })
  visibility!: FileVisibility;

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'now()' })
  createdAt!: Date;
}

export { StoredFileEntity as StoredFileTypeOrmEntity };
