import { z } from 'zod';

export const envSchema = z.object({
  POSTGRES_HOST: z.string().min(1).default('localhost'),
  POSTGRES_PORT: z.coerce.number().int().positive().default(5432),
  POSTGRES_USER: z.string().min(1).default('nova'),
  POSTGRES_PASSWORD: z.string().min(1).default('change-me-local-only'),
  POSTGRES_DB: z.string().min(1).default('nova'),
  POSTGRES_SSLMODE: z.enum(['disable', 'require']).default('disable'),
  DATABASE_URL: z
    .string()
    .min(1)
    .default('postgresql://nova:change-me-local-only@localhost:5432/nova'),
  REDIS_URL: z.string().min(1).default('redis://localhost:6379'),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  MINIO_ENDPOINT: z.string().min(1).default('localhost'),
  MINIO_PORT: z.coerce.number().int().positive().default(9000),
  MINIO_API_PORT: z.coerce.number().int().positive().default(9000),
  MINIO_CONSOLE_PORT: z.coerce.number().int().positive().default(9001),
  MINIO_USE_SSL: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  MINIO_ROOT_USER: z.string().min(1).default('minioadmin'),
  MINIO_ROOT_PASSWORD: z.string().min(1).default('change-me-local-only'),
  MINIO_PUBLIC_BUCKET: z.string().min(1).default('nova-public'),
  MINIO_PRIVATE_BUCKET: z.string().min(1).default('nova-private'),
  MINIO_REGION: z.string().min(1).default('us-east-1'),
  AXIOM_TOKEN: z.string().min(1).default('replace-with-axiom-token'),
  AXIOM_DATASET: z.string().min(1).default('nova-work'),
  SENTRY_DSN: z.string().default(''),
  APP_PORT: z.coerce.number().int().positive().default(3000),
  DEFAULT_LOCALE: z.enum(['EN', 'RU']).default('EN'),
  WEB_URL: z.string().min(1).default('http://localhost:3001'),
  MOBILE_SCHEME: z.string().min(1).default('novawork'),
  SESSION_TTL_SECONDS: z.coerce.number().int().positive().default(3600),
  SESSION_COOKIE_NAME: z.string().min(1).default('nova_session'),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  OAUTH_PROVIDER_A_CLIENT_ID: z.string().min(1).default('replace-with-provider-a-client-id'),
  OAUTH_PROVIDER_A_CLIENT_SECRET: z
    .string()
    .min(1)
    .default('replace-with-provider-a-client-secret'),
  OAUTH_PROVIDER_A_REDIRECT_URI: z
    .string()
    .min(1)
    .default('http://localhost:3000/api/v1/auth/oauth/provider-a/callback'),
  OAUTH_PROVIDER_B_CLIENT_ID: z.string().min(1).default('replace-with-provider-b-client-id'),
  OAUTH_PROVIDER_B_CLIENT_SECRET: z
    .string()
    .min(1)
    .default('replace-with-provider-b-client-secret'),
  OAUTH_PROVIDER_B_REDIRECT_URI: z
    .string()
    .min(1)
    .default('http://localhost:3000/api/v1/auth/oauth/provider-b/callback'),
});

export type EnvInput = Readonly<Record<string, string | undefined>>;

export type AppConfig = z.infer<typeof envSchema>;

export function parseEnv(input: EnvInput): AppConfig {
  return envSchema.parse(input);
}
