export interface TaskResponseStatusEventInput {
  readonly id: string;
  readonly proposalId: string;
  readonly actorId: string;
  readonly fromStatus: string | null;
  readonly toStatus: string;
  readonly reason: string | null;
  readonly occurredAt: string;
}
