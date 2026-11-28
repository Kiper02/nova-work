# Validation Report

Scope: documentation artifacts for tasks T170, T175, and T176. This report
records only the automated gate results supplied as verified for the current
workspace state. It does not claim Docker, live service, browser, Expo, or
external provider checks that were not performed in this pass.

Validation source: [quickstart.md](../specs/001-monorepo-auth-foundation/quickstart.md).

## Automated Gates

All commands were run from the repository root.

| Command                | Result | Recorded detail                                                   |
| ---------------------- | ------ | ----------------------------------------------------------------- |
| `pnpm typecheck`       | Pass   | No TypeScript errors reported.                                    |
| `pnpm lint`            | Pass   | No lint errors reported.                                          |
| `pnpm format:check`    | Pass   | Formatting check green for the recorded workspace state.          |
| `pnpm build`           | Pass   | Workspace build completed.                                        |
| `pnpm test`            | Pass   | Backend 15 files/74 tests; web 2 files/5 tests; mobile 1 file/1 test. |
| `pnpm test:integration` | Pass  | Backend integration 5 files/15 tests.                             |

Test-file counts reflect the state reported for this documentation task. The
mobile suite may increase after concurrent work, so these counts describe that
snapshot rather than a permanent threshold. `packages/shared` had no test files
in that snapshot.

`pnpm test:e2e` is listed in the README and quickstart, but no verified result
was supplied for it in this documentation pass; no result is claimed here.

## Quickstart Scenario Coverage

| Scenario                              | Status in this report                                                                 |
| ------------------------------------- | ------------------------------------------------------------------------------------- |
| 1. Local environment                  | Environment/config contract covered by the green backend test suite; Docker health, bucket creation, and idempotent rerun not verified here. |
| 2. Web registration and email sign-in | Backend auth contract and web tests passed; manual browser cookie/CSRF inspection not performed here. |
| 3. Session management                 | Session contract, unit, and integration tests passed; live cross-client revocation not performed here. |
| 4. Mobile sign-in                     | Mobile unit test passed; Expo runtime flow and secure-storage inspection not performed here. |
| 5. Localized errors                   | Localization tests passed; manual web toast and mobile alert checks not performed here. |
| 6. Payments lifecycle                 | Payment unit, contract, and integration tests passed against the mock gateway; manual replay/conflict walkthrough and external-provider observation not performed here. The adapter has no network call path. |
| 7. Observability and storage          | Logging/storage integration tests passed; manual error-tracker delivery and file upload/download checks not performed here. |
| 8. Unit of work and post-commit effects | Backend integration suite passed, including rollback/no-dispatch and success/post-commit scenarios. |
| 9. Selective cache behavior           | Cache-key and transaction tests passed; live Redis key inspection not performed here. |
| 10. Client query and form validation   | Web and mobile tests passed; manual form submission, invalidation, and refetch checks not performed here. |

## Not Claimed

The following live checks were not executed as part of this documentation-only
task and therefore have no result here: `docker compose up -d --wait`,
`docker compose ps`, MinIO bucket inspection, `pnpm migration:run`, `pnpm dev`,
`GET /health`, live client flows, and direct Redis cache inspection.

## Related Decisions

- [ADR 0001](./adr/0001-typeorm-unit-of-work.md): unit of work and post-commit effects
- [ADR 0002](./adr/0002-session-transport-strategy.md): session transport
- [ADR 0003](./adr/0003-selective-caching.md): selective caching
- [ADR 0004](./adr/0004-mock-payment-gateway.md): mock payment gateway
