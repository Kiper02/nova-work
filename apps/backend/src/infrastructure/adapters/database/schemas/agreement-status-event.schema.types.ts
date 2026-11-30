export interface AgreementStatusEventOrmRow {
  readonly id: string;
  readonly agreementId: string;
  readonly fromStatus: string | null;
  readonly toStatus: string;
  readonly actorId: string;
  readonly reason: string | null;
  readonly occurredAt: string;
}
