import type { MigrationInterface, QueryRunner } from 'typeorm';
import {
  CREATE_BENEFICIARIES_STATEMENTS,
  DROP_BENEFICIARIES_STATEMENTS,
} from './create-beneficiaries.constants.js';

async function executeSql(queryRunner: QueryRunner, statements: readonly string[]): Promise<void> {
  for (const statement of statements) {
    await queryRunner.query(statement);
  }
}

export class CreateBeneficiariesMigration implements MigrationInterface {
  readonly name = 'CreateBeneficiaries20261128120400';

  up(): readonly string[];
  up(queryRunner: QueryRunner): Promise<void>;
  up(queryRunner?: QueryRunner): readonly string[] | Promise<void> {
    const statements = [...CREATE_BENEFICIARIES_STATEMENTS];
    if (queryRunner === undefined) {
      return statements;
    }
    return executeSql(queryRunner, statements);
  }

  down(): readonly string[];
  down(queryRunner: QueryRunner): Promise<void>;
  down(queryRunner?: QueryRunner): readonly string[] | Promise<void> {
    const statements = [...DROP_BENEFICIARIES_STATEMENTS];
    if (queryRunner === undefined) {
      return statements;
    }
    return executeSql(queryRunner, statements);
  }
}
