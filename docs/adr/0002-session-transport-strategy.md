# ADR 0002: Web Cookie and Mobile Header Session Transport

- Status: Accepted
- Date: 2026-11-28
- Related: [Auth API contract](../../specs/001-monorepo-auth-foundation/contracts/auth-api.md), [Quickstart scenarios 2-4](../../specs/001-monorepo-auth-foundation/quickstart.md#2-registration-and-email-sign-in-web)

## Context

Web and mobile clients share backend session use cases but have different
security boundaries. The web client can rely on browser cookie semantics; the
Expo mobile client cannot and must keep the session identifier out of
JavaScript-readable storage. `Core` should understand a session extraction
result, not HTTP cookies or mobile storage APIs.

## Decision

- `Core/Ports/SessionExtractorPort.ts` defines extraction of a session ID plus a
  `WEB` or `MOBILE` client type. Presentation adapters implement the transport.
- Web sessions use a cookie serialized by
  `Presentation/Http/Guards/CookieOptions.ts`: `HttpOnly`, `Path=/`,
  `SameSite=Strict`, configurable `Secure`, and `Max-Age` from the session TTL.
  Page scripts therefore cannot read the session identifier.
- Web mutations (`POST`, `PUT`, `PATCH`, `DELETE`) require an `x-csrf-token`
  header. `CsrfGuard.ts` derives the expected token with SHA-256 from the session
  ID and compares it with `timingSafeEqual`; the raw session ID is never the CSRF
  token.
- Mobile sessions use the dedicated shared `SESSION_HEADER_NAME` header (with
  Bearer compatibility in `HeaderSessionExtractor.ts`) and must be persisted in
  platform secure storage. Mobile requests are identified as `MOBILE` and do not
  use the cookie/CSRF flow.
- Session records remain in the dedicated session store. Session list responses
  omit raw session IDs.

## Consequences

- Web gains protection against token theft via scripts and CSRF on state-changing
  requests, while mobile keeps a portable header contract.
- Clients must send credentials differently; shared DTOs and error handling stay
  common because transport differences are confined to guards/extractors.
- Secure cookies require HTTPS-equivalent deployment configuration
  (`COOKIE_SECURE`) in non-local environments.
- Revocation applies immediately because every request resolves its session ID
  through the store.

## Verification

Session transport is covered by backend contract and session-lifecycle tests.
Manual browser, Expo, and live Redis checks are not asserted in
[validation-report.md](../validation-report.md) unless separately verified.
