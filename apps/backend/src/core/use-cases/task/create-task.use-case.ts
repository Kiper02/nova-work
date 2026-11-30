import { randomUUID } from 'node:crypto';
import { ApplicationError } from '../../domain/Shared/exceptions/application-error.js';
import type { IUnitOfWork } from '../../ports/unit-of-work.port.js';
import { TaskEntityService } from '../../domain/Task/entities/task.entity.service.js';
import { TaskEventsFactory } from '../../domain/Task/events/task-events.factory.js';
import { TaskStatuses } from '../../domain/Task/enums/task-status.constants.js';
import type { ITaskRepositoryPort } from '../../ports/task-repository.port.js';
import type { CreateTaskCommand } from './create-task.use-case.types.js';
import { TaskStatusEventFactory } from './task-status-event.factory.js';

export type { CreateTaskCommand } from './create-task.use-case.types.js';

export class CreateTaskUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly taskRepository: ITaskRepositoryPort,
  ) {}

  async execute(command: CreateTaskCommand) {
    if (command.ownerId.trim().length === 0) {
      throw new ApplicationError('AUTH.SESSION_EXPIRED');
    }
    const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    const task = TaskEntityService.createTask({
      id: randomUUID(),
      ownerId: command.ownerId,
      title: command.input.title,
      description: command.input.description,
      category: command.input.category,
      budgetMinor: command.input.budgetMinor,
      deadlineAt: command.input.deadlineAt,
      now,
    });
    return this.unitOfWork.run(async (context) => {
      const saved = await this.taskRepository.saveTask(context, task.toRecord());
      await this.taskRepository.saveStatusEvent(
        context,
        TaskStatusEventFactory.createTaskStatusEvent(saved.id, command.ownerId, null, TaskStatuses.DRAFT, null, now),
      );
      context.addEvent(TaskEventsFactory.created(saved.id, command.ownerId, command.correlationId));
      context.addEvent(
        TaskEventsFactory.statusChanged(
          saved.id,
          command.ownerId,
          null,
          TaskStatuses.DRAFT,
          command.correlationId,
        ),
      );
      return saved;
    });
  }
}
