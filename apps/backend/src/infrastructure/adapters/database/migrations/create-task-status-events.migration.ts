import type { MigrationInterface, QueryRunner } from 'typeorm';
import {
  CREATE_TASK_STATUS_EVENTS_STATEMENTS,
  DROP_TASK_STATUS_EVENTS_STATEMENTS,
} from './create-task-status-events.constants.js';

async function executeSql(queryRunner: QueryRunner, statements: readonly string[]): Promise<void> {
  for (const statement of statements) {
    await queryRunner.query(statement);
  }
}

export class CreateTaskStatusEventsMigration implements MigrationInterface {
  readonly name = 'CreateTaskStatusEvents20261129120400';

  up(): readonly string[];
  up(queryRunner: QueryRunner): Promise<void>;
  up(queryRunner?: QueryRunner): readonly string[] | Promise<void> {
    const statements = [...CREATE_TASK_STATUS_EVENTS_STATEMENTS];
    if (queryRunner === undefined) {
      return statements;
    }
    return executeSql(queryRunner, statements);
  }

  down(): readonly string[];
  down(queryRunner: QueryRunner): Promise<void>;
  down(queryRunner?: QueryRunner): readonly string[] | Promise<void> {
    const statements = [...DROP_TASK_STATUS_EVENTS_STATEMENTS];
    if (queryRunner === undefined) {
      return statements;
    }
    return executeSql(queryRunner, statements);
  }
}
