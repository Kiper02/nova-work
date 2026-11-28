# Contract: Authentication API

Base path: `/api/v1`. All requests and responses use DTOs and Zod schemas from
`packages/shared`. Errors follow [api-error.md](./api-error.md).

## Endpoints

### POST `/auth/register`

- Request: `{ email, password, locale? }`, validated by shared schema.
- Success: `201` with `{ id, email, locale }`; no password hash returned.
- Failure: `400` with `AUTH.REGISTRATION_REJECTED` for invalid or duplicate
  registration; account existence is not disclosed to anonymous callers.

### POST `/auth/login`

- Request: `{ email, password, clientType }`.
- Success: `200` with `{ user: { id, email, locale }, session: { expiresAt, clientType } }`.
  For mobile, the response additionally contains the opaque session identifier
  under `session.id`. For web, the identifier is set only in an `HttpOnly`,
  `Secure`, `SameSite` cookie and is never present in the JSON body.
- Failure: `401` with `AUTH.INVALID_CREDENTIALS`.

### POST `/auth/logout`

- Requires current session.
- Success: `204`; the Redis session record is removed.
- Failure: `401` with `AUTH.SESSION_EXPIRED`.

### GET `/auth/me`

- Requires current session.
- Success: `200` with `{ id, email, locale }`.
- Failure: `401` with `AUTH.SESSION_EXPIRED`.

### GET `/auth/sessions`

- Requires current session.
- Success: `200` with an array of
  `{ id, deviceType, ip, userAgent, createdAt, lastActivityAt }`.
- Raw session identifiers MUST NOT be exposed by this endpoint; `id` here is a
  public session reference used for revocation.

### DELETE `/auth/sessions/:id`

- Requires current session and ownership of the target session.
- Success: `204`; target session is removed immediately.
- Failure: ownership violation uses the standard forbidden/system-safe error.

### OAuth2 provider flow

- `GET /auth/oauth/:provider/start` creates state and redirects to the provider.
- `GET /auth/oauth/:provider/callback` validates state and identity data, links
  or creates the user, then creates a Redis session using the same transport
  rules as `POST /auth/login`.
- Supported provider set: one to two providers in the first release.
- Invalid state or missing identity data returns `AUTH.OAUTH_INVALID_STATE`.

## Session Transport Contract

- Web: session marker in an HttpOnly cookie; mutating requests require a CSRF
  token; page scripts MUST NOT read the marker.
- Mobile: session identifier returned in the login response and sent in a
  dedicated request header (`X-Session-Id` or `Bearer`).
- Both transports are resolved by one shared Application extraction strategy;
  session semantics, TTL and revocation are identical.
