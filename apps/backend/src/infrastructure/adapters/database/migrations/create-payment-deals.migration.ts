import type { MigrationInterface, QueryRunner } from 'typeorm';
import {
  CREATE_PAYMENT_DEALS_STATEMENTS,
  DROP_PAYMENT_DEALS_STATEMENTS,
} from './create-payment-deals.constants.js';

async function executeSql(queryRunner: QueryRunner, statements: readonly string[]): Promise<void> {
  for (const statement of statements) {
    await queryRunner.query(statement);
  }
}

export class CreatePaymentDealsMigration implements MigrationInterface {
  readonly name = 'CreatePaymentDeals20261128120500';

  up(): readonly string[];
  up(queryRunner: QueryRunner): Promise<void>;
  up(queryRunner?: QueryRunner): readonly string[] | Promise<void> {
    const statements = [...CREATE_PAYMENT_DEALS_STATEMENTS];
    if (queryRunner === undefined) {
      return statements;
    }
    return executeSql(queryRunner, statements);
  }

  down(): readonly string[];
  down(queryRunner: QueryRunner): Promise<void>;
  down(queryRunner?: QueryRunner): readonly string[] | Promise<void> {
    const statements = [...DROP_PAYMENT_DEALS_STATEMENTS];
    if (queryRunner === undefined) {
      return statements;
    }
    return executeSql(queryRunner, statements);
  }
}
