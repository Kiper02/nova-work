import { AppModule } from '../../src/app.module.js';
import { createApp, type BootstrapResult } from '../../src/main.js';
import { loadConfiguration } from '../../src/Infrastructure/Configuration/Configuration.js';
import type {
  AppConfig,
  EnvInput,
} from '../../src/Infrastructure/Configuration/EnvironmentSchema.js';
import { CacheModule } from '../../src/Modules/CacheModule.js';
import { TransactionModule } from '../../src/Modules/TransactionModule.js';

export interface TestApp extends BootstrapResult {
  readonly config: AppConfig;
  readonly coreModules: readonly unknown[];
}

export class TestAppFactory {
  static async create(env: EnvInput = {}): Promise<TestApp> {
    const config = loadConfiguration(env);
    const bootstrap = createApp(config);
    const coreModules: unknown[] = [new CacheModule(), new TransactionModule(), new AppModule()];
    return {
      ...bootstrap,
      config,
      coreModules,
    };
  }
}
