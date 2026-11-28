---

description: "Task list for Monorepo Auth Foundation"
---

# Tasks: Monorepo Auth Foundation

**Input**: Design documents from `/specs/001-monorepo-auth-foundation/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/, quickstart.md, `.specify/memory/constitution.md`

**Tests**: Unit, contract, integration and e2e tasks are included because the specification, research.md and quickstart.md make repeatable verification mandatory. Write tests first and confirm they fail before implementation.

**Organization**: Tasks are grouped by user story so each story can be implemented independently, tested independently and delivered as an incremental release.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Backend**: `apps/backend/src/`, `apps/backend/tests/`
- **Web**: `apps/web/src/`, `apps/web/tests/`
- **Mobile**: `apps/mobile/src/`, `apps/mobile/tests/`
- **Shared contracts**: `packages/shared/src/`
- **Docs**: `docs/`, `specs/001-monorepo-auth-foundation/`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [X] T001 Create monorepo directories `apps/backend/`, `apps/web/`, `apps/mobile/`, `packages/shared/`, `docs/` and `apps/backend/tests/{unit,integration,contract,e2e}/`
- [X] T002 [P] Create root workspace scripts and dev dependencies in `package.json`
- [X] T003 [P] Declare the four workspaces in `pnpm-workspace.yaml`
- [X] T004 [P] Define build/dev/lint/test pipeline tasks in `turbo.json`
- [X] T005 [P] Enforce strict TypeScript, no `any` and path aliases in `tsconfig.base.json`
- [X] T006 [P] Add shared lint and format rules in `eslint.config.mjs`, `.prettierrc.json` and `.prettierignore`
- [X] T007 Create local PostgreSQL, Redis and MinIO services with healthchecks in `docker-compose.yml`
- [X] T008 Create secret-free configuration placeholders for all applications in `.env.example`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T009 Create backend bootstrap files `apps/backend/package.json`, `apps/backend/src/main.ts` and `apps/backend/src/app.module.ts`
- [X] T010 [P] Create shared package manifest and public exports in `packages/shared/package.json` and `packages/shared/src/index.ts`
- [X] T011 [P] Create TypeORM connection configuration and database module in `apps/backend/src/Infrastructure/Configuration/TypeOrmConfiguration.ts` and `apps/backend/src/Modules/DatabaseModule.ts`
- [X] T012 [P] Create validated environment configuration in `apps/backend/src/Infrastructure/Configuration/EnvironmentSchema.ts`, `apps/backend/src/Infrastructure/Configuration/Configuration.ts` and `apps/backend/src/Modules/ConfigModule.ts`
- [X] T013 Define all stable error codes, including `AUTH.EMAIL_ALREADY_EXISTS`, `AUTH.REGISTRATION_REJECTED`, `AUTH.INVALID_CREDENTIALS`, `AUTH.SESSION_EXPIRED`, `AUTH.OAUTH_INVALID_STATE`, payment codes and `SYSTEM.UNEXPECTED`, in `apps/backend/src/Core/Domain/Shared/Enums/ErrorCode.ts`
- [X] T014 [P] Create `AppError`, `DomainError`, `ApplicationError` and `SystemError` classes in `apps/backend/src/Core/Domain/Shared/Exceptions/AppError.ts`, `apps/backend/src/Core/Domain/Shared/Exceptions/DomainError.ts`, `apps/backend/src/Core/Domain/Shared/Exceptions/ApplicationError.ts` and `apps/backend/src/Core/Domain/Shared/Exceptions/SystemError.ts`, carrying only `TypedError.code`, `TypedError.category` and `TypedError.context` as defined in `data-model.md`
- [X] T015 [P] Create RU and EN dictionaries in `apps/backend/src/Presentation/Locales/ru.ts` and `en.ts`, each entry carrying `LocalizedMessage.code`, `LocalizedMessage.locale`, `LocalizedMessage.message` and `LocalizedMessage.version` as defined in `data-model.md`
- [X] T016 [P] Create dictionary loading and message interpolation in `apps/backend/src/Presentation/Http/Filters/LocalizationService.ts`, keyed by `LocalizedMessage.code` and `LocalizedMessage.locale` per `data-model.md`
- [X] T017 Create the global exception filter in `apps/backend/src/Presentation/Http/Filters/GlobalExceptionFilter.ts`, consuming `TypedError.code` and `TypedError.context` per `data-model.md` and emitting the standard localized envelope
- [X] T018 [P] Define the structured log event type in `apps/backend/src/Core/Domain/Shared/Events/LogEvent.ts`, covering `Log Event.id`, `Log Event.timestamp`, `Log Event.level`, `Log Event.eventType`, `Log Event.correlationId` and the redacted payload as defined in `data-model.md`
- [X] T019 [P] Create secret-redaction utilities and the logger port in `apps/backend/src/Infrastructure/Logging/Redact.ts` and `apps/backend/src/Core/Ports/LoggerPort.ts`
- [X] T020 [P] Create the event-driven logger service in `apps/backend/src/Infrastructure/Logging/LoggerService.ts`
- [X] T021 [P] Implement the console log subscriber in `apps/backend/src/Infrastructure/Logging/Subscribers/ConsoleLogSubscriber.ts`
- [X] T022 [P] Implement the Axiom-compatible centralized log subscriber in `apps/backend/src/Infrastructure/Logging/Subscribers/AxiomLogSubscriber.ts`
- [X] T023 Create the batched S3 log archive subscriber in `apps/backend/src/Infrastructure/Logging/Subscribers/S3BatchLogSubscriber.ts`
- [X] T024 Create the session domain entity and device context in `apps/backend/src/Core/Domain/Session/Entities/Session.ts` and `apps/backend/src/Core/Domain/Session/ValueObjects/DeviceContext.ts`, covering `Session.sessionId`, `Session.userId`, `Session.expiresAt`, `Session.createdAt`, `Session.lastActivityAt`, `Session.ip`, `Session.userAgent`, `Session.clientType` and `Session.locale` as defined in `data-model.md`
- [X] T025 [P] Create the Redis session store port and adapter in `apps/backend/src/Core/Ports/SessionStorePort.ts` and `apps/backend/src/Infrastructure/Session/RedisSessionStore.ts`, enforcing mandatory TTL from `Session.expiresAt` and opaque handling of `Session.sessionId` per `data-model.md`
- [X] T026 [P] Create the shared session strategy contract in `packages/shared/src/contracts/session-transport.strategy.ts` and the backend extraction port in `apps/backend/src/Core/Ports/SessionExtractorPort.ts`
- [X] T027 Create the domain event contract in `apps/backend/src/Core/Domain/Shared/Events/DomainEvent.ts`, covering `Buffered Domain Event.eventType`, `Buffered Domain Event.aggregateId`, `Buffered Domain Event.occurredAt`, `Buffered Domain Event.correlationId` and redacted payload per `data-model.md`
- [X] T028 [P] Create the event dispatcher port and post-commit dispatcher in `apps/backend/src/Core/Ports/EventDispatcherPort.ts` and `apps/backend/src/Infrastructure/Persistence/PostCommitDispatcher.ts`
- [X] T029 [P] Create the `IUnitOfWork` application port in `apps/backend/src/Core/Ports/UnitOfWorkPort.ts`
- [X] T030 Implement the TypeORM QueryRunner unit-of-work adapter and module in `apps/backend/src/Infrastructure/Persistence/UnitOfWork/TypeOrmUnitOfWork.ts` and `apps/backend/src/Modules/TransactionModule.ts`, buffering `Buffered Domain Event` records until commit and dropping them on rollback per `data-model.md`
- [X] T031 [P] Create the backend cache port in `apps/backend/src/Core/Ports/CachePort.ts`
- [X] T032 Create the centralized cache key registry in `apps/backend/src/Core/Domain/Shared/Services/CacheKeyRegistry.ts`, producing only `Cache Entry.key` values from `data-model.md` and rejecting payment deals, splits, operations, money values, deal statuses and session records
- [X] T033 [P] Implement the Redis cache adapter in `apps/backend/src/Infrastructure/Cache/RedisCacheAdapter.ts`, storing only allowlisted `Cache Entry.value` values with mandatory `Cache Entry.ttl` per `data-model.md`
- [X] T034 [P] Create the cache-aside service and module in `apps/backend/src/Infrastructure/Cache/CacheAsideService.ts` and `apps/backend/src/Modules/CacheModule.ts`, falling back to repositories on misses
- [X] T035 [P] Create the storage port and stored-file domain record in `apps/backend/src/Core/Ports/StoragePort.ts` and `apps/backend/src/Core/Domain/Shared/Entities/StoredFile.ts`, covering `Stored File.id`, `Stored File.ownerId`, `Stored File.objectKey`, `Stored File.contentType`, `Stored File.sizeBytes`, `Stored File.visibility` and `Stored File.createdAt` as defined in `data-model.md`
- [X] T036 [P] Implement the S3-compatible storage adapter in `apps/backend/src/Infrastructure/Storage/S3StorageAdapter.ts`
- [X] T037 Create the disposable test harness in `apps/backend/tests/support/testcontainers.ts`, `apps/backend/tests/support/test-app.factory.ts` and `apps/backend/vitest.config.ts`
- [X] T038 [P] Create the shared API error envelope and error code exports in `packages/shared/src/errors/api-error.ts` and `error-codes.ts`
- [X] T039 [P] Create shared common DTOs and constants in `packages/shared/src/dto/common.ts` and `packages/shared/src/constants/index.ts`

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Start the Local Environment (Priority: P1) 🎯 MVP

**Goal**: A developer starts PostgreSQL, Redis, MinIO and both applications from one documented flow with automatic public/private buckets.

**Independent Test**: From a clean checkout with no services running, copy `.env.example`, run the documented startup command and verify all services become ready and both storage areas are usable within 10 minutes.

### Tests for User Story 1 (OPTIONAL - only if tests requested) ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T040 [P] [US1] Add a config completeness contract test in `apps/backend/tests/contract/local-env.test.ts`
- [X] T041 [P] [US1] Add a compose readiness and bucket-creation integration test in `apps/backend/tests/integration/local-environment.test.ts`

### Implementation for User Story 1

- [X] T042 [US1] Add an idempotent bucket initialization script in `apps/backend/src/Infrastructure/Storage/EnsureBuckets.ts` and wire it into `apps/backend/package.json`
- [X] T043 [US1] Add PostgreSQL, Redis, MinIO and backend healthchecks plus public/private bucket initialization to `docker-compose.yml`
- [X] T044 [US1] Document the clean-checkout startup flow in `specs/001-monorepo-auth-foundation/quickstart.md` and `README.md`
- [X] T045 [US1] Add an environment key self-check in `apps/backend/src/Infrastructure/Configuration/EnvironmentSelfCheck.ts` and unit test in `apps/backend/tests/unit/env.self-check.test.ts`

**Checkpoint**: At this point, the local environment is fully functional and testable independently

---

## Phase 4: User Story 2 - Register and Sign In With Email (Priority: P1) 🎯 MVP

**Goal**: A user registers with email/password, signs in, receives a server-side session and can view the current profile.

**Independent Test**: Register a unique account, sign out, sign in again with the same credentials and request `/api/v1/auth/me`; passwords must never appear in responses.

### Tests for User Story 2 (OPTIONAL - only if tests requested) ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T046 [P] [US2] Add register/login/me/logout contract tests in `apps/backend/tests/contract/auth.test.ts`
- [X] T047 [P] [US2] Add unit tests for registration, duplicate email policy and credential verification in `apps/backend/tests/unit/auth-use-cases.test.ts`

### Implementation for User Story 2

- [X] T048 [P] [US2] Add auth DTOs and shared Zod schemas in `packages/shared/src/dto/auth.ts` and `packages/shared/src/schemas/auth.ts`, validating `User.email` per `data-model.md`
- [X] T049 [P] [US2] Create the user domain entity in `apps/backend/src/Core/Domain/User/Entities/User.ts`, covering `User.id`, `User.email`, `User.passwordHash`, `User.locale`, `User.createdAt` and `User.updatedAt` as defined in `data-model.md`
- [X] T050 [US2] Create the user repository port in `apps/backend/src/Core/Domain/User/Repositories/UserRepository.ts`
- [X] T051 [P] [US2] Create the TypeORM user schema in `apps/backend/src/Infrastructure/Persistence/Entities/User/UserSchema.ts`, enforcing uniqueness and lowercase normalization for `User.email`, one-way storage for `User.passwordHash`, RU/EN default handling for `User.locale` and UTC timestamps for `User.createdAt` and `User.updatedAt` per `data-model.md`
- [X] T052 [P] [US2] Create the explicit domain/ORM user mapper in `apps/backend/src/Infrastructure/Persistence/Mappers/UserMapper.ts`, converting every `User.id`, `User.email`, `User.passwordHash`, `User.locale`, `User.createdAt` and `User.updatedAt` field per `data-model.md`
- [X] T053 [US2] Create the TypeORM user repository in `apps/backend/src/Infrastructure/Persistence/Repositories/UserRepository.ts`
- [X] T054 [US2] Create the user migration in `apps/backend/src/Infrastructure/Persistence/Migrations/20261128120100-create-users.ts`, applying the unique `User.email` constraint and column definitions from `data-model.md`
- [X] T055 [P] [US2] Create the password hasher port and bcrypt adapter in `apps/backend/src/Core/Ports/PasswordHasherPort.ts` and `apps/backend/src/Infrastructure/Gateways/PasswordHasherAdapter.ts`, producing only `User.passwordHash` per `data-model.md`
- [X] T056 [US2] Implement registration in `apps/backend/src/Core/UseCases/Auth/RegisterUserUseCase.ts` through `IUnitOfWork`, persisting `User.email`, `User.passwordHash` and `User.locale` per `data-model.md` and mapping duplicate email to the public `AUTH.REGISTRATION_REJECTED` code
- [X] T057 [US2] Implement email/password login in `apps/backend/src/Core/UseCases/Auth/LoginUseCase.ts`, creating a session with `Session.userId`, `Session.expiresAt`, `Session.createdAt`, `Session.lastActivityAt`, `Session.ip`, `Session.userAgent`, `Session.clientType` and `Session.locale` per `data-model.md`
- [X] T058 [US2] Implement profile retrieval and current-session sign-out in `apps/backend/src/Core/UseCases/Auth/GetProfileUseCase.ts` and `apps/backend/src/Core/UseCases/Auth/LogoutUseCase.ts`
- [X] T059 [US2] Implement `POST /auth/register`, `POST /auth/login`, `POST /auth/logout` and `GET /auth/me` in `apps/backend/src/Presentation/Http/Controllers/AuthController.ts` using shared DTO validation
- [X] T060 [US2] Wire users and auth modules in `apps/backend/src/Modules/UsersModule.ts`, `apps/backend/src/Modules/AuthModule.ts` and `apps/backend/src/app.module.ts`

**Checkpoint**: At this point, User Story 2 is fully functional and testable independently

---

## Phase 5: User Story 3 - Use the Session From Web and Mobile (Priority: P1) 🎯 MVP

**Goal**: Web uses an HttpOnly cookie with CSRF and mobile uses a dedicated header while sharing identical backend session semantics.

**Independent Test**: Sign in from each client and access `/api/v1/auth/me` using only the transport issued to that client; missing, expired or tampered identifiers must be rejected.

### Tests for User Story 3 (OPTIONAL - only if tests requested) ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T061 [P] [US3] Add cookie/header transport contract tests in `apps/backend/tests/contract/session-transport.test.ts`
- [X] T062 [P] [US3] Add session expiry, tampering and CSRF integration tests in `apps/backend/tests/integration/session-lifecycle.test.ts`

### Implementation for User Story 3

- [X] T063 [P] [US3] Implement backend cookie, header and factory extractors in `apps/backend/src/Presentation/Http/Guards/CookieSessionExtractor.ts`, `apps/backend/src/Presentation/Http/Guards/HeaderSessionExtractor.ts` and `apps/backend/src/Presentation/Http/Guards/SessionExtractorFactory.ts`
- [X] T064 [US3] Implement CSRF protection and safe cookie options in `apps/backend/src/Presentation/Http/Guards/CsrfGuard.ts` and `apps/backend/src/Presentation/Http/Guards/CookieOptions.ts`
- [X] T065 [US3] Implement the shared session guard in `apps/backend/src/Presentation/Http/Guards/SessionGuard.ts`
- [X] T066 [US3] Apply transport-specific login responses in `apps/backend/src/Presentation/Http/Controllers/AuthController.ts`, exposing the identifier only for mobile and only inside an HttpOnly cookie for web
- [X] T067 [P] [US3] Implement the web cookie transport and CSRF helper in `apps/web/src/shared/api/cookie-transport.ts` and `apps/web/src/shared/api/csrf.ts`
- [X] T068 [P] [US3] Implement the mobile header transport with secure storage in `apps/mobile/src/shared/api/header-transport.ts` and `apps/mobile/src/shared/storage/session.storage.ts`
- [X] T069 [P] [US3] Implement typed HTTP clients using injected strategies in `apps/web/src/shared/api/http-client.ts` and `apps/mobile/src/shared/api/http-client.ts`
- [X] T070 [P] [US3] Implement client API error mapping and session-expired events in `apps/web/src/shared/api/api-error.ts` and `apps/mobile/src/shared/api/api-error.ts`
- [X] T071 [US3] Implement session activity middleware in `apps/backend/src/Presentation/Http/Interceptors/SessionActivityInterceptor.ts`, updating `Session.lastActivityAt` and `Session.expiresAt` TTL per `data-model.md`
- [X] T072 [US3] Wire extraction strategies and guards in `apps/backend/src/Modules/AuthModule.ts`

**Checkpoint**: At this point, User Stories 1-3 are fully functional and testable independently

---

## Phase 6: User Story 4 - Manage Active Sessions And Sign Out (Priority: P2)

**Goal**: A signed-in user lists active devices, revokes another owned session and signs out immediately.

**Independent Test**: Create two sessions, list them from one client, revoke the other and verify the revoked identifier fails on its next protected request while the current session remains valid.

### Tests for User Story 4 (OPTIONAL - only if tests requested) ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T073 [P] [US4] Add session list/revoke contract tests in `apps/backend/tests/contract/sessions.test.ts`
- [X] T074 [P] [US4] Add immediate revocation and cross-user ownership integration tests in `apps/backend/tests/integration/session-revocation.test.ts`

### Implementation for User Story 4

- [X] T075 [US4] Implement active-session listing in `apps/backend/src/Core/UseCases/Session/ListSessionsUseCase.ts`, returning public references and device data while omitting raw `Session.sessionId` per `data-model.md`
- [X] T076 [US4] Implement session revocation in `apps/backend/src/Core/UseCases/Session/RevokeSessionUseCase.ts`, checking `Session.userId` ownership before removing `Session.sessionId` per `data-model.md`
- [X] T077 [US4] Add public session DTOs and schemas in `packages/shared/src/dto/session.ts` and `packages/shared/src/schemas/session.ts`
- [X] T078 [US4] Implement `GET /auth/sessions` and `DELETE /auth/sessions/:id` in `apps/backend/src/Presentation/Http/Controllers/SessionsController.ts`
- [X] T079 [US4] Implement ownership enforcement in `apps/backend/src/Presentation/Http/Guards/SessionOwnershipGuard.ts`
- [X] T080 [P] [US4] Implement the web session list widget in `apps/web/src/widgets/sessions/ui/session-list.tsx`
- [X] T081 [P] [US4] Implement mobile session revocation API and screen in `apps/mobile/src/features/sessions/api/revoke-session.ts` and `apps/mobile/src/screens/sessions/sessions-screen.tsx`

**Checkpoint**: At this point, User Story 4 is independently testable without breaking earlier stories

---

## Phase 7: User Story 5 - Sign In Through an External Provider (Priority: P2)

**Goal**: A user signs in through one of two interchangeable OAuth2 providers and receives the same Redis session semantics.

**Independent Test**: Complete a provider callback for a new identity and a returning identity, then confirm a session is created and linked to the correct user.

### Tests for User Story 5 (OPTIONAL - only if tests requested) ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T082 [P] [US5] Add OAuth start/callback contract tests in `apps/backend/tests/contract/oauth.test.ts`
- [X] T083 [P] [US5] Add provider selection, state validation and replay unit tests in `apps/backend/tests/unit/oauth.test.ts`

### Implementation for User Story 5

- [X] T084 [P] [US5] Create the external identity domain entity in `apps/backend/src/Core/Domain/Auth/Entities/ExternalIdentity.ts`, covering `External Identity.id`, `External Identity.userId`, `External Identity.provider`, `External Identity.providerAccountId` and `External Identity.linkedAt` as defined in `data-model.md`
- [X] T085 [P] [US5] Create the OAuth provider port in `apps/backend/src/Core/Ports/OAuthProviderPort.ts`
- [X] T086 [US5] Create external identity TypeORM schema, mapper, repository and migration in `apps/backend/src/Infrastructure/Persistence/Entities/Auth/ExternalIdentitySchema.ts`, `apps/backend/src/Infrastructure/Persistence/Mappers/ExternalIdentityMapper.ts`, `apps/backend/src/Infrastructure/Persistence/Repositories/ExternalIdentityRepository.ts` and `apps/backend/src/Infrastructure/Persistence/Migrations/20261128120200-create-external-identities.ts`, enforcing `(provider, providerAccountId)` uniqueness from `data-model.md`
- [X] T087 [P] [US5] Implement replay-resistant OAuth state storage in `apps/backend/src/Infrastructure/Gateways/OAuth/OAuthStateStore.ts`
- [X] T088 [P] [US5] Implement the first OAuth provider adapter in `apps/backend/src/Infrastructure/Gateways/OAuth/ProviderAAdapter.ts`
- [X] T089 [P] [US5] Implement the second OAuth provider adapter in `apps/backend/src/Infrastructure/Gateways/OAuth/ProviderBAdapter.ts`
- [X] T090 [US5] Implement external sign-in in `apps/backend/src/Core/UseCases/Auth/OAuthSignInUseCase.ts`, linking identities and creating sessions while rejecting invalid state with `AUTH.OAUTH_INVALID_STATE`
- [X] T091 [US5] Implement OAuth start/callback endpoints in `apps/backend/src/Presentation/Http/Controllers/OAuthController.ts`
- [X] T092 [US5] Register provider adapters and state storage in `apps/backend/src/Modules/AuthModule.ts`

**Checkpoint**: At this point, external sign-in is independently testable and earlier stories remain unchanged

---

## Phase 8: User Story 6 - Receive Errors In Preferred Language (Priority: P2)

**Goal**: Errors use profile locale, then session locale, then request language, then the default, and clients display only the server message.

**Independent Test**: Trigger credential and payment errors with conflicting locale sources and verify the response message and its web toast or mobile alert.

### Tests for User Story 6 (OPTIONAL - only if tests requested) ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T093 [P] [US6] Add locale precedence contract tests in `apps/backend/tests/contract/localized-errors.test.ts`
- [X] T094 [P] [US6] Add dictionary completeness, interpolation and fallback unit tests in `apps/backend/tests/unit/localization.test.ts`

### Implementation for User Story 6

- [X] T095 [US6] Add locale DTOs and schemas in `packages/shared/src/dto/locale.ts` and `packages/shared/src/schemas/locale.ts`, validating `User.locale` per `data-model.md`
- [X] T096 [US6] Implement locale resolution precedence in `apps/backend/src/Presentation/Http/Filters/LocaleResolver.ts`, using `User.locale`, `Session.locale`, `Accept-Language` and the configured default
- [X] T097 [US6] Implement locale changes in `apps/backend/src/Core/UseCases/User/ChangeLocaleUseCase.ts` through `IUnitOfWork`, updating `User.locale` per `data-model.md` and buffering a post-commit locale-changed event
- [X] T098 [US6] Add the profile locale endpoint in `apps/backend/src/Presentation/Http/Controllers/UsersController.ts`
- [X] T099 [US6] Complete RU and EN message coverage for every defined error code in `apps/backend/src/Presentation/Locales/ru.ts` and `en.ts`, preserving each `LocalizedMessage.code`, `LocalizedMessage.locale`, `LocalizedMessage.message` and `LocalizedMessage.version` entry per `data-model.md`
- [X] T100 [US6] Implement missing-dictionary and interpolation-failure warning logs in `apps/backend/src/Presentation/Http/Filters/LocalizationService.ts`
- [X] T101 [P] [US6] Implement web error toast display in `apps/web/src/shared/ui/toaster.tsx` and `apps/web/src/shared/api/use-api-error-toast.ts`
- [X] T102 [P] [US6] Implement mobile alert display in `apps/mobile/src/shared/ui/alert.ts` and `apps/mobile/src/shared/api/show-api-error.ts`
- [X] T103 [US6] Mask unexpected errors and forward sanitized details to the tracker in `apps/backend/src/Presentation/Http/Filters/GlobalExceptionFilter.ts`
- [X] T104 [US6] Register localization and error providers in `apps/backend/src/app.module.ts`

**Checkpoint**: At this point, localized errors are independently testable on both clients

---

## Phase 9: User Story 7 - Observe Runtime Health And Handle Files (Priority: P3)

**Goal**: Operators see structured logs in console, centralized logging and S3 archives; critical errors reach the tracker; developers use one storage facility for public and private files.

**Independent Test**: Trigger a normal event and an unhandled error, verify all destinations, then upload and retrieve public and private files and confirm private access requires authorization.

### Tests for User Story 7 (OPTIONAL - only if tests requested) ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T105 [P] [US7] Add log redaction and subscriber unit tests in `apps/backend/tests/unit/logging.test.ts`, asserting `Log Event.correlationId` and redacted payload handling per `data-model.md`
- [X] T106 [P] [US7] Add log destination, tracker and file storage integration tests in `apps/backend/tests/integration/logging-storage.test.ts`

### Implementation for User Story 7

- [X] T107 [US7] Finalize structured event emission in `apps/backend/src/Infrastructure/Logging/LoggerService.ts` and `apps/backend/src/Core/Domain/Shared/Events/LogEvent.ts`, enforcing all `Log Event` fields defined in `data-model.md`
- [X] T108 [US7] Finalize the development console subscriber in `apps/backend/src/Infrastructure/Logging/Subscribers/ConsoleLogSubscriber.ts`
- [X] T109 [US7] Finalize Axiom-compatible batching and delivery in `apps/backend/src/Infrastructure/Logging/Subscribers/AxiomLogSubscriber.ts`
- [X] T110 [US7] Finalize scheduled S3 archive batches in `apps/backend/src/Infrastructure/Logging/Subscribers/S3BatchLogSubscriber.ts`
- [X] T111 [US7] Configure critical-error forwarding in `apps/backend/src/Infrastructure/ErrorTracking/SentryErrorTracker.ts`
- [X] T112 [US7] Create stored-file TypeORM schema, mapper, repository, migration and subscriber in `apps/backend/src/Infrastructure/Persistence/Entities/StoredFile/StoredFileSchema.ts`, `apps/backend/src/Infrastructure/Persistence/Mappers/StoredFileMapper.ts`, `apps/backend/src/Infrastructure/Persistence/Repositories/StoredFileRepository.ts`, `apps/backend/src/Infrastructure/Persistence/Migrations/20261128120300-create-stored-files.ts` and `apps/backend/src/Infrastructure/Persistence/Subscribers/StoredFileSubscriber.ts`, covering `Stored File.id`, `Stored File.ownerId`, `Stored File.objectKey`, `Stored File.contentType`, `Stored File.sizeBytes`, `Stored File.visibility` and `Stored File.createdAt` per `data-model.md`
- [X] T113 [US7] Implement storage put/get service in `apps/backend/src/Infrastructure/Storage/StorageService.ts`, routing every operation through the storage port
- [X] T114 [US7] Implement upload and retrieval endpoints in `apps/backend/src/Presentation/Http/Controllers/StorageController.ts`
- [X] T115 [US7] Enforce private-file authorization in `apps/backend/src/Presentation/Http/Guards/PrivateFileGuard.ts`
- [X] T116 [US7] Document observability and storage operations in `docs/observability.md` and `docs/storage.md`

**Checkpoint**: At this point, observability and file handling are independently testable

---

## Phase 10: User Story 8 - Use Minimal Web And Mobile Entry Screens (Priority: P3)

**Goal**: Web and mobile expose functional wireframe sign-in/registration/profile flows using shared contracts, typed query keys and shared Zod forms.

**Independent Test**: Open each client, sign in with valid credentials and confirm the current profile renders using shared contract definitions; invalid input is blocked before a request.

### Tests for User Story 8 (OPTIONAL - only if tests requested) ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T117 [P] [US8] Add shared DTO usage contract tests in `apps/web/tests/contract/auth-dto.test.ts` and `apps/mobile/tests/contract/auth-dto.test.ts`
- [X] T118 [P] [US8] Add FSD import-boundary and no-direct-fetch unit tests in `apps/web/tests/unit/fsd-boundaries.test.ts` and `apps/mobile/tests/unit/fsd-boundaries.test.ts`

### Implementation for User Story 8

- [X] T119 [P] [US8] Create the web Next.js App Router shell in `apps/web/package.json`, `apps/web/next.config.ts` and `apps/web/src/app/layout.tsx`
- [X] T120 [P] [US8] Create the web TanStack Query provider and typed key factory in `apps/web/src/shared/query/query-provider.tsx` and `query-key.factory.ts`
- [X] T121 [P] [US8] Create web React Hook Form adapters using shared Zod schemas in `apps/web/src/shared/forms/use-zod-form.ts` and `apps/web/src/shared/forms/form-provider.tsx`
- [X] T122 [P] [US8] Create web user entity API and mapper in `apps/web/src/entities/user/api/auth-api.ts` and `apps/web/src/entities/user/mapper.ts`
- [X] T123 [US8] Create the web auth feature facade and hooks in `apps/web/src/features/auth/api/login.ts`, `register.ts` and `apps/web/src/features/auth/model/use-auth.ts`
- [X] T124 [US8] Create web sign-in and registration wireframes in `apps/web/src/app/login/page.tsx` and `apps/web/src/app/register/page.tsx`
- [X] T125 [US8] Create the shadcn/ui wireframe field set in `apps/web/src/shared/ui/button.tsx`, `input.tsx` and `form-field.tsx`
- [X] T126 [US8] Wire web providers and toaster into `apps/web/src/app/layout.tsx` and `apps/web/src/shared/query/query-provider.tsx`
- [X] T127 [P] [US8] Create the Expo app shell in `apps/mobile/package.json`, `apps/mobile/app.json` and `apps/mobile/src/app.tsx`
- [X] T128 [P] [US8] Create the mobile TanStack Query provider and typed key factory in `apps/mobile/src/shared/query/query-provider.tsx` and `query-key.factory.ts`
- [X] T129 [P] [US8] Create mobile React Hook Form adapters using shared Zod schemas in `apps/mobile/src/shared/forms/use-zod-form.ts`
- [X] T130 [P] [US8] Create mobile user entity API and mapper in `apps/mobile/src/entities/user/api/auth-api.ts` and `apps/mobile/src/entities/user/mapper.ts`
- [X] T131 [US8] Create the mobile auth feature, login screen and profile screen in `apps/mobile/src/features/auth/api/login.ts`, `apps/mobile/src/screens/login-screen.tsx` and `apps/mobile/src/screens/profile-screen.tsx`
- [X] T132 [US8] Wire mobile navigation and localized alerts in `apps/mobile/src/app.tsx` and `apps/mobile/src/shared/ui/alert.ts`
- [X] T133 [US8] Configure Tailwind and shadcn/ui for web in `apps/web/tailwind.config.ts`, `postcss.config.mjs`, `components.json` and `apps/web/src/app/globals.css`
- [X] T134 [US8] Add typed auth mutation invalidation helpers in `apps/web/src/shared/query/invalidation.ts` and `apps/mobile/src/shared/query/invalidation.ts`

**Checkpoint**: At this point, both client shells are independently testable end to end

---

## Phase 11: User Story 9 - Exercise The Payment Lifecycle With A Mock Gateway (Priority: P3)

**Goal**: A developer registers beneficiaries, creates and holds a deal, splits and pays it out, inspects statuses and reviews structured mock-gateway logs without any bank credentials.

**Independent Test**: Using only `MockPaymentGatewayAdapter`, register one beneficiary of each subject type, create a deal, hold, split and pay it, then verify final statuses and operation logs; replay and conflict cases must behave deterministically.

### Tests for User Story 9 (OPTIONAL - only if tests requested) ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T135 [P] [US9] Add money, status transition and invalid-state unit tests in `apps/backend/tests/unit/payments-domain.test.ts`
- [X] T136 [P] [US9] Add payment use-case and idempotency unit tests in `apps/backend/tests/unit/payments-use-cases.test.ts`
- [X] T137 [P] [US9] Add payment endpoint contract tests in `apps/backend/tests/contract/payments.test.ts`
- [X] T138 [P] [US9] Add rollback, no-event-on-rollback and no-cache integration tests in `apps/backend/tests/integration/payments-transactions.test.ts`
- [X] T139 [P] [US9] Add payment mapper round-trip tests in `apps/backend/tests/unit/payments-mappers.test.ts`

### Implementation for User Story 9

- [X] T140 [P] [US9] Create payment errors and codes in `apps/backend/src/Core/Domain/PaymentDeal/Exceptions/PaymentError.ts`, carrying only `TypedError.code`, `TypedError.category` and `TypedError.context` per `data-model.md`
- [X] T141 [P] [US9] Create the money value object in `apps/backend/src/Core/Domain/PaymentDeal/ValueObjects/Money.ts`, enforcing positive integer semantics for `PaymentDeal.amountMinor`, ISO 4217 `PaymentDeal.currency`, non-negative `PaymentDeal.platformFeeMinor` and derived `PaymentDeal.netPayoutMinor` per `data-model.md`
- [X] T142 [P] [US9] Create payment status enums in `apps/backend/src/Core/Domain/PaymentDeal/Enums/PaymentStatus.ts`, covering `Beneficiary.verificationStatus`, `PaymentDeal.status`, `DealSplit.status` and `PaymentOperation.type` per `data-model.md`
- [X] T143 [P] [US9] Create the beneficiary domain entity in `apps/backend/src/Core/Domain/Beneficiary/Entities/Beneficiary.ts`, covering `Beneficiary.id`, `Beneficiary.userId`, `Beneficiary.subjectType`, `Beneficiary.verificationStatus`, `Beneficiary.requisites`, `Beneficiary.providerExternalId`, `Beneficiary.createdAt` and `Beneficiary.updatedAt` as defined in `data-model.md`
- [X] T144 [P] [US9] Create the payment deal domain entity in `apps/backend/src/Core/Domain/PaymentDeal/Entities/PaymentDeal.ts`, covering `PaymentDeal.id`, `PaymentDeal.userId`, `PaymentDeal.nominalAccountId`, `PaymentDeal.amountMinor`, `PaymentDeal.currency`, `PaymentDeal.platformFeeMinor`, `PaymentDeal.netPayoutMinor`, `PaymentDeal.status`, `PaymentDeal.createdAt` and `PaymentDeal.updatedAt` as defined in `data-model.md`
- [X] T145 [P] [US9] Create split and operation domain entities in `apps/backend/src/Core/Domain/PaymentDeal/Entities/DealSplit.ts` and `apps/backend/src/Core/Domain/PaymentDeal/Entities/PaymentOperation.ts`, covering `DealSplit.id`, `DealSplit.dealId`, `DealSplit.beneficiaryId`, `DealSplit.amountMinor`, `DealSplit.status`, `PaymentOperation.operationKey`, `PaymentOperation.dealId`, `PaymentOperation.type`, `PaymentOperation.payloadHash`, `PaymentOperation.result` and `PaymentOperation.createdAt` per `data-model.md`
- [X] T146 [P] [US9] Define payment domain events in `apps/backend/src/Core/Domain/PaymentDeal/Events/PaymentEvents.ts`, carrying `Buffered Domain Event.eventType`, `Buffered Domain Event.aggregateId`, `Buffered Domain Event.occurredAt`, `Buffered Domain Event.correlationId` and redacted payload per `data-model.md` without embedding deal status or money values for caching
- [X] T147 [P] [US9] Define payment application ports in `apps/backend/src/Core/Ports/PaymentGatewayPort.ts`, `apps/backend/src/Core/Ports/BeneficiaryRegistryPort.ts` and `apps/backend/src/Core/Ports/PaymentRepositoryPort.ts`
- [X] T148 [US9] Implement payment idempotency handling in `apps/backend/src/Core/Domain/PaymentDeal/Services/PaymentIdempotencyService.ts`, using `PaymentOperation.operationKey`, `PaymentOperation.payloadHash` and `PaymentOperation.result` per `data-model.md`
- [X] T149 [US9] Implement beneficiary registration in `apps/backend/src/Core/UseCases/Beneficiary/RegisterBeneficiaryUseCase.ts`, persisting `Beneficiary.subjectType`, `Beneficiary.requisites`, `Beneficiary.providerExternalId` and initial `Beneficiary.verificationStatus` per `data-model.md` through `IUnitOfWork`
- [X] T150 [US9] Implement deal creation in `apps/backend/src/Core/UseCases/PaymentDeal/CreateDealUseCase.ts`, persisting `PaymentDeal.nominalAccountId`, `PaymentDeal.amountMinor`, `PaymentDeal.currency`, `PaymentDeal.platformFeeMinor`, derived `PaymentDeal.netPayoutMinor` and initial `PaymentDeal.status` per `data-model.md`
- [X] T151 [US9] Implement deal hold in `apps/backend/src/Core/UseCases/PaymentDeal/HoldDealUseCase.ts`, guarding `PaymentDeal.status` transitions and recording `PaymentOperation.type`, `PaymentOperation.operationKey` and `PaymentOperation.payloadHash` per `data-model.md`
- [X] T152 [US9] Implement deal split in `apps/backend/src/Core/UseCases/PaymentDeal/SplitDealUseCase.ts`, validating `DealSplit.amountMinor` sums against `PaymentDeal.netPayoutMinor`, requiring verified `Beneficiary.verificationStatus` and recording `DealSplit.beneficiaryId` per `data-model.md`
- [X] T153 [US9] Implement payout and status retrieval in `apps/backend/src/Core/UseCases/PaymentDeal/PayoutDealUseCase.ts` and `apps/backend/src/Core/UseCases/PaymentDeal/GetDealStatusUseCase.ts`, driving `PaymentDeal.status` to `PAID` while never caching status or money per `data-model.md`
- [X] T154 [P] [US9] Add payment DTOs and shared Zod schemas in `packages/shared/src/dto/payments.ts` and `packages/shared/src/schemas/payments.ts`, validating `Beneficiary.requisites` per subject type and integer `PaymentDeal.amountMinor`, `PaymentDeal.currency` and `PaymentDeal.platformFeeMinor` per `data-model.md`
- [X] T155 [P] [US9] Create beneficiary TypeORM schema, mapper, repository, migration and subscriber in `apps/backend/src/Infrastructure/Persistence/Entities/Payment/BeneficiarySchema.ts`, `apps/backend/src/Infrastructure/Persistence/Mappers/BeneficiaryMapper.ts`, `apps/backend/src/Infrastructure/Persistence/Repositories/BeneficiaryRepository.ts`, `apps/backend/src/Infrastructure/Persistence/Migrations/20261128120400-create-beneficiaries.ts` and `apps/backend/src/Infrastructure/Persistence/Subscribers/BeneficiarySubscriber.ts`, covering every `Beneficiary` field and the unique `Beneficiary.providerExternalId` constraint per `data-model.md`
- [X] T156 [P] [US9] Create deal TypeORM schema, mapper, repository, migration and subscriber in `apps/backend/src/Infrastructure/Persistence/Entities/Payment/PaymentDealSchema.ts`, `apps/backend/src/Infrastructure/Persistence/Mappers/PaymentDealMapper.ts`, `apps/backend/src/Infrastructure/Persistence/Repositories/PaymentDealRepository.ts`, `apps/backend/src/Infrastructure/Persistence/Migrations/20261128120500-create-payment-deals.ts` and `apps/backend/src/Infrastructure/Persistence/Subscribers/PaymentDealSubscriber.ts`, covering every `PaymentDeal` field per `data-model.md`
- [X] T157 [P] [US9] Create split TypeORM schema, mapper, repository and migration in `apps/backend/src/Infrastructure/Persistence/Entities/Payment/DealSplitSchema.ts`, `apps/backend/src/Infrastructure/Persistence/Mappers/DealSplitMapper.ts`, `apps/backend/src/Infrastructure/Persistence/Repositories/DealSplitRepository.ts` and `apps/backend/src/Infrastructure/Persistence/Migrations/20261128120600-create-deal-splits.ts`, covering every `DealSplit` field per `data-model.md`
- [X] T158 [P] [US9] Create operation TypeORM schema, mapper, repository and migration in `apps/backend/src/Infrastructure/Persistence/Entities/Payment/PaymentOperationSchema.ts`, `apps/backend/src/Infrastructure/Persistence/Mappers/PaymentOperationMapper.ts`, `apps/backend/src/Infrastructure/Persistence/Repositories/PaymentOperationRepository.ts` and `apps/backend/src/Infrastructure/Persistence/Migrations/20261128120700-create-payment-operations.ts`, covering every `PaymentOperation` field and the unique deal/type constraint per `data-model.md`
- [X] T159 [US9] Implement `MockPaymentGatewayAdapter` in `apps/backend/src/Infrastructure/Gateways/MockPaymentGatewayAdapter.ts`, making no network calls, emitting one structured event per operation and replaying stored `PaymentOperation.result` per `data-model.md`
- [X] T160 [US9] Implement committed-event cache invalidation in `apps/backend/src/Core/Domain/PaymentDeal/Observers/PaymentCacheInvalidationSubscriber.ts` while keeping payment deals, splits, operations, money values and deal statuses out of `apps/backend/src/Core/Domain/Shared/Services/CacheKeyRegistry.ts` per `data-model.md`
- [X] T161 [US9] Wire payments domain, application, infrastructure and presentation providers in `apps/backend/src/Modules/PaymentsModule.ts` and `apps/backend/src/app.module.ts`
- [X] T162 [US9] Implement payment endpoints in `apps/backend/src/Presentation/Http/Controllers/PaymentsController.ts`, including `Idempotency-Key` handling and provider-detail-free responses
- [X] T163 [P] [US9] Add web beneficiary and deal entities plus deal feature API in `apps/web/src/entities/beneficiary/api/beneficiary-api.ts`, `apps/web/src/entities/deal/api/deal-api.ts` and `apps/web/src/features/deals/api/use-deals.ts`
- [X] T164 [P] [US9] Add mobile beneficiary and deal entities plus deal feature API in `apps/mobile/src/entities/beneficiary/api/beneficiary-api.ts`, `apps/mobile/src/entities/deal/api/deal-api.ts` and `apps/mobile/src/features/deals/api/use-deals.ts`
- [X] T165 [US9] Add web and mobile payment wireframes in `apps/web/src/widgets/deals/ui/deal-wizard.tsx` and `apps/mobile/src/screens/deals/deals-screen.tsx`
- [X] T166 [US9] Add payment mutation invalidation helpers in `apps/web/src/shared/query/invalidation.ts` and `apps/mobile/src/shared/query/invalidation.ts`

**Checkpoint**: All user stories are now independently functional

---

## Phase 12: Polish & Cross-Cutting Concerns

**Purpose**: Final validation, documentation and architectural compliance

- [X] T167 [P] Fix lint, typecheck and format failures across `apps/backend/src/`, `apps/web/src/`, `apps/mobile/src/` and `packages/shared/src/`
- [X] T168 [P] Fix unit and contract test failures across `apps/backend/tests/`, `apps/web/tests/` and `apps/mobile/tests/`
- [X] T169 [P] Fix integration and e2e test failures across `apps/backend/tests/integration/` and `apps/backend/tests/e2e/`
- [X] T170 [P] Record architecture decisions in `docs/adr/0001-typeorm-unit-of-work.md`, `docs/adr/0002-session-transport-strategy.md`, `docs/adr/0003-selective-caching.md` and `docs/adr/0004-mock-payment-gateway.md`
- [X] T171 [P] Audit logging, sessions and payments for secrets, tokens, raw session IDs and raw requisites in `apps/backend/src/core/logging/`, `apps/backend/src/modules/auth/` and `apps/backend/src/modules/payments/`
- [X] T172 [P] Verify TypeORM-only persistence and per-module file separation in `apps/backend/src/modules/users/`, `apps/backend/src/modules/auth/` and `apps/backend/src/modules/payments/`
- [X] T173 [P] Verify cache exclusions and typed query invalidation in `apps/backend/src/Core/Domain/Shared/Services/CacheKeyRegistry.ts`, `apps/web/src/shared/query/` and `apps/mobile/src/shared/query/`
- [X] T174 [P] Verify all client forms use shared Zod schemas in `apps/web/src/features/`, `apps/mobile/src/features/` and `packages/shared/src/schemas/`
- [X] T175 Run every validation scenario from `specs/001-monorepo-auth-foundation/quickstart.md` and record results in `docs/validation-report.md`
- [X] T176 [P] Update setup, architecture and operations documentation in `README.md` and `docs/architecture.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-11)**: All depend on Foundational completion; they can run in parallel if staffed, or sequentially in priority order
- **Polish (Phase 12)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational - no dependency on other stories
- **User Story 2 (P1)**: Depends on US1 runtime for end-to-end validation; no dependency on later stories
- **User Story 3 (P1)**: Depends on US2 identity and login; completes the shared session transport contract
- **User Story 4 (P2)**: Depends on US2 and US3 for sessions and transport; independently testable through the API
- **User Story 5 (P2)**: Depends on US2 and US3 for user linking and session creation
- **User Story 6 (P2)**: Depends on US2 and US3 for locale sources; also validates payment error codes after US9
- **User Story 7 (P3)**: Independent after Foundational; may validate using US2 sessions
- **User Story 8 (P3)**: Depends on US2 and US3 for real auth flows
- **User Story 9 (P3)**: Depends on US2 and US3 for authenticated callers; independently testable with the mock gateway

### Within Each User Story

- Tests MUST be written and fail before implementation
- Models and value objects before services and use cases
- Application ports before adapters
- Core implementation before endpoint and UI integration
- Story complete before marking it independently validated

### Parallel Opportunities

- All Setup and Foundational tasks marked `[P]` can run in parallel within their phase
- All test tasks within a story marked `[P]` can run in parallel
- Separate domain entities, schemas, mappers, repositories and migrations marked `[P]` can run in parallel
- Web and mobile client tasks marked `[P]` can run in parallel
- Different user stories can be implemented concurrently after Foundational if capacity allows

---

## Parallel Example: User Story 1

```bash
Task: "Add a config completeness contract test in apps/backend/tests/contract/local-env.test.ts"
Task: "Add a compose readiness and bucket-creation integration test in apps/backend/tests/integration/local-environment.test.ts"
```

## Parallel Example: User Story 2

```bash
Task: "Add register/login/me/logout contract tests in apps/backend/tests/contract/auth.test.ts"
Task: "Add unit tests for registration, duplicate email policy and credential verification in apps/backend/tests/unit/auth-use-cases.test.ts"
Task: "Create the user domain entity in apps/backend/src/Core/Domain/User/Entities/User.ts"
Task: "Create the TypeORM user schema in apps/backend/src/Infrastructure/Persistence/Entities/User/UserSchema.ts"
Task: "Create the explicit domain/ORM user mapper in apps/backend/src/Infrastructure/Persistence/Mappers/UserMapper.ts"
```

## Parallel Example: User Story 3

```bash
Task: "Add cookie/header transport contract tests in apps/backend/tests/contract/session-transport.test.ts"
Task: "Add session expiry, tampering and CSRF integration tests in apps/backend/tests/integration/session-lifecycle.test.ts"
Task: "Implement the web cookie transport and CSRF helper in apps/web/src/shared/api/cookie-transport.ts"
Task: "Implement the mobile header transport with secure storage in apps/mobile/src/shared/api/header-transport.ts"
```

## Parallel Example: User Story 4

```bash
Task: "Add session list/revoke contract tests in apps/backend/tests/contract/sessions.test.ts"
Task: "Add immediate revocation and cross-user ownership integration tests in apps/backend/tests/integration/session-revocation.test.ts"
Task: "Implement the web session list widget in apps/web/src/widgets/sessions/ui/session-list.tsx"
Task: "Implement mobile session revocation API and screen in apps/mobile/src/features/sessions/api/revoke-session.ts"
```

## Parallel Example: User Story 5

```bash
Task: "Add OAuth start/callback contract tests in apps/backend/tests/contract/oauth.test.ts"
Task: "Add provider selection, state validation and replay unit tests in apps/backend/tests/unit/oauth.test.ts"
Task: "Create the external identity domain entity in apps/backend/src/Core/Domain/Auth/Entities/ExternalIdentity.ts"
Task: "Implement the first OAuth provider adapter in apps/backend/src/Infrastructure/Gateways/OAuth/ProviderAAdapter.ts"
Task: "Implement the second OAuth provider adapter in apps/backend/src/Infrastructure/Gateways/OAuth/ProviderBAdapter.ts"
```

## Parallel Example: User Story 6

```bash
Task: "Add locale precedence contract tests in apps/backend/tests/contract/localized-errors.test.ts"
Task: "Add dictionary completeness, interpolation and fallback unit tests in apps/backend/tests/unit/localization.test.ts"
Task: "Implement web error toast display in apps/web/src/shared/ui/toaster.tsx"
Task: "Implement mobile alert display in apps/mobile/src/shared/ui/alert.ts"
```

## Parallel Example: User Story 7

```bash
Task: "Add log redaction and subscriber unit tests in apps/backend/tests/unit/logging.test.ts"
Task: "Add log destination, tracker and file storage integration tests in apps/backend/tests/integration/logging-storage.test.ts"
Task: "Finalize Axiom-compatible batching and delivery in apps/backend/src/Infrastructure/Logging/Subscribers/AxiomLogSubscriber.ts"
Task: "Create stored-file TypeORM schema, mapper, repository, migration and subscriber"
```

## Parallel Example: User Story 8

```bash
Task: "Add shared DTO usage contract tests in apps/web/tests/contract/auth-dto.test.ts"
Task: "Add FSD import-boundary and no-direct-fetch unit tests in apps/web/tests/unit/fsd-boundaries.test.ts"
Task: "Create the web TanStack Query provider and typed key factory"
Task: "Create the mobile TanStack Query provider and typed key factory"
Task: "Create web user entity API and mapper in apps/web/src/entities/user/api/auth-api.ts"
Task: "Create mobile user entity API and mapper in apps/mobile/src/entities/user/api/auth-api.ts"
```

## Parallel Example: User Story 9

```bash
Task: "Add money, status transition and invalid-state unit tests in apps/backend/tests/unit/payments-domain.test.ts"
Task: "Add payment endpoint contract tests in apps/backend/tests/contract/payments.test.ts"
Task: "Create the beneficiary domain entity in apps/backend/src/Core/Domain/Beneficiary/Entities/Beneficiary.ts"
Task: "Create the payment deal domain entity in apps/backend/src/Core/Domain/PaymentDeal/Entities/PaymentDeal.ts"
Task: "Create split and operation domain entities"
Task: "Create beneficiary TypeORM schema, mapper, repository, migration and subscriber"
Task: "Create deal TypeORM schema, mapper, repository, migration and subscriber"
```

---

## Implementation Strategy

### MVP First (User Stories 1-3)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: Start the Local Environment
4. Complete Phase 4: Register and Sign In With Email
5. Complete Phase 5: Use the Session From Web and Mobile
6. **STOP and VALIDATE**: Run the independent tests for US1-US3 and the quickstart auth scenario
7. Deploy/demo the P1 increment

### Incremental Delivery

1. Complete Setup + Foundational → foundation ready
2. Add US1 → validate environment → deploy/demo
3. Add US2 and US3 → validate registration and hybrid sign-in → deploy/demo (MVP)
4. Add US4 and US5 → validate session management and OAuth → deploy/demo
5. Add US6 and US7 → validate localized errors, observability and storage → deploy/demo
6. Add US8 and US9 → validate client shells and payment lifecycle → deploy/demo
7. Each increment preserves the independent testability of earlier stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. After Foundational:
   - Developer A: US2 → US3 → US4
   - Developer B: US5 → US6
   - Developer C: US7 → US8
   - Developer D: US9
3. Merge each story with its tests and checkpoint validation

---

## Notes

- `[P]` tasks = different files, no dependencies on incomplete tasks
- `[Story]` label maps tasks to user stories for traceability
- Every task includes at least one exact file path
- Constrained fields are cited to `data-model.md` in the implementing tasks that create or persist them
- Verify tests fail before implementing
- Commit after each task or logical group
- Stop at any checkpoint to validate the story independently
- Avoid vague tasks, same-file parallel conflicts and cross-story dependencies that break independence
