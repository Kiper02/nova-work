import type { TaskResponseRecord } from '../../../../core/ports/task-response-repository.port.types.js';
import type { TaskResponseOrmRow } from '../schemas/task-response.schema.types.js';

export class TaskResponseRowMapper {
  static taskResponseToRow(response: TaskResponseRecord): TaskResponseOrmRow {
    return {
      id: response.id,
      taskId: response.taskId,
      performerId: response.performerId,
      proposedPriceMinor: response.proposedPriceMinor,
      proposedCompletionAt: response.proposedCompletionAt,
      message: response.message,
      status: response.status,
      submittedAt: response.submittedAt,
      updatedAt: response.updatedAt,
      decidedAt: response.decidedAt ?? null,
    };
  }

  static taskResponseFromRow(row: TaskResponseOrmRow): TaskResponseRecord {
    return {
      id: row.id,
      taskId: row.taskId,
      performerId: row.performerId,
      proposedPriceMinor: row.proposedPriceMinor,
      proposedCompletionAt: row.proposedCompletionAt,
      message: row.message,
      status: row.status,
      submittedAt: row.submittedAt,
      updatedAt: row.updatedAt,
      decidedAt: row.decidedAt,
    };
  }
}
