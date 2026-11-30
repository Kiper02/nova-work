export interface StatusEventInput {
  readonly fromStatus: string | null;
  readonly toStatus: string;
  readonly actorId: string;
  readonly reason?: string | null | undefined;
  readonly occurredAt?: string | undefined;
}

export interface StatusEventData {
  readonly fromStatus: string | null;
  readonly toStatus: string;
  readonly actorId: string;
  readonly reason: string | null;
  readonly occurredAt: string;
}
