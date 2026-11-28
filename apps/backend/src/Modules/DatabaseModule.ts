import { loadConfiguration } from '../Infrastructure/Configuration/Configuration.js';
import type { AppConfig, EnvInput } from '../Infrastructure/Configuration/EnvironmentSchema.js';
import {
  createTypeOrmConfig,
  type TypeOrmConfig,
} from '../Infrastructure/Configuration/TypeOrmConfiguration.js';

export class DatabaseModule {
  readonly config: TypeOrmConfig;

  constructor(config: AppConfig = loadConfiguration()) {
    this.config = createTypeOrmConfig(config);
  }

  static fromEnv(env: EnvInput = process.env): DatabaseModule {
    return new DatabaseModule(loadConfiguration(env));
  }
}
