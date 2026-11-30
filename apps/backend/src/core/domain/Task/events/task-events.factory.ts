import type { TaskStatus } from '@shared/constants/index.js';
import { createDomainEvent, type DomainEvent } from '../../Shared/events/domain-event.js';
import { TASK_EVENT_TYPES } from './task-events.constants.js';

export class TaskEventsFactory {
  static created(taskId: string, ownerId: string, correlationId: string): DomainEvent {
    return createDomainEvent({
      eventType: TASK_EVENT_TYPES.CREATED,
      aggregateId: taskId,
      correlationId,
      payload: { ownerId, taskId },
    });
  }

  static published(taskId: string, ownerId: string, correlationId: string): DomainEvent {
    return createDomainEvent({
      eventType: TASK_EVENT_TYPES.PUBLISHED,
      aggregateId: taskId,
      correlationId,
      payload: { ownerId, taskId },
    });
  }

  static updated(taskId: string, ownerId: string, correlationId: string): DomainEvent {
    return createDomainEvent({
      eventType: TASK_EVENT_TYPES.UPDATED,
      aggregateId: taskId,
      correlationId,
      payload: { ownerId, taskId },
    });
  }

  static statusChanged(
    taskId: string,
    ownerId: string,
    fromStatus: TaskStatus | null,
    toStatus: TaskStatus,
    correlationId: string,
  ): DomainEvent {
    return createDomainEvent({
      eventType: TASK_EVENT_TYPES.STATUS_CHANGED,
      aggregateId: taskId,
      correlationId,
      payload: { ownerId, taskId, ...(fromStatus === null ? {} : { fromStatus }), toStatus },
    });
  }
}
