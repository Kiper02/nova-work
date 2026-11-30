import type { MigrationInterface, QueryRunner } from 'typeorm';
import { down, up } from './create-users.constants.js';

export class CreateUsers20261128120100 implements MigrationInterface {
  readonly name = 'CreateUsers20261128120100';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(up);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(down);
  }
}
