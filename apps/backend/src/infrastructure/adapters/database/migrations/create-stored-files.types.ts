export interface MigrationQueryRunner {
  query(sql: string): Promise<unknown>;
}

export interface TypeOrmMigration {
  readonly name: string;
  up(queryRunner: MigrationQueryRunner): Promise<void>;
  down(queryRunner: MigrationQueryRunner): Promise<void>;
}
