import type { AppConfig } from './EnvironmentSchema.js';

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
    entities: ['dist/**/*.schema.js'],
    migrations: ['dist/**/migrations/*.js'],
  };
}
