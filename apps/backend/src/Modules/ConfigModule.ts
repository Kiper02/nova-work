import { loadConfiguration } from '../Infrastructure/Configuration/Configuration.js';
import type { AppConfig, EnvInput } from '../Infrastructure/Configuration/EnvironmentSchema.js';

export class ConfigModule {
  readonly config: AppConfig;

  constructor(config: AppConfig = loadConfiguration()) {
    this.config = config;
  }

  static fromEnv(env: EnvInput = process.env): ConfigModule {
    return new ConfigModule(loadConfiguration(env));
  }
}
