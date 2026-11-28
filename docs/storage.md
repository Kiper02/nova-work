# Storage

## Shared Storage Facility

File operations go through `StoragePort` and `StorageService`. Application code
must not access S3/MinIO SDKs directly.

`StoredFile` metadata fields:

- `id`
- `ownerId`
- `objectKey`
- `contentType`
- `sizeBytes`
- `visibility` (`PUBLIC | PRIVATE`)
- `createdAt`

## Object Keys and Buckets

- Public files use keys prefixed with `public/`.
- Private files use keys prefixed with `private/`.
- The S3-compatible adapter maps visibility to configured public/private buckets.

## API Routes

- `POST /api/v1/storage/files` - upload a file. Requires an authenticated
  session. Request body includes `ownerId`, `objectKey`, `contentType`,
  `visibility`, and `contentBase64`. The authenticated user must match
  `ownerId`.
- `GET /api/v1/storage/files/:objectKey` - retrieve file metadata and base64
  content. Public files are readable without a session. Private files require an
  authenticated session and owner authorization.

## Authorization

`PrivateFileGuard` uses `requireSession(context, request)` for private access.
Private files return authorization/session errors when session is missing,
expired, or belongs to another user.

## Persistence Artifacts

TypeORM-like persistence artifacts for stored files are in:

- `apps/backend/src/core/storage/infrastructure/typeorm/stored-file.schema.ts`
- `apps/backend/src/core/storage/infrastructure/typeorm/stored-file.mapper.ts`
- `apps/backend/src/core/storage/infrastructure/typeorm/stored-file.repository.ts`
- `apps/backend/src/core/storage/infrastructure/migrations/20261128120300-create-stored-files.ts`
- `apps/backend/src/core/storage/infrastructure/subscribers/stored-file.subscriber.ts`

## Operations

- Ensure public/private buckets exist before serving traffic.
- Do not log raw file contents or presigned secrets.
- Use correlation IDs in storage-related log events for traceability.
