import type { MigrationInterface, QueryRunner } from 'typeorm';
import {
  CREATE_AGREEMENT_STATUS_EVENTS_STATEMENTS,
  DROP_AGREEMENT_STATUS_EVENTS_STATEMENTS,
} from './create-agreement-status-events.constants.js';

async function executeSql(queryRunner: QueryRunner, statements: readonly string[]): Promise<void> {
  for (const statement of statements) {
    await queryRunner.query(statement);
  }
}

export class CreateAgreementStatusEventsMigration implements MigrationInterface {
  readonly name = 'CreateAgreementStatusEvents20261129120500';

  up(): readonly string[];
  up(queryRunner: QueryRunner): Promise<void>;
  up(queryRunner?: QueryRunner): readonly string[] | Promise<void> {
    const statements = [...CREATE_AGREEMENT_STATUS_EVENTS_STATEMENTS];
    if (queryRunner === undefined) {
      return statements;
    }
    return executeSql(queryRunner, statements);
  }

  down(): readonly string[];
  down(queryRunner: QueryRunner): Promise<void>;
  down(queryRunner?: QueryRunner): readonly string[] | Promise<void> {
    const statements = [...DROP_AGREEMENT_STATUS_EVENTS_STATEMENTS];
    if (queryRunner === undefined) {
      return statements;
    }
    return executeSql(queryRunner, statements);
  }
}
