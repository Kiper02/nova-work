import type { StatusEventDto } from '@shared/dto/agreement.js';
import { ApplicationError } from '../exceptions/application-error.js';
import { StatusEvent } from './status-event.js';
import type { StatusEventInput } from './status-event.types.js';

export class StatusEventFactory {
  static toUtcSecondPrecision(value: string): string {
    const timestamp = Date.parse(value);
    if (!Number.isFinite(timestamp)) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', {
        field: 'occurredAt',
        reason: 'invalid-date-time',
      });
    }
    return new Date(timestamp).toISOString().replace(/\.\d{3}Z$/, 'Z');
  }

  static createStatusEvent(input: StatusEventInput): StatusEvent {
    return new StatusEvent(input);
  }

  static statusEventFromDto(event: StatusEventDto): StatusEvent {
    return new StatusEvent(event);
  }

  static statusEventToDto(event: StatusEvent): StatusEventDto {
    return event.toDto();
  }

  static isStatusEvent(value: unknown): value is StatusEvent {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    const candidate = value as Record<string, unknown>;
    return (
      (typeof candidate.fromStatus === 'string' || candidate.fromStatus === null) &&
      typeof candidate.toStatus === 'string' &&
      typeof candidate.actorId === 'string' &&
      (typeof candidate.reason === 'string' || candidate.reason === null) &&
      typeof candidate.occurredAt === 'string'
    );
  }

  static sortStatusEvents(events: readonly StatusEvent[]): StatusEvent[] {
    return [...events].sort((left, right) => {
      const byTime = left.occurredAt.localeCompare(right.occurredAt);
      return byTime === 0 ? left.toStatus.localeCompare(right.toStatus) : byTime;
    });
  }
}
