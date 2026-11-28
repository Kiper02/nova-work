# Observability

## Structured Log Events

All runtime logs are emitted as structured `LogEvent` records with:

- `id`: unique event id
- `timestamp`: ISO-8601 timestamp
- `level`: `DEBUG | INFO | WARN | ERROR`
- `eventType`: stable event name
- `correlationId`: request/flow correlation id propagated across handlers
- `payload`: redacted JSON payload

Redaction is mandatory before emit and before forwarding. Sensitive keys such as
passwords, tokens, session IDs, requisites, secrets, authorization/cookie values
are replaced with `[REDACTED]`.

## Subscribers

Logging uses an event-driven subscriber model:

- `ConsoleLogSubscriber`: development console output as JSON lines.
- `AxiomSubscriber`: centralized delivery with configurable batching; `flush()`
  sends pending events.
- `S3BatchSubscriber`: scheduled/batched archival to object storage; `flush()`
  archives pending events using date-based keys.

Subscribers are isolated. A failing subscriber must not prevent other
subscribers from receiving the event.

## Error Tracking

`SentryTracker` forwards critical/error events to a Sentry-compatible sink.
Forwarded payloads are sanitized with the same redaction rules. Correlation IDs
are preserved for cross-referencing logs and tracker events.

## Operations

- Configure Axiom token/dataset and S3 archive bucket/prefix through environment.
- Verify redaction in unit tests before enabling new payload fields.
- Flush batching subscribers during graceful shutdown to avoid losing buffered
  events.
- Alert on repeated `ERROR` events with the same `eventType` and correlation
  lineage.
