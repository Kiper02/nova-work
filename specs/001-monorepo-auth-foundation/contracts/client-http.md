# Contract: Client HTTP And FSD Boundaries

## Shared Package Ownership

`packages/shared/src` owns:

- DTOs and Zod schemas for auth, users, sessions, beneficiaries and deals.
- `IHttpClient` and `SessionTransportStrategy` interfaces.
- Base error codes, error envelope schema and pure DTO-to-domain mappers.
- Constants shared by web and mobile.

App-local slices own platform storage, concrete transports, UI, hooks and
facades. Localization dictionaries remain server-side; clients only read the
`message` field from the API response.

## `IHttpClient`

Responsibilities:

- Ordered request interceptors: JSON headers, `Accept-Language`, session
  injection via the configured strategy, CSRF token for web mutations.
- Ordered response interceptors: validate envelope with shared Zod schemas,
  map failures to a client `ApiError`, emit a session-expired event on `401`.
- Typed methods for `get`, `post`, `patch` and `delete`; no raw network access
  outside `shared/api`.

## `SessionTransportStrategy`

- `CookieTransport` (web): sends credentials without reading cookie values;
  adds CSRF token to mutating requests.
- `HeaderTransport` (mobile): reads the session identifier from secure storage
  and sends it in `X-Session-Id` or `Bearer`.

The strategy is injected into `HttpClient`; components and features MUST NOT
branch on platform directly.

## FSD Import Rules

| Slice | May import | Must not contain |
|-------|------------|------------------|
| `shared/` | packages/shared, platform APIs | feature logic |
| `entities/` | shared | UI components, hooks |
| `features/` | shared, entities | UI pages, raw fetch |
| `widgets/` | shared, entities, features | business rules, network calls |
| `app/` / `screens/` | all lower slices | business logic, direct network calls |

Web presentation uses Next.js App Router and shadcn/ui only. Mobile
presentation uses Expo screens and native alerts for localized errors. Web
errors are shown through shadcn/ui toasts using the server `message`.
