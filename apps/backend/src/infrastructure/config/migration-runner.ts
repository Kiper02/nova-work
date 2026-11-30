import type { DataSource } from 'typeorm';
import { loadConfiguration } from './configuration.js';
import type { AppConfig } from './environment.schema.js';
import { createDataSource, createTypeOrmConfig, typeOrmMigrations } from './typeorm.config.js';

export interface MigrationPlan {
  readonly database: string;
  readonly applied: number;
  readonly pending: readonly string[];
}

export interface MigrationRunResult {
  readonly database: string;
  readonly applied: readonly string[];
  readonly pending: readonly string[];
}

function migrationNames(): readonly string[] {
  return typeOrmMigrations.map((migration) => new migration().name);
}

async function appliedMigrationNames(dataSource: DataSource): Promise<readonly string[]> {
  const rows: Array<{ name: string }> = await dataSource.query(
    'SELECT name FROM migrations ORDER BY id',
  );
  return rows.map((row) => row.name);
}

export function planMigrations(config: AppConfig = loadConfiguration()): MigrationPlan {
  const settings = createTypeOrmConfig(config);
  const pending = migrationNames();
  return {
    database: settings.database,
    applied: 0,
    pending,
  };
}

export async function runMigrations(
  config: AppConfig = loadConfiguration(),
): Promise<MigrationRunResult> {
  const dataSource = createDataSource(config);
  await dataSource.initialize();
  try {
    const appliedMigrations = await dataSource.runMigrations();
    const applied = appliedMigrations.map((migration) => migration.name);
    const appliedSet = new Set(await appliedMigrationNames(dataSource));
    return {
      database: config.POSTGRES_DB,
      applied,
      pending: migrationNames().filter((name) => !appliedSet.has(name)),
    };
  } finally {
    await dataSource.destroy();
  }
}

const invokedDirectly =
  process.argv[1]?.endsWith('MigrationRunner.ts') === true ||
  process.argv[1]?.endsWith('MigrationRunner.js') === true ||
  process.argv[1]?.endsWith('migration-runner.ts') === true ||
  process.argv[1]?.endsWith('migration-runner.js') === true;

if (invokedDirectly) {
  void runMigrations()
    .then((result) => {
      process.stdout.write(`${JSON.stringify(result)}\n`);
    })
    .catch((error: unknown) => {
      const message = error instanceof Error ? error.message : 'Migration run failed';
      process.stderr.write(`${message}\n`);
      process.exitCode = 1;
    });
}
