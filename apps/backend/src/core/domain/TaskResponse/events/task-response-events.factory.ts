import type { TaskResponseStatus } from '@shared/constants/index.js';
import { createDomainEvent, type DomainEvent } from '../../Shared/events/domain-event.js';
import { TASK_RESPONSE_EVENT_TYPES } from './task-response-events.constants.js';

export class TaskResponseEventsFactory {
  static submitted(taskId: string, responseId: string, performerId: string, correlationId: string): DomainEvent {
    return createDomainEvent({ eventType: TASK_RESPONSE_EVENT_TYPES.SUBMITTED, aggregateId: responseId, correlationId, payload: { taskId, responseId, performerId } });
  }
  static updated(taskId: string, responseId: string, performerId: string, correlationId: string): DomainEvent {
    return createDomainEvent({ eventType: TASK_RESPONSE_EVENT_TYPES.UPDATED, aggregateId: responseId, correlationId, payload: { taskId, responseId, performerId } });
  }
  static withdrawn(taskId: string, responseId: string, performerId: string, correlationId: string): DomainEvent {
    return createDomainEvent({ eventType: TASK_RESPONSE_EVENT_TYPES.WITHDRAWN, aggregateId: responseId, correlationId, payload: { taskId, responseId, performerId } });
  }
  static rejected(taskId: string, responseId: string, performerId: string, correlationId: string): DomainEvent {
    return createDomainEvent({ eventType: TASK_RESPONSE_EVENT_TYPES.REJECTED, aggregateId: responseId, correlationId, payload: { taskId, responseId, performerId } });
  }
  static statusChanged(responseId: string, taskId: string, fromStatus: TaskResponseStatus | null, toStatus: TaskResponseStatus, correlationId: string): DomainEvent {
    return createDomainEvent({ eventType: TASK_RESPONSE_EVENT_TYPES.STATUS_CHANGED, aggregateId: responseId, correlationId, payload: { responseId, taskId, ...(fromStatus === null ? {} : { fromStatus }), toStatus } });
  }
}
