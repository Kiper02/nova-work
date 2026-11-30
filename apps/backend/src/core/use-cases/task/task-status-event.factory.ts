import { randomUUID } from 'node:crypto';
import { StatusEventFactory } from '../../domain/Shared/events/status-event.factory.js';
import type { TaskStatusEventRecord } from '../../ports/task-repository.port.types.js';

export class TaskStatusEventFactory {
  static createTaskStatusEvent(

    taskId: string,
    actorId: string,
    fromStatus: string | null,
    toStatus: string,
    reason: string | null,
    occurredAt: string,
  ): TaskStatusEventRecord {
    const event = StatusEventFactory.createStatusEvent({ fromStatus, toStatus, actorId, reason, occurredAt });
    return {
      id: randomUUID(),
      taskId,
      ...event.toData(),
    };
  }
}
