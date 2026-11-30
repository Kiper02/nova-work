import { parseEnv, type AppConfig, type EnvInput } from './environment.schema.js';

const defaults: EnvInput = {
  POSTGRES_HOST: 'localhost',
  POSTGRES_PORT: '5432',
  POSTGRES_USER: 'nova',
  POSTGRES_PASSWORD: 'change-me-local-only',
  POSTGRES_DB: 'nova',
  POSTGRES_SSLMODE: 'disable',
  DATABASE_URL: 'postgresql://nova:change-me-local-only@localhost:5432/nova',
  REDIS_URL: 'redis://localhost:6379',
  REDIS_PORT: '6379',
  S3_ENDPOINT: 'localhost',
  S3_PORT: '9000',
  S3_CONSOLE_PORT: '9001',
  S3_USE_SSL: 'false',
  S3_ACCESS_KEY: 'minioadmin',
  S3_SECRET_KEY: 'change-me-local-only',
  S3_PUBLIC_BUCKET: 'nova-public',
  S3_PRIVATE_BUCKET: 'nova-private',
  S3_REGION: 'us-east-1',
  AXIOM_TOKEN: 'replace-with-axiom-token',
  AXIOM_DATASET: 'nova-work',
  SENTRY_DSN: '',
  APP_PORT: '3001',
  DEFAULT_LOCALE: 'EN',
  WEB_URL: 'http://localhost:3002',
  MOBILE_SCHEME: 'novawork',
  SESSION_TTL_SECONDS: '3600',
  SESSION_COOKIE_NAME: 'nova_session',
  COOKIE_SECURE: 'false',
  OAUTH_PROVIDER_A_CLIENT_ID: 'replace-with-provider-a-client-id',
  OAUTH_PROVIDER_A_CLIENT_SECRET: 'replace-with-provider-a-client-secret',
  OAUTH_PROVIDER_A_REDIRECT_URI: 'http://localhost:3002/api/v1/auth/oauth/provider-a/callback',
  OAUTH_PROVIDER_B_CLIENT_ID: 'replace-with-provider-b-client-id',
  OAUTH_PROVIDER_B_CLIENT_SECRET: 'replace-with-provider-b-client-secret',
  OAUTH_PROVIDER_B_REDIRECT_URI: 'http://localhost:3002/api/v1/auth/oauth/provider-b/callback',
};

export function loadConfiguration(env: EnvInput = process.env): AppConfig {
  return parseEnv({ ...defaults, ...env });
}
