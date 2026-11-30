import { StatusEvent } from '../../../../core/domain/Shared/events/status-event.js';
import type { TaskStatusEventRecord } from '../../../../core/ports/task-repository.port.types.js';
import type { TaskStatusEventOrmRow } from '../schemas/task-status-event.schema.types.js';

export class TaskStatusEventRowMapper {
  static taskStatusEventToRow(event: TaskStatusEventRecord): TaskStatusEventOrmRow {
    return {
      id: event.id,
      taskId: event.taskId,
      fromStatus: event.fromStatus,
      toStatus: event.toStatus,
      actorId: event.actorId,
      reason: event.reason,
      occurredAt: event.occurredAt,
    };
  }

  static taskStatusEventFromRow(row: TaskStatusEventOrmRow): TaskStatusEventRecord {
    return {
      id: row.id,
      taskId: row.taskId,
      fromStatus: row.fromStatus,
      toStatus: row.toStatus,
      actorId: row.actorId,
      reason: row.reason,
      occurredAt: row.occurredAt,
    };
  }

  static createTaskStatusEventRecord(

    taskId: string,
    id: string,
    event: StatusEvent,
  ): TaskStatusEventRecord {
    return {
      id,
      taskId,
      ...event.toData(),
    };
  }
}
