import { ApplicationError } from '../../domain/Shared/exceptions/application-error.js';
import type { IUnitOfWork } from '../../ports/unit-of-work.port.js';
import { Task } from '../../domain/Task/entities/task.entity.js';
import { TaskEventsFactory } from '../../domain/Task/events/task-events.factory.js';
import { TaskStatuses } from '../../domain/Task/enums/task-status.constants.js';
import type { IAgreementRepositoryPort } from '../../ports/agreement-repository.port.js';
import type { ITaskRepositoryPort } from '../../ports/task-repository.port.js';
import type { CancelTaskCommand } from './cancel-task.use-case.types.js';
import { TaskStatusEventFactory } from './task-status-event.factory.js';
import { TaskQueryService } from './task-query.service.js';

export type { CancelTaskCommand } from './cancel-task.use-case.types.js';

export class CancelTaskUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly taskRepository: ITaskRepositoryPort,
    private readonly agreementRepository: IAgreementRepositoryPort,
  ) {}

  async execute(command: CancelTaskCommand) {
    const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    return this.unitOfWork.run(async (context) => {
      const record = await TaskQueryService.getTaskOrThrow(this.taskRepository, command.taskId);
      const task = new Task(record);
      task.assertOwnedBy(command.ownerId);
      if (task.status !== TaskStatuses.DRAFT && task.status !== TaskStatuses.OPEN) {
        throw new ApplicationError('TASKS.INVALID_STATE', { field: 'status', status: task.status });
      }
      if (task.status === TaskStatuses.OPEN) {
        const agreement = await this.agreementRepository.findAgreementByTask(task.id);
        if (agreement !== null) {
          throw new ApplicationError('TASKS.INVALID_STATE', {
            field: 'status',
            reason: 'has-agreement',
          });
        }
      }
      const cancelled = task.cancel(now);
      const saved = await this.taskRepository.saveTask(context, cancelled.toRecord());
      await this.taskRepository.saveStatusEvent(
        context,
        TaskStatusEventFactory.createTaskStatusEvent(saved.id, command.ownerId, task.status, saved.status, null, now),
      );
      context.addEvent(
        TaskEventsFactory.statusChanged(
          saved.id,
          command.ownerId,
          task.status,
          saved.status,
          command.correlationId,
        ),
      );
      return saved;
    });
  }
}
