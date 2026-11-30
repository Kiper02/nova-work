# Feature Specification: Task and Deal Interactions

**Feature Branch**: `002-task-deal-interactions`

**Created**: 2026-11-29

**Status**: Draft

**Input**: User description: "Необходимо реализовать функционал задач на
платформе. То есть сделать сделки, задачи, возможность взаимодействовать с ними.
Например создавать задачи, откликаться, добавить сделки для заключения
соглашения"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Publish a Task (Priority: P1)

A signed-in customer posts a work request with a title, description, category,
budget and desired completion time, then publishes it so qualified performers
can find it. The customer can keep an unfinished task as a private draft and
publish it later.

**Why this priority**: Tasks are the supply that starts every other journey. If
customers cannot publish a complete task, there is nothing to respond to and no
deal can be created.

**Independent Test**: As a signed-in customer, create a task, publish it, open
the task list and verify the task is visible with every entered field and the
correct status.

**Acceptance Scenarios**:

1. **Given** a signed-in customer and valid task details, **When** they publish
   the task, **Then** the task becomes visible to performers and shows its
   title, description, category, budget, deadline, owner and status.
2. **Given** a missing title, empty description, unknown category, non-positive
   budget or a deadline in the past, **When** the customer submits the task,
   **Then** the task is not created and a field-specific explanation is shown.
3. **Given** a customer saving unfinished details, **When** they return later,
   **Then** only they can see the draft and they can publish it without
   re-entering the details.
4. **Given** a task that is no longer accepting responses, **When** a performer
   opens it, **Then** they can read the details but cannot submit a response.

---

### User Story 2 - Find Tasks and Submit a Response (Priority: P1)

A signed-in performer searches open tasks by keyword, category, budget or
deadline, opens a suitable task and submits a response with a proposed price,
timeframe and short message. The task owner sees the response and the performer
can track its status.

**Why this priority**: Responses are the main way performers interact with
tasks. This story turns a published task into a real two-sided interaction.

**Independent Test**: As a performer, find a published task, submit a complete
response, then verify from the customer's view that the response appears with
the proposed terms and submission time.

**Acceptance Scenarios**:

1. **Given** several open tasks, **When** a performer filters by keyword,
   category, budget range or deadline, **Then** only matching open tasks are
   shown.
2. **Given** an open task owned by another user, **When** the performer submits
   a response with price, timeframe and message, **Then** the response is
   attached to the task and visible to the task owner.
3. **Given** the performer already has a response on the same task, **When**
   they try to submit another one, **Then** no second active response is
   created and they are offered the option to update or withdraw the existing
   response.
4. **Given** a task that is closed, cancelled, already in a deal or past its
   deadline, **When** a performer tries to respond, **Then** the response is
   rejected with an explanation.
5. **Given** a task owned by the same user, **When** they try to respond,
   **Then** the attempt is denied.

---

### User Story 3 - Select a Response and Create a Deal (Priority: P1)

The customer reviews the responses to their task, selects one performer,
confirms the final scope, amount and completion target, and creates a deal. The
deal records the agreement between the two parties and reuses the task and
response details instead of asking the customer to type them again.

**Why this priority**: This is the point where task interaction becomes a
concrete agreement. Without it the platform cannot move from discussion to a
deal.

**Independent Test**: Create a task with two responses, accept one and confirm
the terms, then verify that a deal exists with the correct parties, linked task
and response, final terms and a pending-confirmation status.

**Acceptance Scenarios**:

1. **Given** a task with submitted responses, **When** the customer accepts one
   response and confirms the terms, **Then** a deal is created with the task
   owner as customer, the response author as performer, the task and response
   linked, the agreed scope, amount, completion target and a pending status.
2. **Given** a response that was already rejected or withdrawn, **When** the
   customer tries to accept it, **Then** the attempt is denied and no deal is
   created.
3. **Given** a task with a deal already created from an accepted response,
   **When** the customer tries to accept another response, **Then** the attempt
   is denied and the existing deal remains unchanged.
4. **Given** final terms that differ from the original response, **When** the
   deal is created, **Then** both parties can see the original response and the
   final terms side by side before confirming.
5. **Given** a user who is not a party to the selected response, **When** they
   attempt to create or confirm the deal, **Then** the attempt is denied.

---

### User Story 4 - Confirm and Track Deal Progress (Priority: P2)

Both parties review the deal terms and confirm them. After both confirmations
the deal becomes active. The performer can submit the work as complete, the
customer can accept completion, and either party can cancel an uncompleted deal
with a reason. Every status change is recorded and visible to both parties.

**Why this priority**: A shared, traceable status prevents disagreement about
what was agreed and what has happened since. It also makes a deal usable
without external paperwork.

**Independent Test**: Create a deal from a response, confirm it from both
accounts, submit and accept completion, then verify the final status and the
complete status history from both accounts.

**Acceptance Scenarios**:

1. **Given** a deal awaiting confirmation, **When** one party confirms,
   **Then** the deal stays pending and shows which confirmation is still needed.
2. **Given** one party already confirmed, **When** the other party confirms,
   **Then** the deal becomes active and both parties can see the activation
   time.
3. **Given** an active deal, **When** the performer submits completion and the
   customer accepts it, **Then** the deal becomes completed and the completion
   time is recorded.
4. **Given** a pending or active deal, **When** either party cancels it with a
   reason, **Then** the deal becomes cancelled, progress actions are blocked and
   the reason is visible to both parties.
5. **Given** a user who is not one of the two parties, **When** they try to
   confirm, complete or cancel the deal, **Then** the attempt is denied.
6. **Given** a completed or cancelled deal, **When** a party tries to repeat a
   status action, **Then** the attempt is rejected with the current status shown.

---

### User Story 5 - Communicate About a Task or Deal (Priority: P2)

Authorized participants exchange short text messages in the context of a task
or a deal. Messages appear in chronological order with their author and time,
so clarifications before acceptance and updates during work remain attached to
the correct agreement.

**Why this priority**: Contextual communication reduces mismatched expectations
and keeps discussions traceable next to the terms they refer to.

**Independent Test**: Post a task-level question from a performer, answer it
from the customer account, create a deal and post a deal-level update, then
verify that each conversation is visible only to its allowed participants.

**Acceptance Scenarios**:

1. **Given** a task owner and a performer with a response, **When** either posts
   a task message, **Then** both can see the message with author and time.
2. **Given** a deal between two parties, **When** either posts a deal message,
   **Then** both parties can see it with author and time and no other user can.
3. **Given** a signed-in user who is neither the task owner nor a responder,
   **When** they try to view or post in that task conversation, **Then** access
   is denied.
4. **Given** a completed or cancelled deal, **When** a party opens its
   conversation, **Then** the history is readable but new messages are rejected.
5. **Given** an empty or over-limit message, **When** the user tries to post it,
   **Then** the message is rejected with an explanation.

---

### User Story 6 - Manage Personal Tasks, Responses and Deals (Priority: P2)

Each user has three personal views: tasks they own, responses they submitted and
deals where they are a party. Each view can be filtered by status and shows the
information needed to decide the next action. Long lists are paged and can be
opened from the list to the full details.

**Why this priority**: Participants need a reliable way to find their own work
and understand what needs attention without scanning unrelated items.

**Independent Test**: Create tasks, responses and deals for two different
users, then verify that each user sees only their own items and that status
filters, page controls and detail navigation behave correctly.

**Acceptance Scenarios**:

1. **Given** tasks owned by several users, **When** a customer opens their task
   view, **Then** only their own tasks appear with status, deadline and response
   count.
2. **Given** responses from several performers, **When** a performer opens their
   response view, **Then** only their own responses appear with the task title,
   proposed price and response status.
3. **Given** deals involving several users, **When** a user opens their deal
   view, **Then** only deals where they are a party appear with counterpart,
   amount, completion target and status.
4. **Given** a status filter, **When** the user applies it, **Then** only items
   in that status are shown and the result count matches the shown items.
5. **Given** a list with more than 20 items, **When** the user navigates between
   pages, **Then** the first page, middle pages and last page show the correct
   items and next/previous controls reflect the boundaries.
6. **Given** an item id belonging to another user or no longer existing,
   **When** the user opens it directly, **Then** a clear not-found or denied
   message is shown instead of the details.

### Edge Cases

- A task deadline passes while responses are still waiting for a decision.
- Two performers submit responses with the same price or identical text.
- A performer withdraws a response after the owner opened it but before
  acceptance.
- The customer attempts to accept two responses for the same task in quick
  succession.
- Final deal terms differ from the original response and one party does not
  agree.
- A deal is cancelled after the performer submitted completion but before the
  customer accepted it.
- A message is posted while a deal status changes at the same time.
- Empty, whitespace-only or over-limit response and message text.
- Non-positive budget, non-positive proposed price or a deadline in the past.
- A user attempts to respond to their own task or act on another user's deal.
- An unauthenticated user attempts to open a personal view or protected detail.
- A task has no responses for its whole lifetime.
- A cancelled deal leaves the original task unable to accept new responses.
- A personal list is empty or has exactly 20, 21 or several hundred items.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST allow a signed-in user to create a task with a
  title, description, predefined category, positive budget and future
  completion deadline.
- **FR-002**: Every task MUST record its owner, creation time, current status
  and the values entered at creation, and MUST support the statuses Draft, Open,
  In Deal, Closed and Cancelled.
- **FR-003**: A Draft task MUST be visible and editable only to its owner, an
  Open task MUST be visible to signed-in users, and only an Open task MUST
  accept new responses.
- **FR-004**: Only the task owner MUST be able to publish, edit while Draft or
  Open, close or cancel their own task.
- **FR-005**: The system MUST reject a task with an empty title or description,
  an unrecognised category, a non-positive budget or a deadline that is not in
  the future, and MUST explain the rejected field.
- **FR-006**: Signed-in users MUST be able to search Open tasks by keyword and
  filter them by category, budget range and deadline.
- **FR-007**: A task detail MUST show the title, description, category, budget,
  deadline, owner display name, current status and the number of responses when
  the viewer is the owner.
- **FR-008**: A signed-in performer MUST be able to submit a response only to an
  Open task that they do not own, with a proposed price, proposed completion
  time and message.
- **FR-009**: Every response MUST record its task, author, submission time,
  proposed price, proposed completion time, message and status of Submitted,
  Updated, Withdrawn, Accepted or Rejected.
- **FR-010**: The system MUST allow at most one active response per performer
  per task and MUST let that performer update or withdraw the response while the
  task is Open.
- **FR-011**: The task owner MUST be able to view all responses to their task
  and accept or reject them, and MUST see the proposed terms before deciding.
- **FR-012**: The system MUST allow at most one accepted response per task;
  acceptance MUST mark the task In Deal and MUST prevent new responses.
- **FR-013**: A withdrawn or rejected response MUST NOT be accepted or used to
  create a deal.
- **FR-014**: Accepting a response MUST create a deal that links the task and
  response and preselects the task owner as customer, the response author as
  performer, and the response price, timeframe and message as the initial terms.
- **FR-015**: The customer MUST be able to adjust the final amount and
  completion target before the deal is sent for confirmation, and the deal MUST
  show both the original response terms and the final terms.
- **FR-016**: Every deal MUST have a unique reference and MUST record the linked
  task and response, both parties, agreed scope, amount, currency, completion
  target, current status, creation time and status history.
- **FR-017**: Deal statuses MUST be Pending Confirmation, Active, Completed and
  Cancelled; the system MUST allow only Pending Confirmation to Active after
  both parties confirm, Active to Completed after performer submission and
  customer acceptance, and Pending Confirmation or Active to Cancelled with a
  reason.
- **FR-018**: Both deal parties MUST be able to view the final terms and either
  confirm or reject them; rejection of pending terms MUST cancel the deal with a
  recorded reason.
- **FR-019**: Only the two deal parties MUST be able to view the deal or perform
  deal status actions; all other users MUST be denied.
- **FR-020**: Authorized participants MUST be able to post text messages tied to
  a task or deal, with each message recording its author and posting time.
- **FR-021**: A task conversation MUST be visible only to the task owner and
  users who have submitted a response to that task.
- **FR-022**: A deal conversation MUST be visible only to the deal parties and
  MUST become read-only when the deal is Completed or Cancelled.
- **FR-023**: The system MUST reject an empty, whitespace-only or message over
  2,000 characters and MUST explain the rule that was violated.
- **FR-024**: The system MUST provide a personal task view, a personal response
  view and a personal deal view, each showing only items belonging to the
  current user.
- **FR-025**: Each personal view MUST support status filtering and MUST show the
  next action, current status and relevant timestamps for every item.
- **FR-026**: Each personal view MUST show at most 20 items per page, with a
  total count and next/previous controls that are disabled at the boundaries.
- **FR-027**: An unauthenticated user MUST NOT create or edit tasks, submit or
  manage responses, create or act on deals, open personal views or read task and
  deal conversations.
- **FR-028**: Failed validation, unauthorized actions and invalid status
  changes MUST produce a clear localized explanation that identifies the field
  or rule violated and does not expose internal details.
- **FR-029**: Completed and cancelled items MUST remain readable with their
  status history and messages intact, and historical entries MUST NOT be
  editable.
- **FR-030**: The same task, response, deal and conversation data MUST be
  available to the user on both the web and mobile experiences.
- **FR-031**: This feature MUST NOT execute payments, hold or split funds,
  manage beneficiaries, use an external signing provider, provide ratings or
  reviews, or attach files to tasks and deals.

### Key Entities *(include if feature involves data)*

- **Participant**: An existing account acting as a customer when owning a task
  or as a performer when submitting a response, with a display name and language
  preference.
- **Task**: A work request owned by a customer, carrying a title, description,
  category, budget, completion deadline, status and timestamps.
- **Task Category**: A predefined classification used to describe and filter
  tasks.
- **Task Response**: A performer's proposal for an Open task, carrying proposed
  price, proposed completion time, message, status and submission time.
- **Deal / Agreement**: The agreed work arrangement between a task owner and a
  selected performer, carrying linked task and response, final scope, amount,
  currency, completion target, status and timestamps.
- **Status Event**: An immutable record of a task or deal status change with the
  actor, time and reason when a reason is required.
- **Conversation Message**: A short text entry attached to a task or deal,
  carrying author, time and visibility limited to the relevant participants.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At least 95% of valid task publications are completed in 2 minutes
  or less from the user's perspective.
- **SC-002**: At least 90% of test performers find a suitable open task and
  submit a complete response in 5 minutes or less.
- **SC-003**: 100% of created tasks contain every required field, and 0 tasks are
  created with missing or invalid required fields in the validation set.
- **SC-004**: 100% of duplicate active responses from the same performer to the
  same task are blocked, and each performer has at most one active response per
  task.
- **SC-005**: At least 95% of accepted responses become deals without the
  customer re-entering task or response details.
- **SC-006**: 100% of deals contain both parties, the linked task and response,
  agreed scope, amount, currency, completion target, status and creation time.
- **SC-007**: 100% of attempted invalid deal status transitions are rejected,
  and 100% of sampled deals follow only the defined status sequence.
- **SC-008**: 100% of deal actions by non-parties are denied, and 100% of
  personal views show only items belonging to the signed-in user.
- **SC-009**: At least 95% of participants can confirm a deal and see the
  resulting status in 3 attempts or fewer.
- **SC-010**: 100% of sampled messages show author and time and respect their
  visibility rules, with 0 cross-user message exposures.
- **SC-011**: 100% of sampled personal lists show the correct total and page
  boundaries, including empty lists and lists of 20, 21 and 200 items.
- **SC-012**: At least 90% of test users complete the full journey of creating a
  task, receiving a response, creating a deal and confirming it without
  assistance.
- **SC-013**: 100% of validation, authorization and status failures show a
  localized, rule-specific message, with 0 raw internal messages shown to users.
- **SC-014**: 100% of completed and cancelled deals retain readable status
  history and conversations, with 0 changes to historical entries.

## Assumptions

- Existing account, profile and sign-in capabilities are reused; only signed-in
  users create tasks, respond, communicate or manage deals.
- Customer and performer are roles inferred from task ownership and response
  authorship; separate role assignment, admin approval and moderation are out of
  scope for this release.
- A user cannot respond to their own task, and one performer can have only one
  active response per task.
- Money values use a single platform currency chosen during planning; currency
  conversion and multiple currencies are out of scope.
- Deal confirmation is an in-platform acknowledgement by both parties; an
  external electronic signature provider is not used.
- Settlement, payouts, beneficiaries, fund holding and fund splitting remain in
  the existing payment capability; this feature records the agreement and its
  status before any settlement step.
- File attachments, disputes, ratings, reviews, automated matching and separate
  notification settings are deferred to later features.
- Task categories are a small predefined list selected during planning; users
  cannot invent arbitrary categories in this release.
- Deadlines are future date and time values, and a task past its deadline cannot
  accept new responses.
- A task owner may cancel a task before a deal exists; either deal party may
  cancel a pending or active deal with a reason, and cancelling a deal leaves the
  original task closed.
- Message length is limited to 2,000 characters and personal lists show 20 items
  per page.
- Web and mobile expose equivalent journeys with wireframe-level visual design;
  final visual design is a separate effort.
- Existing RU/EN language preference rules are reused for all messages in this
  feature.
- **Affected scope**: `apps/backend` owns the new Task, TaskResponse and
  Agreement/Deal domain rules, application use cases, persistence adapters and
  presentation handling while reusing the existing Auth, Session and PaymentDeal
  capabilities; `apps/web` and `apps/mobile` expose the journeys;
  `packages/shared` holds the common task, response and deal definitions used by
  both clients.
