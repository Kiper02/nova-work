import type { StatusEventDto } from '@shared/dto/agreement.js';
import { ApplicationError } from '../exceptions/application-error.js';
import { StatusEventFactory } from './status-event.factory.js';
import type { StatusEventData, StatusEventInput } from './status-event.types.js';

export class StatusEvent {
  readonly fromStatus: string | null;
  readonly toStatus: string;
  readonly actorId: string;
  readonly reason: string | null;
  readonly occurredAt: string;

  constructor(input: StatusEventInput) {
    if (typeof input.toStatus !== 'string' || input.toStatus.trim().length === 0) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', {
        field: 'toStatus',
        reason: 'must-be-non-empty',
      });
    }
    if (typeof input.actorId !== 'string' || input.actorId.trim().length === 0) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', {
        field: 'actorId',
        reason: 'must-be-non-empty',
      });
    }
    const reason = input.reason === undefined ? null : input.reason;
    if (reason !== null && reason.trim().length === 0) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', {
        field: 'reason',
        reason: 'must-be-non-empty',
      });
    }
    this.fromStatus =
      typeof input.fromStatus === 'string' && input.fromStatus.trim().length > 0
        ? input.fromStatus
        : null;
    this.toStatus = input.toStatus;
    this.actorId = input.actorId;
    this.reason = reason;
    this.occurredAt = StatusEventFactory.toUtcSecondPrecision(input.occurredAt ?? new Date().toISOString());
  }

  toData(): StatusEventData {
    return {
      fromStatus: this.fromStatus,
      toStatus: this.toStatus,
      actorId: this.actorId,
      reason: this.reason,
      occurredAt: this.occurredAt,
    };
  }

  toDto(): StatusEventDto {
    return this.toData();
  }
}
