import type { MigrationInterface, QueryRunner } from 'typeorm';
import {
  CREATE_CONVERSATION_MESSAGES_STATEMENTS,
  DROP_CONVERSATION_MESSAGES_STATEMENTS,
} from './create-conversation-messages.constants.js';

async function executeSql(queryRunner: QueryRunner, statements: readonly string[]): Promise<void> {
  for (const statement of statements) {
    await queryRunner.query(statement);
  }
}

export class CreateConversationMessagesMigration implements MigrationInterface {
  readonly name = 'CreateConversationMessages20261129120600';

  up(): readonly string[];
  up(queryRunner: QueryRunner): Promise<void>;
  up(queryRunner?: QueryRunner): readonly string[] | Promise<void> {
    const statements = [...CREATE_CONVERSATION_MESSAGES_STATEMENTS];
    if (queryRunner === undefined) {
      return statements;
    }
    return executeSql(queryRunner, statements);
  }

  down(): readonly string[];
  down(queryRunner: QueryRunner): Promise<void>;
  down(queryRunner?: QueryRunner): readonly string[] | Promise<void> {
    const statements = [...DROP_CONVERSATION_MESSAGES_STATEMENTS];
    if (queryRunner === undefined) {
      return statements;
    }
    return executeSql(queryRunner, statements);
  }
}
