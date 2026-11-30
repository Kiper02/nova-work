# Nova Work

TypeScript monorepo with a local-first backend, web and mobile clients, and
shared contracts.

## Workspaces

- `apps/backend`: Node HTTP API with TypeORM-style persistence, Redis sessions,
  object storage, typed errors and server-side localization.
- `apps/web`: Next.js web client using HttpOnly session cookies and CSRF.
- `apps/mobile`: Expo client using a dedicated session header and secure storage.
- `packages/shared`: DTOs, Zod schemas, error codes and transport contracts.

## Clean checkout

1. Install Node.js LTS, pnpm and Docker with the Compose plugin.
2. Copy the secret-free template: `cp .env.example .env`.
3. Install dependencies: `pnpm install`.
4. Start PostgreSQL and Redis: `docker compose up -d --wait`.
   Start the local S3-compatible service explicitly with
   `docker compose --profile storage up -d --build minio minio-init`. Its image
   is built from Alpine packages, and `minio-init` creates `S3_PUBLIC_BUCKET`
   and `S3_PRIVATE_BUCKET` with `mc mb --ignore-existing`.
5. Apply migrations: `pnpm --filter backend migration:run`.
6. Start the applications: `pnpm dev`. Backend listens on
   `http://localhost:3001`, web on `http://localhost:3002`.

The backend answers `GET /health`. The environment template is validated by the
backend unit suite (`pnpm --filter backend test`) and can be checked directly
with `node apps/backend/dist/apps/backend/src/Infrastructure/Configuration/EnvironmentSelfCheck.js`
after a build. The bucket initializer is idempotent and can be rerun with
`node apps/backend/dist/apps/backend/src/Infrastructure/Storage/EnsureBuckets.js`
after `pnpm --filter backend build`.

Never commit real credentials: placeholder values such as `change-me-local-only`
and `replace-with-*` are intentional and the self-check rejects committed
secrets.

## Verification

From the repository root:

```sh
pnpm lint
pnpm typecheck
pnpm format:check
pnpm test
pnpm --filter backend test:integration
pnpm --filter backend test:e2e
```

See [specs/001-monorepo-auth-foundation/quickstart.md](specs/001-monorepo-auth-foundation/quickstart.md)
for the full validation scenarios.

## Localized errors

All failures use one envelope: `code`, server-localized `message`, optional
redacted `context` and `correlationId`. Locale precedence is profile locale,
session locale, `Accept-Language`, then `DEFAULT_LOCALE`. Clients render the
server `message` directly: web shows a toast and mobile shows a platform alert;
neither client keeps an error dictionary.
