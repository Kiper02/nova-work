import type { MigrationInterface, QueryRunner } from 'typeorm';
import {
  CREATE_DEAL_SPLITS_STATEMENTS,
  DROP_DEAL_SPLITS_STATEMENTS,
} from './create-deal-splits.constants.js';

async function executeSql(queryRunner: QueryRunner, statements: readonly string[]): Promise<void> {
  for (const statement of statements) {
    await queryRunner.query(statement);
  }
}

export class CreateDealSplitsMigration implements MigrationInterface {
  readonly name = 'CreateDealSplits20261128120600';

  up(): readonly string[];
  up(queryRunner: QueryRunner): Promise<void>;
  up(queryRunner?: QueryRunner): readonly string[] | Promise<void> {
    const statements = [...CREATE_DEAL_SPLITS_STATEMENTS];
    if (queryRunner === undefined) {
      return statements;
    }
    return executeSql(queryRunner, statements);
  }

  down(): readonly string[];
  down(queryRunner: QueryRunner): Promise<void>;
  down(queryRunner?: QueryRunner): readonly string[] | Promise<void> {
    const statements = [...DROP_DEAL_SPLITS_STATEMENTS];
    if (queryRunner === undefined) {
      return statements;
    }
    return executeSql(queryRunner, statements);
  }
}
