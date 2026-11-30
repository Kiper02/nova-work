import type { IUnitOfWork } from '../../ports/unit-of-work.port.js';
import { Task } from '../../domain/Task/entities/task.entity.js';
import { TaskEntityService } from '../../domain/Task/entities/task.entity.service.js';
import { TaskEventsFactory } from '../../domain/Task/events/task-events.factory.js';
import type { ITaskRepositoryPort } from '../../ports/task-repository.port.js';
import type { UpdateTaskCommand } from './update-task.use-case.types.js';
import { TaskQueryService } from './task-query.service.js';

export type { UpdateTaskCommand } from './update-task.use-case.types.js';

export class UpdateTaskUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly taskRepository: ITaskRepositoryPort,
  ) {}

  async execute(command: UpdateTaskCommand) {
    const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    return this.unitOfWork.run(async (context) => {
      const record = await TaskQueryService.getTaskOrThrow(this.taskRepository, command.taskId);
      const task = new Task(record);
      task.assertOwnedBy(command.ownerId);
      task.assertCanBeEdited();
      const updated = TaskEntityService.updateTask(task, { ...command.input, now });
      const saved = await this.taskRepository.saveTask(context, updated.toRecord());
      context.addEvent(TaskEventsFactory.updated(saved.id, command.ownerId, command.correlationId));
      return saved;
    });
  }
}
