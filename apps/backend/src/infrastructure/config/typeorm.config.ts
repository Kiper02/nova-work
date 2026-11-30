import { DataSource, type DataSourceOptions } from 'typeorm';
import type { AppConfig } from './environment.schema.js';
import { ExternalIdentityEntity } from '../adapters/database/entities/external-identity.entity.js';
import { BeneficiaryEntity } from '../adapters/database/entities/beneficiary.entity.js';
import { DealSplitEntity } from '../adapters/database/entities/deal-split.entity.js';
import { PaymentDealEntity } from '../adapters/database/entities/payment-deal.entity.js';
import { PaymentOperationEntity } from '../adapters/database/entities/payment-operation.entity.js';
import { StoredFileEntity } from '../adapters/database/entities/stored-file.entity.js';
import { UserEntity } from '../adapters/database/entities/user.entity.js';
import { TaskEntity } from '../adapters/database/entities/task.entity.js';
import { TaskResponseEntity } from '../adapters/database/entities/task-response.entity.js';
import { AgreementEntity } from '../adapters/database/entities/agreement.entity.js';
import { TaskStatusEventEntity } from '../adapters/database/entities/task-status-event.entity.js';
import { AgreementStatusEventEntity } from '../adapters/database/entities/agreement-status-event.entity.js';
import { ConversationMessageEntity } from '../adapters/database/entities/conversation-message.entity.js';
import { CreateBeneficiariesMigration } from '../adapters/database/migrations/20261128120400-create-beneficiaries.js';
import { CreateDealSplitsMigration } from '../adapters/database/migrations/20261128120600-create-deal-splits.js';
import { CreateExternalIdentities20261128120200 } from '../adapters/database/migrations/20261128120200-create-external-identities.js';
import { CreatePaymentDealsMigration } from '../adapters/database/migrations/20261128120500-create-payment-deals.js';
import { CreatePaymentOperationsMigration } from '../adapters/database/migrations/20261128120700-create-payment-operations.js';
import { CreateStoredFiles20261128120300 } from '../adapters/database/migrations/20261128120300-create-stored-files.js';
import { CreateUsers20261128120100 } from '../adapters/database/migrations/20261128120100-create-users.js';
import { CreateTasks20261129120100 } from '../adapters/database/migrations/20261129120100-create-tasks.js';
import { CreateTaskResponses20261129120200 } from '../adapters/database/migrations/20261129120200-create-task-responses.js';
import { CreateAgreements20261129120300 } from '../adapters/database/migrations/20261129120300-create-agreements.js';
import { CreateTaskStatusEvents20261129120400 } from '../adapters/database/migrations/20261129120400-create-task-status-events.js';
import { CreateAgreementStatusEvents20261129120500 } from '../adapters/database/migrations/20261129120500-create-agreement-status-events.js';
import { CreateConversationMessages20261129120600 } from '../adapters/database/migrations/20261129120600-create-conversation-messages.js';
import { ExtendTasksForEscrowLifecycle20261130120000 } from '../adapters/database/migrations/20261130120000-extend-tasks-for-escrow-lifecycle.js';
import { CreateTaskResponseStatusEvents20261130120100 } from '../adapters/database/migrations/20261130120100-create-task-response-status-events.js';
import { ExtendPaymentDealsForEscrow20261130120200 } from '../adapters/database/migrations/20261130120200-extend-payment-deals-for-escrow.js';

export interface TypeOrmConfig {
  readonly type: 'postgres';
  readonly host: string;
  readonly port: number;
  readonly username: string;
  readonly password: string;
  readonly database: string;
  readonly ssl: boolean;
  readonly timezone: 'Z';
  readonly synchronize: false;
  readonly entities: readonly string[];
  readonly migrations: readonly string[];
}

export const typeOrmEntities = [
  UserEntity,
  ExternalIdentityEntity,
  StoredFileEntity,
  BeneficiaryEntity,
  PaymentDealEntity,
  DealSplitEntity,
  PaymentOperationEntity,
  TaskEntity,
  TaskResponseEntity,
  AgreementEntity,
  TaskStatusEventEntity,
  AgreementStatusEventEntity,
  ConversationMessageEntity,
] as const;

export const typeOrmMigrations = [
  CreateUsers20261128120100,
  CreateExternalIdentities20261128120200,
  CreateStoredFiles20261128120300,
  CreateBeneficiariesMigration,
  CreatePaymentDealsMigration,
  CreateDealSplitsMigration,
  CreatePaymentOperationsMigration,
  CreateTasks20261129120100,
  CreateTaskResponses20261129120200,
  CreateAgreements20261129120300,
  CreateTaskStatusEvents20261129120400,
  CreateAgreementStatusEvents20261129120500,
  CreateConversationMessages20261129120600,
  ExtendTasksForEscrowLifecycle20261130120000,
  CreateTaskResponseStatusEvents20261130120100,
  ExtendPaymentDealsForEscrow20261130120200,
] as const;

export function createTypeOrmConfig(config: AppConfig): TypeOrmConfig {
  return {
    type: 'postgres',
    host: config.POSTGRES_HOST,
    port: config.POSTGRES_PORT,
    username: config.POSTGRES_USER,
    password: config.POSTGRES_PASSWORD,
    database: config.POSTGRES_DB,
    ssl: config.POSTGRES_SSLMODE === 'require',
    timezone: 'Z',
    synchronize: false,
    entities: ['dist/**/Entities/**/*Entity.js'],
    migrations: ['dist/**/Migrations/*.js'],
  };
}

export function createDataSourceOptions(config: AppConfig): DataSourceOptions {
  const options = createTypeOrmConfig(config);
  const dataSourceOptions: DataSourceOptions & { timezone: 'Z' } = {
    type: options.type,
    host: options.host,
    port: options.port,
    username: options.username,
    password: options.password,
    database: options.database,
    ssl: options.ssl,
    timezone: options.timezone,
    synchronize: options.synchronize,
    entities: [...typeOrmEntities],
    migrations: [...typeOrmMigrations],
  };
  return dataSourceOptions;
}

export function createDataSource(config: AppConfig): DataSource {
  return new DataSource(createDataSourceOptions(config));
}
