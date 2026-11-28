# Contract: Standard API Error Response

## Envelope

All failures use one response shape:

```json
{
  "code": "AUTH.INVALID_CREDENTIALS",
  "message": "Неверный адрес электронной почты или пароль.",
  "context": { "field": "password" },
  "correlationId": "01J...UUID"
}
```

- `code`: stable machine-readable code; required.
- `message`: server-localized human-readable text; required for clients.
- `context`: optional typed parameters (field names, limits, retry hints).
- `correlationId`: links the response to structured logs and error tracking.

Clients MUST display `message` directly and MUST NOT maintain error
dictionaries. Raw exception stacks, bank details and session identifiers MUST
NOT appear in any field.

## Locale Resolution

The global Presentation filter resolves locale in this order:

1. Authenticated user profile `locale` (`RU` | `EN`).
2. Session locale snapshot when the profile is not yet loaded.
3. Request `Accept-Language` header.
4. Configured default (`EN`).

Unsupported or malformed values fall back to the next source. A missing
dictionary entry emits a warning log and uses the generic localized system
message.

## Status Mapping

| Public code | HTTP status | Notes |
|-------------|-------------|-------|
| `AUTH.INVALID_CREDENTIALS` | 401 | Generic for wrong email/password |
| `AUTH.SESSION_EXPIRED` | 401 | Missing, expired or tampered session |
| `AUTH.REGISTRATION_REJECTED` | 400 | Public form of duplicate/invalid signup |
| `AUTH.OAUTH_INVALID_STATE` | 400 | Invalid or replayed provider callback |
| `PAYMENTS.INVALID_REQUISITES` | 422 | Requisites invalid for subject type |
| `PAYMENTS.INVALID_DEAL_STATE` | 409 | Illegal or repeated transition |
| `PAYMENTS.IDEMPOTENCY_CONFLICT` | 409 | Key reused with different payload |
| `PAYMENTS.DUPLICATE_EXTERNAL_ID` | 409 | Provider ID already registered |
| `SYSTEM.UNEXPECTED` | 500 | Masked technical failure |

Internal code detail (for example a duplicate-email code) MAY be logged, but
unauthenticated callers receive only the safe public code and message.

## Error Hierarchy

- `AppError`: base class with `code`, `category` and typed `context`.
- `DomainError`: business-rule violation inside Domain.
- `ApplicationError`: use-case/policy failure before infrastructure calls.
- `SystemError`: unexpected infrastructure or technical failure.

Domain and Application errors MUST NOT carry HTTP status or message text. Only
the global filter maps code to status and dictionary message.
