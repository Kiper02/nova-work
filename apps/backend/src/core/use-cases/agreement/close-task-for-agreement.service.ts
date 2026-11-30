import { TaskEventsFactory } from '../../domain/Task/events/task-events.factory.js';
import { TaskStatuses } from '../../domain/Task/enums/task-status.constants.js';
import type { ITaskRepositoryPort } from '../../ports/task-repository.port.js';
import type { UnitOfWorkContext } from '../../ports/unit-of-work.port.types.js';
import { TaskStatusEventFactory } from '../task/task-status-event.factory.js';

export class CloseTaskForAgreementService {
  static async closeTaskForAgreement(

    context: UnitOfWorkContext,
    taskRepository: ITaskRepositoryPort | undefined,
    taskId: string,
    actorId: string,
    occurredAt: string,
    correlationId: string,
  ): Promise<void> {
    if (taskRepository === undefined) {
      return;
    }
    const task = await taskRepository.findTaskById(taskId);
    if (task === null || task.status !== TaskStatuses.IN_DEAL) {
      return;
    }
    const saved = await taskRepository.saveTask(context, {
      ...task,
      status: TaskStatuses.CLOSED,
      updatedAt: occurredAt,
    });
    await taskRepository.saveStatusEvent(
      context,
      TaskStatusEventFactory.createTaskStatusEvent(saved.id, actorId, task.status, saved.status, null, occurredAt),
    );
    context.addEvent(
      TaskEventsFactory.statusChanged(saved.id, actorId, task.status, saved.status, correlationId),
    );
  }
}
