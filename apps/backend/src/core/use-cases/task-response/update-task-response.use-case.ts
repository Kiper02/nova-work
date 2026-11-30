import { TaskResponseEventsFactory } from '../../domain/TaskResponse/events/task-response-events.factory.js';
import { TaskResponse } from '../../domain/TaskResponse/entities/task-response.entity.js';
import { TaskResponseEntityService } from '../../domain/TaskResponse/entities/task-response.entity.service.js';
import { TaskResponseStatuses } from '../../domain/TaskResponse/enums/task-response-status.constants.js';
import type { ITaskRepositoryPort } from '../../ports/task-repository.port.js';
import type { ITaskResponseRepositoryPort } from '../../ports/task-response-repository.port.js';
import type { IUnitOfWork } from '../../ports/unit-of-work.port.js';
import { TaskResponseQueryPolicy } from './task-response-query.policy.js';
import type { UpdateTaskResponseCommand } from './update-task-response.use-case.types.js';

export type { UpdateTaskResponseCommand } from './update-task-response.use-case.types.js';

export class UpdateTaskResponseUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly taskRepository: ITaskRepositoryPort,
    private readonly taskResponseRepository: ITaskResponseRepositoryPort,
  ) {}

  async execute(command: UpdateTaskResponseCommand) {
    const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    return this.unitOfWork.run(async (context) => {
      const record = await TaskResponseQueryPolicy.getResponseOrThrow(this.taskResponseRepository, command.responseId);
      const response = new TaskResponse(record);
      response.assertOwnedBy(command.performerId);
      response.assertActive();
      const task = await TaskResponseQueryPolicy.getTaskForResponseOrThrow(this.taskRepository, record.taskId);
      TaskResponseQueryPolicy.assertTaskOpenAndUnexpired(task, now);
      const updated = TaskResponseEntityService.updateTaskResponse(response, { ...command.input, now });
      const saved = await this.taskResponseRepository.saveResponse(context, updated.toRecord());
      context.addEvent(
        TaskResponseEventsFactory.updated(saved.id, saved.taskId, saved.performerId, command.correlationId),
      );
      if (response.status !== TaskResponseStatuses.UPDATED) {
        context.addEvent(
          TaskResponseEventsFactory.statusChanged(saved.id, saved.taskId, response.status, TaskResponseStatuses.UPDATED, command.correlationId,
          ),
        );
      }
      return saved;
    });
  }
}
