import type { TaskRecord } from '../../../../core/ports/task-repository.port.types.js';
import type { TaskOrmRow } from '../schemas/task.schema.types.js';

export class TaskRowMapper {
  static taskToRow(task: TaskRecord): TaskOrmRow {
    return {
      id: task.id,
      ownerId: task.ownerId,
      title: task.title,
      description: task.description,
      category: task.category,
      budgetMinor: task.budgetMinor,
      currency: task.currency,
      deadlineAt: task.deadlineAt,
      status: task.status,
      publishedAt: task.publishedAt,
      reviewSubmittedAt: task.reviewSubmittedAt ?? null,
      completedAt: task.completedAt ?? null,
      cancelledAt: task.cancelledAt ?? null,
      selectedProposalId: task.selectedProposalId ?? null,
      selectedPerformerId: task.selectedPerformerId ?? null,
      escrowDealId: task.escrowDealId ?? null,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
    };
  }

  static taskFromRow(row: TaskOrmRow): TaskRecord {
    return {
      id: row.id,
      ownerId: row.ownerId,
      title: row.title,
      description: row.description,
      category: row.category,
      budgetMinor: row.budgetMinor,
      currency: row.currency,
      deadlineAt: row.deadlineAt,
      status: row.status,
      publishedAt: row.publishedAt,
      reviewSubmittedAt: row.reviewSubmittedAt,
      completedAt: row.completedAt,
      cancelledAt: row.cancelledAt,
      selectedProposalId: row.selectedProposalId,
      selectedPerformerId: row.selectedPerformerId,
      escrowDealId: row.escrowDealId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
