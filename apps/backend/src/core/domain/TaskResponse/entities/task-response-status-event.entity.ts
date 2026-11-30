import type { TaskResponseStatusEventInput } from './task-response-status-event.entity.types.js';

export class TaskResponseStatusEvent {
  readonly id: string;
  readonly proposalId: string;
  readonly actorId: string;
  readonly fromStatus: string | null;
  readonly toStatus: string;
  readonly reason: string | null;
  readonly occurredAt: string;
  constructor(input: TaskResponseStatusEventInput) {
    this.id = input.id;
    this.proposalId = input.proposalId;
    this.actorId = input.actorId;
    this.fromStatus = input.fromStatus;
    this.toStatus = input.toStatus;
    this.reason = input.reason;
    this.occurredAt = input.occurredAt;
  }
}
