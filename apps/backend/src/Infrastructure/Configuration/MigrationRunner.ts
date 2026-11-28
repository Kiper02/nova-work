import { loadConfiguration } from './Configuration.js';
import { createTypeOrmConfig } from './TypeOrmConfiguration.js';

export interface MigrationPlan {
  readonly database: string;
  readonly applied: number;
  readonly pending: readonly string[];
}

export function planMigrations(): MigrationPlan {
  const config = createTypeOrmConfig(loadConfiguration());
  return {
    database: config.database,
    applied: 0,
    pending: [...config.migrations],
  };
}

const invokedDirectly =
  process.argv[1]?.endsWith('migration-runner.ts') === true ||
  process.argv[1]?.endsWith('migration-runner.js') === true;

if (invokedDirectly) {
  process.stdout.write(`${JSON.stringify(planMigrations())}\n`);
}
