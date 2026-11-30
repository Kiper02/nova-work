import { TaskResponseEventsFactory } from '../../domain/TaskResponse/events/task-response-events.factory.js';
import { TaskResponse } from '../../domain/TaskResponse/entities/task-response.entity.js';
import { TaskResponseStatuses } from '../../domain/TaskResponse/enums/task-response-status.constants.js';
import type { ITaskRepositoryPort } from '../../ports/task-repository.port.js';
import type { ITaskResponseRepositoryPort } from '../../ports/task-response-repository.port.js';
import type { IUnitOfWork } from '../../ports/unit-of-work.port.js';
import { TaskResponseQueryPolicy } from './task-response-query.policy.js';
import type { RejectTaskResponseCommand } from './reject-task-response.use-case.types.js';

export type { RejectTaskResponseCommand } from './reject-task-response.use-case.types.js';

export class RejectTaskResponseUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly taskRepository: ITaskRepositoryPort,
    private readonly taskResponseRepository: ITaskResponseRepositoryPort,
  ) {}

  async execute(command: RejectTaskResponseCommand) {
    const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    return this.unitOfWork.run(async (context) => {
      const record = await TaskResponseQueryPolicy.getResponseOrThrow(this.taskResponseRepository, command.responseId);
      const task = await TaskResponseQueryPolicy.getTaskForResponseOrThrow(this.taskRepository, record.taskId);
      TaskResponseQueryPolicy.assertTaskOwnedBy(task, command.ownerId);
      const response = new TaskResponse(record);
      response.assertActive();
      const saved = await this.taskResponseRepository.saveResponse(
        context,
        response.reject(now).toRecord(),
      );
      context.addEvent(
        TaskResponseEventsFactory.rejected(saved.id, saved.taskId, saved.performerId, command.correlationId),
      );
      context.addEvent(
        TaskResponseEventsFactory.statusChanged(saved.id, saved.taskId, response.status, TaskResponseStatuses.REJECTED, command.correlationId,
        ),
      );
      return saved;
    });
  }
}
