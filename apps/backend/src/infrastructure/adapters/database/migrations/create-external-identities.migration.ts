import type { MigrationInterface, QueryRunner } from 'typeorm';
import { createExternalIdentitiesSql } from './create-external-identities.constants.js';

export class CreateExternalIdentities20261128120200 implements MigrationInterface {
  readonly name = 'CreateExternalIdentities20261128120200';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(createExternalIdentitiesSql);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS external_identities;');
  }
}
