# Feature Specification: Web Application Shell And Task Marketplace UI

**Feature Branch**: `004-web-shadcn-ui`

**Created**: 2026-11-30

**Status**: Draft

**Input**: User description: "Спроектировать и реализовать веб-интерфейс в apps/web полностью на базе компонентов и блоков shadcn/ui (включая компонент Sidebar) с соблюдением FSD-архитектуры и ООП-слоя работы с API. Обязательный набор компонентов shadcn/ui: sidebar, breadcrumb, card, badge, button, input, textarea, select, tabs, dialog, sheet, alert-dialog, table, avatar, dropdown-menu, separator, skeleton, sonner (toast). Не писать кастомные UI-примитивы с нуля. Главный каркас (AppShell через SidebarProvider + Sidebar + SidebarInset) с навигацией, кнопкой быстрого создания задачи и меню профиля. Экран ленты задач /tasks с фильтрами, сеткой Card, Skeleton и пустым состоянием. Детальная страница /tasks/[id] в две колонки с откликами и статусом безопасной сделки. Формы создания задачи и отклика через Sheet/Dialog на React Hook Form + Zod (схемы из packages/shared), уведомления через sonner, обновление кэша через фабрику ключей TanStack Query. Строгое разделение по слоям FSD (shared, entities, features, widgets, app), вся логика запросов и маппинга вынесена из JSX в ООП-сервисы и репозитории."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Navigate A Unified Application Shell (Priority: P1)

An authenticated user opens any screen of the web application and works inside one consistent shell: a collapsible left sidebar with the main sections, a quick "create task" action, and a profile menu with an avatar, plus a top bar that shows the current location as breadcrumbs. The shell works on desktop and mobile and supports both light and dark themes.

**Why this priority**: The shell is the container for every other screen; without it users cannot reach the marketplace, finance, or settings areas consistently.

**Independent Test**: Can be fully tested by signing in, opening the shell, visiting each navigation section, collapsing/expanding the sidebar, opening the profile menu, switching theme, and verifying breadcrumbs and active-section highlighting update correctly on desktop and mobile widths.

**Acceptance Scenarios**:

1. **Given** an authenticated user on any screen, **When** the page loads, **Then** they see the sidebar with sections "Биржа задач", "Мои задачи", "Мои отклики", "Финансы и бенефициар", "Настройки и сессии", a quick task-creation action, and a profile menu with an avatar at the bottom.
2. **Given** the user navigates to a section, **When** the section becomes active, **Then** the sidebar highlights the active item and the top-bar breadcrumbs reflect the current location.
3. **Given** the user is on a task detail screen, **When** the breadcrumbs render, **Then** they show the path back to the task feed and the current task.
4. **Given** a narrow/mobile viewport, **When** the user opens navigation, **Then** the sidebar is presented in an overlay and can be dismissed without losing the current screen.
5. **Given** the user opens the profile menu, **When** the menu displays, **Then** it offers profile and session/logout options and closes predictably on selection, outside click, or keyboard dismissal.
6. **Given** the user switches between light and dark theme, **When** the theme changes, **Then** all shell surfaces, text, borders, and controls remain readable in both themes.

---

### User Story 2 - Browse And Filter The Task Feed (Priority: P1)

A user browses available tasks on the task feed, narrows results with a search field, status filter, budget filter, and quick tabs, and opens a task of interest. While data loads they see placeholder skeletons; when no task matches they see a clear empty state with an action to create a task.

**Why this priority**: The task feed is the primary discovery surface and the entry point to proposing work.

**Independent Test**: Can be fully tested by opening `/tasks`, loading the feed, applying each filter and tab combination, observing loading placeholders during fetch, and forcing an empty result to verify the empty state and its action.

**Acceptance Scenarios**:

1. **Given** the task feed is loading, **When** the screen renders before data arrives, **Then** task cards are replaced by skeleton placeholders and the layout does not shift unexpectedly when data appears.
2. **Given** the feed has tasks, **When** it renders, **Then** each task appears as a card showing title, short description, budget, deadline, status badge, and response count.
3. **Given** the user types a search term, **When** the search is applied, **Then** only tasks matching the term are shown and the results update without a full page reload.
4. **Given** the user selects a status or budget filter, **When** the filter is applied, **Then** the feed shows only matching tasks and the active filter is visible.
5. **Given** multiple feed tabs exist (for example, available tasks versus the user's tasks), **When** the user switches tabs, **Then** the feed content and relevant filters update to the selected tab.
6. **Given** no task matches the current search or filters, **When** results are empty, **Then** the feed shows a friendly empty state with a primary action to create a task (or clear filters).
7. **Given** the feed request fails, **When** the error is returned, **Then** the user sees a clear error notification and is not left with a blank screen.

---

### User Story 3 - Open A Task And Act According To Role (Priority: P1)

A user opens a task detail screen with a two-column layout: the left side shows the task description and the list of proposals from performers, and the right side shows task parameters and the safe-deal status on the nominal account. The available actions depend on whether the user is the task owner or a performer, and on the current task and deal status.

**Why this priority**: The task detail screen is where the core marketplace decision happens (propose, select performer, deliver work, confirm completion) and where escrow trust is communicated.

**Independent Test**: Can be fully tested by opening a task as a performer, as the task owner, and as an unrelated user, and by exercising each role- and status-dependent action through its confirmation step.

**Acceptance Scenarios**:

1. **Given** a task detail request is loading, **When** the screen renders, **Then** the description, proposals, and parameter areas show loading placeholders instead of partial or broken content.
2. **Given** a task with proposals, **When** the owner views the detail screen, **Then** each proposal appears as a card with the performer avatar, name/reference, offered price, proposed term, cover message, and a "select performer" action guarded by a confirmation dialog.
3. **Given** the owner confirms performer selection, **When** the selection succeeds, **Then** the task, proposal list, and safe-deal status refresh and the user sees a success notification.
4. **Given** the owner opens the confirmation dialog and then cancels, **When** the dialog closes, **Then** no selection is performed and the screen state is unchanged.
5. **Given** a user is not the task owner, **When** they view the detail screen, **Then** they do not see owner-only actions such as selecting a performer or confirming completion.
6. **Given** an eligible performer views a published task they have not applied to, **When** they act, **Then** they can open a response form to submit a proposal.
7. **Given** the assigned performer views an in-progress task, **When** they act, **Then** they can submit work for review; **Given** the owner views a task in review, **When** they act, **Then** they can confirm completion.
8. **Given** the task detail screen, **When** the safe-deal card renders, **Then** it shows the task's financial parameters and the escrow status in a way that avoids exposing internal provider identifiers or raw gateway data.
9. **Given** the task detail request fails or the task is unavailable, **When** the screen renders, **Then** the user sees a clear not-found or error state with a way back to the task feed.

---

### User Story 4 - Create A Task And Submit A Proposal Through Forms (Priority: P2)

A customer creates a new task from a quick action, and a performer submits a proposal to a task, both through focused overlay forms opened in a sheet or dialog. Forms validate input inline using shared validation rules, disable submission while sending, and report success or failure with notifications.

**Why this priority**: Task creation and proposals feed the marketplace; they are essential but depend on the shell and feed existing first.

**Independent Test**: Can be fully tested by opening each form, submitting invalid and valid data, observing inline validation, confirming success notifications and refreshed lists, and simulating a server error to verify error notifications.

**Acceptance Scenarios**:

1. **Given** the user triggers "create task", **When** the form opens, **Then** it appears as a sheet or dialog over the current screen with fields for title, description, budget, currency, and deadline.
2. **Given** the user submits empty or invalid task data, **When** validation runs, **Then** field-level messages appear, submission is blocked, and no request is sent.
3. **Given** the user submits valid task data, **When** the request succeeds, **Then** the form closes, a success notification appears, and the affected task lists refresh.
4. **Given** the user opens the proposal form for a published task, **When** they submit a cover message, proposed price, and proposed term, **Then** the proposal is recorded and a success notification appears.
5. **Given** any form request fails, **When** the server returns an error, **Then** the localized error message from the server is shown as a notification and the user's input is preserved so they can retry.
6. **Given** the user closes an overlay form without submitting, **When** it dismisses, **Then** no request is sent and no cached data changes.

---

### User Story 5 - Review Finance, Beneficiary, And Session Screens (Priority: P2)

A user can review their financial and beneficiary information and manage their account sessions from dedicated screens that share the same shell, visual language, loading/empty states, and notification behavior as the marketplace screens.

**Why this priority**: These sections complete the navigation promised by the shell and are needed for payouts and account safety, but the marketplace core delivers the primary value first.

**Independent Test**: Can be fully tested by navigating to the finance/beneficiary screen and the settings/sessions screen and verifying data presentation, table/list usage, loading and empty states, and session actions.

**Acceptance Scenarios**:

1. **Given** the user opens "Финансы и бенефициар", **When** data loads, **Then** beneficiary readiness and related financial summary information are presented with clear states and without exposing internal provider secrets.
2. **Given** the user opens "Настройки и сессии", **When** sessions load, **Then** active sessions are presented in a structured list/table with relevant device/session information and a revoke action where allowed.
3. **Given** the user revokes a session, **When** the action succeeds, **Then** the session list refreshes and a success notification appears; **When** it fails, **Then** a clear error notification appears.
4. **Given** a screen has no data, **When** it renders, **Then** it shows a defined empty state rather than a blank area.

---

### Edge Cases

- What happens when the sidebar is collapsed, the viewport is resized across the mobile breakpoint, and the user opens navigation?
- How does the shell prevent breadcrumbs from showing stale or wrong labels when a screen loads a task by identifier?
- What happens when the task feed returns results while filters change rapidly (out-of-order responses)?
- How does the empty task feed behave when filters are active versus when there are simply no tasks at all?
- What happens when the user closes a form overlay mid-submission or double-clicks submit?
- How does the task detail screen behave when proposals are empty, numerous, or removed between load and selection?
- What happens when role-based actions are visible at load but the task status changes on the server before the user acts?
- How does the safe-deal card behave when escrow status is pending, held, released, or failed?
- What happens when a localized server error message is unavailable or the network is offline?
- How are long titles, descriptions, budgets, and deadlines displayed without breaking card or layout alignment?
- How does the interface behave for users without a completed beneficiary profile, and for users with no permissions on a task?
- How does the theme behave before and after first paint to avoid a flash of the wrong theme?

## Requirements *(mandatory)*

### Functional Requirements

#### Application Shell And Navigation

- **FR-001**: System MUST provide a single application shell wrapping all authenticated screens, composed of a collapsible left sidebar, a top bar with a sidebar toggle and breadcrumbs, and a main content area.
- **FR-002**: The sidebar MUST contain navigation entries for "Биржа задач", "Мои задачи", "Мои отклики", "Финансы и бенефициар", and "Настройки и сессии", highlight the active section, and navigate without full page reloads.
- **FR-003**: The sidebar MUST provide a quick task-creation action and a profile menu with the user's avatar at its bottom, offering profile and sign-out options.
- **FR-004**: The top bar MUST display breadcrumbs that reflect the current location, including task-specific breadcrumbs on task detail screens, and MUST provide the sidebar toggle.
- **FR-005**: System MUST support responsive behavior where the sidebar collapses on desktop and becomes a dismissible overlay on mobile.
- **FR-006**: System MUST support light and dark themes applied consistently to all screens, with the user's theme choice persisted and no flash of the wrong theme on load.
- **FR-007**: The shell MUST remain usable with keyboard-only navigation, with visible focus states and appropriate accessible labels for navigation and icon-only controls.

#### Task Feed

- **FR-008**: System MUST provide a task feed screen at `/tasks` presenting tasks in a responsive grid of cards, each showing title, short description, budget, deadline, status badge, and response count.
- **FR-009**: The task feed MUST provide a text search input, a status filter, a budget filter, and quick-switch tabs, and MUST reflect the currently applied filters.
- **FR-010**: Search and filter changes MUST update the feed without a full page reload and MUST only display tasks matching all active criteria.
- **FR-011**: The task feed MUST show skeleton placeholders while loading and MUST avoid disruptive layout shifts when content arrives.
- **FR-012**: The task feed MUST show a friendly empty state with a clear primary action when no tasks match, distinguishing "no tasks yet" from "no results for current filters" where practical.
- **FR-013**: The task feed MUST show a clear error state/notification when loading fails and MUST allow the user to retry.
- **FR-014**: The task feed MUST support pagination when results exceed one page and MUST keep pagination and filter state consistent.

#### Task Detail

- **FR-015**: System MUST provide a task detail screen at `/tasks/[id]` with a two-column layout: the primary column shows task description and proposals, and the secondary column shows task parameters and safe-deal (escrow) status.
- **FR-016**: The proposals area MUST present each proposal with performer avatar and reference, offered price, proposed term, cover message, and current status.
- **FR-017**: The task owner MUST be able to select a performer through a confirmation dialog that clearly states the consequence before confirming, and MUST be able to cancel without side effects.
- **FR-018**: System MUST expose only role- and status-appropriate actions: eligible performers can submit proposals; the assigned performer can submit work for review; the owner can select a performer and confirm completion; unrelated users see read-only information where permitted.
- **FR-019**: The safe-deal card MUST show task financial parameters and escrow status (for example, awaiting hold, funds held, released, failed) without exposing internal provider identifiers, raw gateway payloads, or secrets.
- **FR-020**: The task detail screen MUST show loading placeholders for its sections and a clear not-found/error state with a path back to the feed when the task cannot be loaded.
- **FR-021**: After any successful task, proposal, or deal action, the affected detail and list views MUST refresh so users do not see stale statuses.

#### Forms And Notifications

- **FR-022**: Task creation and proposal submission MUST use focused overlay forms (sheet or dialog) with fields that cover the corresponding shared contract input.
- **FR-023**: All forms MUST validate input inline using shared validation rules, MUST block submission on invalid input, and MUST surface field-level messages.
- **FR-024**: Forms MUST prevent duplicate submissions while a request is in flight and MUST preserve user input when a request fails.
- **FR-025**: All successful actions and all API errors MUST be communicated to the user through non-blocking toast notifications, displaying the localized message provided by the server for errors.
- **FR-026**: Successful mutations MUST refresh affected cached data through the application's centralized query-key factory and invalidation mechanism.

#### Finance, Beneficiary, And Sessions

- **FR-027**: System MUST provide a finance/beneficiary screen presenting beneficiary readiness and related financial summary information in a structured, readable form.
- **FR-028**: System MUST provide a settings/sessions screen listing active sessions with relevant session/device information in a structured table or list.
- **FR-029**: System MUST allow revoking an individual session where permitted, and MUST refresh the session list and notify the user of the outcome.

#### Quality, Architecture, And Component Constraints

- **FR-030**: The interface MUST be built exclusively from the official shadcn/ui component library; custom UI primitives MUST NOT be created from scratch, and all layout and styling MUST use shadcn/ui tokens and components with light/dark theme support.
- **FR-031**: The interface MUST install and use the following shadcn/ui components where their responsibility applies: `sidebar`, `breadcrumb`, `card`, `badge`, `button`, `input`, `textarea`, `select`, `tabs`, `dialog`, `sheet`, `alert-dialog`, `table`, `avatar`, `dropdown-menu`, `separator`, `skeleton`, and `sonner`. Components MAY be used in their composed sub-parts and combined into blocks.
- **FR-032**: The web application MUST follow Feature-Sliced Design with the layers `shared`, `entities`, `features`, `widgets`, and `app`, and each layer MUST respect its dependency direction.
- **FR-033**: All network access and DTO-to-domain mapping MUST live in object-oriented services/repositories outside JSX; UI components MUST NOT perform direct network calls or contain transport/mapping logic.
- **FR-034**: All screens MUST be reachable and usable on typical desktop and mobile widths without horizontal scrolling of primary content.
- **FR-035**: All interactive controls MUST have accessible names, visible focus indication, and operable behavior via keyboard.
- **FR-036**: The web application MUST be initialized with shadcn/ui for the workspace before screens are built, including the shadcn configuration file, component aliases pointing into the shared UI layer, required peer dependencies, and installation of every mandatory component from FR-031.
- **FR-037**: The web application MUST use the current generation of Tailwind CSS with CSS-first configuration: design tokens, color variables, radii, and sidebar/chart theme values MUST live in the global CSS file (via `@theme`/CSS custom properties and `@import "tailwindcss"`), and theme behavior MUST NOT depend on a JavaScript Tailwind config file.
- **FR-038**: The existing Tailwind setup MUST be migrated to the CSS-first model, replacing legacy `@tailwind` directives and JS-config theme definitions while preserving the shadcn/ui light/dark token names and visual consistency.

### Key Entities *(include if feature involves data)*

- **User**: The authenticated person using the web application; determines available navigation, role-based actions, avatar, and profile menu content.
- **Task**: A work request shown in the feed and on the detail screen; key attributes include title, description, budget, deadline, status, response count, and owner.
- **Proposal (Response)**: A performer's offer shown in the detail screen; key attributes include performer reference/avatar, cover message, proposed price, proposed term, and status.
- **Escrow Deal**: The safe-deal record shown in the task detail sidebar; key attributes include held amount, platform commission context, and lifecycle status (awaiting hold, held, released, failed).
- **Beneficiary Profile**: The performer payout readiness shown on the finance/beneficiary screen; key attributes include completion/readiness state.
- **Session**: An active signed-in device shown on the settings/sessions screen; key attributes include device/session description and revocation availability.
- **Breadcrumb Trail**: The navigational representation of the user's location derived from the current route and loaded entity titles.
- **Navigation Section**: A top-level destination represented in the sidebar with its label, icon, and active state.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of authenticated screens render inside the shared shell with a working sidebar, breadcrumb trail, and profile menu; users can reach every top-level section in at most two interactions from any screen.
- **SC-002**: The active section and breadcrumb location are correct on 100% of navigated screens, including task detail screens identified by task.
- **SC-003**: 95% of users can locate a task and open its detail screen from the feed in under 45 seconds on first attempt.
- **SC-004**: Task cards, proposals, and detail sections display loading placeholders immediately, and content appears without visible layout shifts in normal operating conditions.
- **SC-005**: 95% of task-creation attempts with valid data complete successfully on first submission, with invalid submissions blocked before any request is sent.
- **SC-006**: 100% of successful actions produce a confirmation notification, and 100% of failed actions show a human-readable localized error notification without exposing technical or provider details.
- **SC-007**: After any successful mutation, affected list and detail views reflect the new state without requiring a manual page reload.
- **SC-008**: Both light and dark themes remain fully readable across all screens, and the selected theme persists across visits without a visible flash of the wrong theme.
- **SC-009**: All screens remain usable with keyboard only, with visible focus and correct control labels.
- **SC-010**: 100% of interface building blocks are composed from the approved design-system components, with no bespoke substitutes for those components.

## Implementation Constraints *(mandated by requester)*

These constraints are part of the requested scope and MUST be verifiable during review:

- The web app is implemented in `apps/web` using Next.js App Router, Tailwind CSS, and official shadcn/ui components; shadcn/ui is configured for the workspace and the mandatory component set is installed.
- shadcn/ui setup is an explicit delivery step: run the shadcn CLI against `apps/web`, align `components.json` aliases with the FSD shared UI layer (for example `@/shared/ui`), choose the `new-york` style with CSS variables, enable RSC + TSX, then add all mandatory components (`sidebar`, `breadcrumb`, `card`, `badge`, `button`, `input`, `textarea`, `select`, `tabs`, `dialog`, `sheet`, `alert-dialog`, `table`, `avatar`, `dropdown-menu`, `separator`, `skeleton`, `sonner`) and their required Radix/peer dependencies. Toast rendering is wired through the sonner toaster in the root layout.
- Tailwind CSS uses the current (v4+) CSS-first configuration: `@import "tailwindcss"` in the global stylesheet, design tokens declared with `@theme`/`@theme inline` and CSS custom properties, dark mode driven by a class/attribute variant defined in CSS, and PostCSS wired through `@tailwindcss/postcss`. Theme values MUST NOT be authored in a JavaScript `tailwind.config.*`; any remaining config, if unavoidable, MUST stay minimal and non-theme-related.
- The existing Tailwind v3 style setup (`tailwind.config.ts`, `@tailwind base/components/utilities`, default PostCSS plugin) is migrated to the CSS-first model, removing JS-config theme definitions and keeping shadcn/ui token names (`--background`, `--foreground`, `--primary`, `--sidebar-*`, `--radius`, etc.) in `globals.css`.
- Screens and blocks follow Feature-Sliced Design layers: `shared` (UI kit, HTTP client, query keys, utilities), `entities` (domain models, mappers, repositories), `features` (user scenarios, facades/services), `widgets` (composed UI blocks), and `app` (routes/layout composition only).
- API interaction and DTO-to-domain mapping live in OOP services/repositories; widgets and `app` contain presentation bindings only, without direct network calls.
- Forms use React Hook Form + Zod with schemas reused from `packages/shared`; no duplicate local form schemas.
- Server state uses TanStack Query exclusively with the centralized typed query-key factory and invalidation after mutations.
- Do not introduce new UI primitives; extend or compose shadcn/ui components and tokens instead.

## Assumptions

- Backend endpoints, authentication, and shared Zod schemas/DTOs already exist from prior features (monorepo/auth foundation, task-deal interactions, task escrow lifecycle); this feature redesigns and composes the web experience over them and does not add new backend business rules.
- Users are already authenticated through the existing session mechanism before reaching the shell; unauthenticated users are redirected to sign-in as today.
- Two primary roles exist for this interface: task owner/customer and performer; a single account may act in both roles across different tasks, and unrelated users see read-only views subject to existing permissions.
- Task budgets and proposal prices are displayed in their stored currency without conversion; monetary formatting follows platform conventions.
- The task feed's "budget filter" is expressed as a bounded range or predefined range options; exact thresholds are chosen during planning based on available shared filters.
- Pagination uses the existing shared pagination contract and default page size; task cards show a subset of description ("short description").
- "Safe-deal status" is a user-facing projection of the escrow deal lifecycle; internal gateway identifiers and raw payloads remain hidden per existing security rules.
- Theme preference is stored client-side and applied before first paint to avoid flashing; system preference is respected when the user has not chosen explicitly.
- Finance/beneficiary and settings/sessions screens present existing data read models; deep beneficiary onboarding and session-security policy changes are out of scope.
- Real-time push updates are out of scope; views refresh through query invalidation after the user's own actions and on normal refetch behavior.
- The existing placeholder pages and widgets are replaced by the new shadcn/ui-based screens; legacy styling is removed where it conflicts with shadcn/ui tokens.
- The repository currently uses Tailwind CSS v3 with a `tailwind.config.ts` and a hand-written shared UI subset; this feature upgrades to the current Tailwind generation and replaces that subset with official shadcn/ui components, so the theme/token migration is in scope while unrelated backend behavior is not.
- Adding shadcn/ui and upgrading Tailwind are prerequisites sequenced before screen work; package versions and any Radix peer dependencies are pinned consistently with the existing pnpm workspace and lockfile.
