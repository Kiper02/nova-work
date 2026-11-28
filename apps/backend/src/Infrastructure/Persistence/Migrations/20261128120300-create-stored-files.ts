export interface MigrationQueryRunner {
  query(sql: string): Promise<unknown>;
}

export interface TypeOrmMigration {
  readonly name: string;
  up(queryRunner: MigrationQueryRunner): Promise<void>;
  down(queryRunner: MigrationQueryRunner): Promise<void>;
}

export class CreateStoredFiles20261128120300 implements TypeOrmMigration {
  readonly name = 'CreateStoredFiles20261128120300';

  async up(queryRunner: MigrationQueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS stored_files (
        id uuid PRIMARY KEY,
        owner_id uuid NOT NULL,
        object_key varchar(1024) NOT NULL UNIQUE,
        content_type varchar(255) NOT NULL,
        size_bytes integer NOT NULL CHECK (size_bytes >= 0),
        visibility varchar(16) NOT NULL CHECK (visibility IN ('PUBLIC', 'PRIVATE')),
        created_at timestamptz NOT NULL DEFAULT now()
      );
    `);
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS idx_stored_files_owner_id ON stored_files (owner_id);',
    );
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS idx_stored_files_visibility ON stored_files (visibility);',
    );
  }

  async down(queryRunner: MigrationQueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS stored_files;');
  }
}
