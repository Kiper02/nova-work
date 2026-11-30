import type { MigrationInterface, QueryRunner } from 'typeorm';
import {
  CREATE_PAYMENT_OPERATIONS_STATEMENTS,
  DROP_PAYMENT_OPERATIONS_STATEMENTS,
} from './create-payment-operations.constants.js';

async function executeSql(queryRunner: QueryRunner, statements: readonly string[]): Promise<void> {
  for (const statement of statements) {
    await queryRunner.query(statement);
  }
}

export class CreatePaymentOperationsMigration implements MigrationInterface {
  readonly name = 'CreatePaymentOperations20261128120700';

  up(): readonly string[];
  up(queryRunner: QueryRunner): Promise<void>;
  up(queryRunner?: QueryRunner): readonly string[] | Promise<void> {
    const statements = [...CREATE_PAYMENT_OPERATIONS_STATEMENTS];
    if (queryRunner === undefined) {
      return statements;
    }
    return executeSql(queryRunner, statements);
  }

  down(): readonly string[];
  down(queryRunner: QueryRunner): Promise<void>;
  down(queryRunner?: QueryRunner): readonly string[] | Promise<void> {
    const statements = [...DROP_PAYMENT_OPERATIONS_STATEMENTS];
    if (queryRunner === undefined) {
      return statements;
    }
    return executeSql(queryRunner, statements);
  }
}
