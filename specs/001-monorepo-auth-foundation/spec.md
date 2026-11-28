# Feature Specification: Monorepo Auth Foundation

**Feature Branch**: `001-monorepo-auth-foundation`

**Created**: 2026-11-28

**Status**: Draft

**Input**: User description: "Initialize base monorepo scaffolding, local environment
and basic authentication: local infrastructure (database, session store, object
storage with public/private buckets, env template), backend core (event-driven
logging with pluggable subscribers, global error capture, unified file storage),
users and session auth (email/password, OAuth2 strategies, Redis sessions with
device metadata, hybrid session transport, profile and session management), and
minimal web/mobile client scaffolding. Amendment: TypeORM-only PostgreSQL
persistence with per-module file separation and domain/ORM mappers, a user
`locale` preference, typed domain errors, RU/EN localization dictionaries, a
global localized error handler and web toasts. Second amendment: add a
`payments` domain module with Beneficiary and PaymentDeal models, application
ports and a logging mock payment gateway adapter."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Start the Local Environment (Priority: P1)

A developer clones the repository, fills in a single environment template and
starts the whole local runtime with one command. The relational store, session
store and object storage become available, and both public and private storage
areas exist without manual setup.

**Why this priority**: Without a reproducible environment, no other story can
be developed or tested.

**Independent Test**: From a clean checkout, create configuration from the
template, run the documented startup command and confirm all services become
ready and both storage areas are usable.

**Acceptance Scenarios**:

1. **Given** a clean checkout and no local services running, **When** the
   developer copies the environment template and starts the environment,
   **Then** all required services report ready within 10 minutes.
2. **Given** the environment is running for the first time, **When** the
   developer checks object storage, **Then** both public and private areas
   exist automatically.
3. **Given** the environment template, **When** the developer reviews it,
   **Then** every configuration key required by the applications is present
   and no real secret value is committed.

---

### User Story 2 - Register and Sign In With Email (Priority: P1)

A new user creates an account with an email address and password, then signs
in from either the browser or the mobile application. Invalid input is
rejected clearly, credentials are never stored in readable form, and a session
is created for the user.

**Why this priority**: This is the primary way users gain access and unlocks
all authenticated journeys.

**Independent Test**: Register a new account, sign out, sign in again with the
same credentials and confirm access to the profile capability.

**Acceptance Scenarios**:

1. **Given** an unused email and a valid password, **When** the user registers,
   **Then** the account is created and the password is stored only as a
   dedicated one-way derived value.
2. **Given** an existing account, **When** the user submits correct
   credentials, **Then** a session is created and bound to that account with
   an expiry time and device metadata.
3. **Given** a malformed email or weak password, **When** the user submits the
   form, **Then** the request is rejected with a field-specific explanation
   and no session is created.
4. **Given** an incorrect password, **When** the user attempts to sign in,
   **Then** access is denied with a generic credential error and no account
   existence information is disclosed.

---

### User Story 3 - Use the Session From Web and Mobile (Priority: P1)

A signed-in browser user has a session marker that page scripts cannot read
and that is sent automatically with later requests. A signed-in mobile user
receives a session identifier and sends it explicitly with later requests.
Both transports resolve to the same session semantics.

**Why this priority**: Hybrid transport is the contract that makes one auth
system usable by both clients without duplicating security logic.

**Independent Test**: Sign in from each client, then access the current
profile using only the transport issued to that client.

**Acceptance Scenarios**:

1. **Given** a successful browser sign-in, **When** the browser makes an
   authenticated request, **Then** the session is accepted without the page
   reading the session marker and cross-site request forgery protection is
   enforced.
2. **Given** a successful mobile sign-in, **When** the client sends the
   returned identifier in its dedicated request header, **Then** the session
   is accepted and the profile is returned.
3. **Given** a request with a missing, expired or tampered session identifier,
   **When** the protected capability is requested, **Then** access is denied
   and no account data is returned.

---

### User Story 4 - Manage Active Sessions And Sign Out (Priority: P2)

A signed-in user can see where they are signed in and close sessions they no
longer trust. Signing out closes the current session immediately.

**Why this priority**: Session visibility and revocation are the main security
benefits of server-side sessions.

**Independent Test**: Create two sessions, list them from one client, revoke
the other session and confirm the revoked session can no longer access a
protected capability.

**Acceptance Scenarios**:

1. **Given** two active sessions on different devices, **When** the user opens
   the session list, **Then** each session shows its device type, approximate
   location source data (IP) and last activity time without exposing the
   session identifier.
2. **Given** a listed session belonging to the user, **When** the user revokes
   it, **Then** that session stops working immediately and the current session
   remains valid.
3. **Given** an active current session, **When** the user signs out, **Then**
   the session is removed and repeated use of its identifier is rejected.
4. **Given** a session belonging to another user, **When** a user tries to
   revoke it, **Then** the attempt is denied.

---

### User Story 5 - Sign In Through an External Provider (Priority: P2)

A user can sign in using an external identity provider instead of a password.
The system supports a small initial set of providers behind one interchangeable
approach, so another provider can be added without changing the auth flow.

**Why this priority**: External sign-in broadens access while the extensibility
requirement keeps future provider work isolated.

**Independent Test**: Complete sign-in with one supported provider and confirm
a session is created and linked to the resulting user identity.

**Acceptance Scenarios**:

1. **Given** a supported provider and a new identity, **When** the user
   approves sign-in, **Then** an account is linked to that identity and a
   session is created.
2. **Given** a provider identity already linked to an account, **When** the
   user signs in again, **Then** the same account is used and a new session is
   created.
3. **Given** a provider callback that is missing required identity data or
   has an invalid state, **When** the callback is processed, **Then** sign-in
   is denied and no session is created.

---

### User Story 6 - Receive Errors In Preferred Language (Priority: P2)

A user receives error messages in the language they prefer. A preference
stored in the profile or session takes priority over the request language
header, which takes priority over the configured default. Browser users see
the server-provided message in a toast, and mobile users see the same message
in a platform alert; neither client keeps its own error dictionary.

**Why this priority**: Localized, consistent errors prevent failed sign-in and
session actions from becoming confusing support cases on either client.

**Independent Test**: Trigger a credential error with different locale sources
and verify the returned message language and its display on web and mobile.

**Acceptance Scenarios**:

1. **Given** a user profile with Russian locale and an English request header,
   **When** sign-in fails, **Then** the response message is Russian and the
   web client shows it in a toast.
2. **Given** no user profile locale and an English request header, **When** an
   error occurs, **Then** the response message is English.
3. **Given** no profile locale and a missing or unsupported request header,
   **When** an error occurs, **Then** the configured default language message
   is returned.
4. **Given** an unexpected infrastructure failure, **When** it occurs, **Then**
   the client receives only a standard localized message while full details
   are logged and sent to the error tracker.
5. **Given** a mobile client, **When** an error occurs, **Then** the alert
   displays the response message directly without a client-side dictionary.

---

### User Story 7 - Observe Runtime Health And Handle Files (Priority: P3)

An operator sees development logs in the console, centralized logs in the
shared log destination and archived log batches in file storage. Critical
errors are also sent to an error tracker. A developer can store and retrieve
files through one facility that works with both public and private areas.

**Why this priority**: Observability and file handling are foundational
capabilities required by later features, but they do not block the first
authentication release.

**Independent Test**: Trigger a normal event and an unhandled error, then
verify log and error destinations; upload and retrieve a file in each storage
area and verify private access is controlled.

**Acceptance Scenarios**:

1. **Given** normal application activity, **When** events are emitted, **Then**
   structured records appear in the console, the central log destination and
   the scheduled batch archive.
2. **Given** an unhandled critical error, **When** it occurs, **Then** it is
   recorded in logs and forwarded to the error tracker with no credentials,
   tokens or session identifiers included.
3. **Given** a file to store, **When** it is uploaded to either storage area,
   **Then** it can be retrieved through the same facility and private files
   require authorization.

---

### User Story 8 - Use Minimal Web And Mobile Entry Screens (Priority: P3)

A user can reach simple sign-in and registration screens on the web and a
sign-in screen on mobile. The screens are intentionally basic wireframes and
consume the same shared data contracts as the backend.

**Why this priority**: Client shells make the foundation demonstrable end to
end while deferring visual design.

**Independent Test**: Open each client, complete sign-in and confirm the
current profile is displayed using shared contract definitions.

**Acceptance Scenarios**:

1. **Given** the web client, **When** a visitor opens the sign-in and
   registration pages, **Then** both render usable forms built from the
   project's component library.
2. **Given** the mobile client, **When** a user signs in, **Then** the profile
   is displayed and shared types are used for the request and response data.
3. **Given** valid credentials entered in either client, **When** sign-in is
   submitted, **Then** the session flow succeeds and errors are shown in a
   readable form.

---

### User Story 9 - Exercise The Payment Lifecycle With A Mock Gateway (Priority: P3)

A product owner or developer can register beneficiaries, open a deal on the
nominal account, hold funds, split a payout and inspect status transitions
without a real bank connection. Every gateway operation is logged so the
lifecycle is observable and testable from the first iteration.

**Why this priority**: The payment foundation is required by later settlement
features, but it does not block authentication release readiness.

**Independent Test**: Using only the mock gateway, register one beneficiary of
each subject type, create a deal, hold and split a payment, then verify final
statuses and operation logs.

**Acceptance Scenarios**:

1. **Given** a signed-in user, **When** they register a beneficiary with any
   supported subject type, **Then** the beneficiary is linked to their account
   with requisites, verification status and a provider external identifier.
2. **Given** a registered beneficiary, **When** a deal is created with an
   amount and platform fee, **Then** it is recorded against the nominal
   account in a held state.
3. **Given** a held deal, **When** the split or payout use case is invoked,
   **Then** the deal moves through the expected statuses and the mock gateway
   records each operation.
4. **Given** no bank credentials, **When** payment use cases are called, **Then**
   they complete through the mock adapter and no external provider is contacted.
5. **Given** an invalid payment state or missing requisites, **When** an
   operation is requested, **Then** a typed localized payment error is
   returned without exposing gateway implementation details.

### Edge Cases

- Duplicate email registration attempt.
- Password that passes client checks but is rejected by server policy.
- Concurrent sign-out and session revocation for the same session.
- Expired session presented after the user has changed their password.
- Provider callback replay or mismatched state value.
- Session list containing a session whose device metadata is missing.
- File storage destination not yet initialized when the first upload occurs.
- Log transport unavailable while application events continue to be emitted.
- Unsupported, malformed or missing locale preference or request language.
- Localization dictionary missing a code, requiring a logged fallback.
- Error code with contextual parameters that cannot be interpolated.
- Web toast triggered while the current session expires concurrently.
- Beneficiary requisites missing or invalid for the selected subject type.
- Duplicate provider external identifier returned by the mock gateway.
- Hold or split invoked twice for the same deal.
- Provider verification status conflicting with locally stored status.
- Zero, negative or wrongly rounded deal amount or platform fee.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST provide a single documented command that starts
  every local runtime dependency required for development.
- **FR-002**: The system MUST provide a configuration template listing all
  required environment values with placeholders instead of real secrets.
- **FR-003**: Local object storage MUST initialize public and private areas
  automatically on first start.
- **FR-004**: The system MUST allow account creation using an email address
  and password after validating both values.
- **FR-005**: The system MUST store passwords only as salted one-way derived
  values produced by a dedicated password-hashing function.
- **FR-006**: The system MUST deny duplicate email registrations without
  disclosing whether an account exists to unauthenticated callers.
- **FR-007**: The system MUST issue a time-limited server-side session on
  successful email/password or external-provider sign-in.
- **FR-008**: Each session MUST record the owning account, expiry time,
  creation time, last activity time, IP address, user agent and client type.
- **FR-009**: The system MUST expose one shared session extraction mechanism
  that both web and native transports use to resolve the current session.
- **FR-010**: Browser sessions MUST use a marker that is inaccessible to page
  scripts and MUST enforce cross-site request forgery protection.
- **FR-011**: Native sessions MUST be returned to the client and accepted from
  a dedicated request header on subsequent calls.
- **FR-012**: The system MUST provide current-profile retrieval for the
  authenticated account.
- **FR-013**: The system MUST provide sign-out that immediately removes the
  current session.
- **FR-014**: The system MUST provide a list of active sessions for the
  current account that omits raw session identifiers.
- **FR-015**: The system MUST allow the current account to revoke any of its
  own sessions, with the change taking effect immediately.
- **FR-016**: The system MUST support external-provider sign-in through an
  interchangeable provider approach, with one to two providers in the first
  release.
- **FR-017**: The system MUST emit structured log events to interchangeable
  destinations: local console, centralized logging and batched archive.
- **FR-018**: The system MUST forward unhandled critical errors to an error
  tracker in addition to logging them.
- **FR-019**: Log and error records MUST NOT contain passwords, session
  identifiers or other credentials.
- **FR-020**: The system MUST provide one file-storage facility for storing
  and retrieving files in both public and private areas.
- **FR-021**: Private files MUST be retrievable only by authorized callers.
- **FR-022**: Web and mobile clients MUST use the shared data contracts for
  registration, sign-in and profile responses.
- **FR-023**: Web and mobile sign-in screens MUST be functional wireframes
  without final visual design.
- **FR-024**: Password reset, multi-factor authentication, refresh tokens and
  email verification MUST be excluded from this release.
- **FR-025**: PostgreSQL persistence MUST use TypeORM exclusively; Prisma and
  other object-relational mappers MUST NOT be used.
- **FR-026**: Inside each domain module, TypeORM entities, repositories,
  migrations and database subscribers MUST be declared in separate files.
- **FR-027**: Domain models and TypeORM entities MUST be distinct types and
  MUST be converted through explicit mappers at the infrastructure boundary.
- **FR-028**: The user domain model and persistence entity MUST include a
  `locale` preference used to select the error message language.
- **FR-029**: Domain and Application layers MUST use strictly typed error
  classes derived from a base `AppError`/`DomainError`. Each error MUST carry
  a stable code and contextual parameters, and MUST NOT carry HTTP statuses
  or message text.
- **FR-030**: The backend MUST provide localization dictionaries for at least
  Russian and English covering every defined error code.
- **FR-031**: A single global error handler MUST resolve language in this
  order: user profile or session locale, request language header, configured
  default language.
- **FR-032**: The global error handler MUST map error codes to HTTP statuses
  and attach a human-readable localized `message` from the server dictionary.
- **FR-033**: Unexpected infrastructure or technical failures MUST be masked
  to clients with a standard localized message, while full details are logged
  and forwarded to the error tracker without credentials or session IDs.
- **FR-034**: The web client MUST display the response `message` through a
  shadcn/ui toast, and the mobile client MUST display the same field in a
  platform alert. Clients MUST NOT store backend error dictionaries.
- **FR-035**: A `payments` domain module MUST exist with Domain, Application,
  Infrastructure and Presentation layers.
- **FR-036**: The payments Domain MUST define `Beneficiary` and `PaymentDeal`
  entities that are independent of framework and persistence concerns.
- **FR-037**: TypeORM schemas for `Beneficiary` and `PaymentDeal` MUST be kept
  in separate files inside the payments module, together with separate
  repository, migration, subscriber and mapper files.
- **FR-038**: A `Beneficiary` MUST record its owning user, subject type, bank
  verification status, payout requisites and provider external identifier.
  Supported subject types MUST be individual, self-employed person, sole
  proprietor and legal entity.
- **FR-039**: A `PaymentDeal` MUST record the nominal account deal, amount,
  platform fee and current hold/payout status.
- **FR-040**: The payments Application layer MUST define abstract ports,
  including `IPaymentGatewayPort` and `IBeneficiaryRegistryPort`. Payment use
  cases MUST depend only on these ports and on domain entities.
- **FR-041**: The payments Infrastructure layer MUST provide a
  `MockPaymentGatewayAdapter` implementing `IPaymentGatewayPort`, with no real
  bank or provider API calls.
- **FR-042**: The mock adapter MUST log every payment operation as a structured
  event and MUST support exercising the full beneficiary and deal lifecycle.
- **FR-043**: Other modules MUST be able to invoke payment use cases through
  Application interfaces without receiving bank or gateway implementation
  details.
- **FR-044**: Payment failures MUST use the common typed error hierarchy with
  stable codes such as `PAYMENTS.INVALID_DEAL_STATE` and localized messages.

### Payments Module Structure

- **Domain**: `Beneficiary` and `PaymentDeal` entities, money and status value
  objects, and payment-specific domain errors.
- **Application**: beneficiary registration, deal creation, hold, split/payout
  and status use cases, plus `IPaymentGatewayPort` and
  `IBeneficiaryRegistryPort` interfaces.
- **Infrastructure**: separate TypeORM schemas, repositories, migrations,
  subscribers and mappers for each payment entity, plus
  `MockPaymentGatewayAdapter`.
- **Presentation**: request and response adapters that reuse shared contracts
  and expose payment use cases without provider details.
- Each concern listed above MUST be declared in its own file within the
  `payments` module.

### Key Entities *(include if feature involves data)*

- **User**: An account identified by a unique email address, with a protected
  credential, a minimal profile and a `locale` preference (RU/EN) used for
  error localization. Its domain model and TypeORM persistence entity are
  separate representations connected by an explicit mapper.
- **Session**: A time-limited grant tied to one user, carrying creation time,
  expiry, last activity and device context.
- **Device Context**: The reported user agent, IP address and client type
  associated with a session.
- **External Identity**: A link between a user account and an identity granted
  by an external provider.
- **Stored File**: A file placed in a public or private area with an access
  classification and retrieval path.
- **Log Event**: A structured operational record emitted to one or more
  destinations without sensitive values.
- **Typed Error**: A domain or application failure identified by a stable code
  and contextual parameters, independent of HTTP and display text.
- **Localized Error Message**: A server-side mapping of an error code and
  locale to the human-readable message returned to clients.
- **Beneficiary**: A payout recipient linked to a user, with subject type,
  bank verification status, requisites and provider external identifier. Its
  domain model and TypeORM schema are separate representations.
- **PaymentDeal**: A settlement on the nominal account carrying amount,
  platform fee, hold/payout status and timestamps. Its domain model and
  TypeORM schema are separate representations.
- **Payment Gateway Port**: An Application-layer contract for gateway
  operations that hides the concrete bank or provider from payment use cases.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A developer reaches a fully running local environment in 10
  minutes or less from a clean checkout using the documented steps.
- **SC-002**: 100% of configuration keys needed by the applications appear in
  the environment template, with zero real secret values committed.
- **SC-003**: At least 95% of valid registration and sign-in attempts complete
  within 3 seconds from the user's perspective in the local environment.
- **SC-004**: 100% of revoked or expired sessions fail to access protected
  capabilities on the first subsequent attempt.
- **SC-005**: 100% of created sessions contain user, expiry and device metadata
  that can be shown in the active-session list.
- **SC-006**: 100% of triggered critical errors appear in the error tracker,
  and a review of 20 sampled log records finds zero sensitive values.
- **SC-007**: 100% of public and private file upload/retrieval attempts succeed
  through the shared facility, and private files are denied without
  authorization.
- **SC-008**: Both web and mobile clients complete a sign-in and profile view
  in 3 attempts or fewer for 95% of test users.
- **SC-009**: 100% of defined error codes have both Russian and English
  messages in the server dictionaries.
- **SC-010**: 100% of sampled error responses match the locale priority rule,
  and missing or unsupported locales fall back to the default in 100% of
  cases.
- **SC-011**: 100% of web error messages are shown as toasts using the server
  `message` field, with zero client-side error dictionaries.
- **SC-012**: 100% of domain and application errors carry a stable code and
  context, with zero HTTP statuses or display texts in those layers.
- **SC-013**: 100% of PostgreSQL access uses TypeORM, with zero Prisma usage,
  and entities, repositories, migrations, subscribers and mappers are stored
  in separate files inside their domain modules.
- **SC-014**: 100% of payment components reside in the four `payments` layers,
  with zero Domain or Application imports from Infrastructure.
- **SC-015**: 100% of registered beneficiaries and created deals contain every
  required field defined for their entity.
- **SC-016**: 100% of mock gateway operations produce structured log entries,
  with zero external bank calls in the test environment.
- **SC-017**: A test harness can invoke all payment use cases with zero
  provider credentials and reach the expected deal status in under 3 seconds.

## Assumptions

- The initial release targets first-party browser and native clients only.
- External sign-in is limited to one or two providers using a standard
  authorization-code flow with state validation.
- Session and file-storage lifetimes use configurable defaults; exact values
  are chosen during planning and documented for operators.
- Browser clients rely on secure cookie semantics; native clients store the
  returned identifier using platform-provided secure storage.
- Email verification, password reset, multi-factor authentication and refresh
  tokens are deferred to a later feature.
- Web and mobile screens are wireframes; visual design is a separate effort.
- Supported locales in the first release are Russian and English, with
  English as the configured default when no preference can be resolved.
- An authenticated user's profile `locale` is authoritative; a session may
  carry the same preference for requests made before profile data is loaded.
- TypeORM, per-module file separation, explicit mappers, RU/EN dictionaries,
  global error handling and shadcn/ui toasts are explicit constitution-derived
  constraints for this release, not optional planning suggestions.
- No real bank or payment provider is integrated in this release; the mock
  gateway is deterministic and sufficient for lifecycle testing.
- Nominal account details and platform fee rules use configurable defaults
  chosen during planning.
- Beneficiary subject types are limited to the four listed in the constitution;
  additional types are deferred to a later feature.
