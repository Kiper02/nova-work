import type { MigrationInterface, QueryRunner } from 'typeorm';
import { CreateStoredFiles20261128120300 } from './create-stored-files.migration.js';

export class CreateStoredFiles20261128120300TypeOrm implements MigrationInterface {
  readonly name = '20261128120300-create-stored-files';

  private readonly migration = new CreateStoredFiles20261128120300();

  async up(queryRunner: QueryRunner): Promise<void> {
    await this.migration.up(queryRunner);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await this.migration.down(queryRunner);
  }
}
