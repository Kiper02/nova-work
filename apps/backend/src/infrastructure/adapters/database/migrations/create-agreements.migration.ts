import type { MigrationInterface, QueryRunner } from 'typeorm';
import {
  CREATE_AGREEMENTS_STATEMENTS,
  DROP_AGREEMENTS_STATEMENTS,
} from './create-agreements.constants.js';

async function executeSql(queryRunner: QueryRunner, statements: readonly string[]): Promise<void> {
  for (const statement of statements) {
    await queryRunner.query(statement);
  }
}

export class CreateAgreementsMigration implements MigrationInterface {
  readonly name = 'CreateAgreements20261129120300';

  up(): readonly string[];
  up(queryRunner: QueryRunner): Promise<void>;
  up(queryRunner?: QueryRunner): readonly string[] | Promise<void> {
    const statements = [...CREATE_AGREEMENTS_STATEMENTS];
    if (queryRunner === undefined) {
      return statements;
    }
    return executeSql(queryRunner, statements);
  }

  down(): readonly string[];
  down(queryRunner: QueryRunner): Promise<void>;
  down(queryRunner?: QueryRunner): readonly string[] | Promise<void> {
    const statements = [...DROP_AGREEMENTS_STATEMENTS];
    if (queryRunner === undefined) {
      return statements;
    }
    return executeSql(queryRunner, statements);
  }
}
