import { randomUUID } from 'node:crypto';
import { ApplicationError } from '../../domain/Shared/exceptions/application-error.js';
import { TaskResponseEventsFactory } from '../../domain/TaskResponse/events/task-response-events.factory.js';
import { TaskResponseEntityService } from '../../domain/TaskResponse/entities/task-response.entity.service.js';
import { TaskResponseStatuses } from '../../domain/TaskResponse/enums/task-response-status.constants.js';
import type { ITaskRepositoryPort } from '../../ports/task-repository.port.js';
import type { ITaskResponseRepositoryPort } from '../../ports/task-response-repository.port.js';
import type { IUnitOfWork } from '../../ports/unit-of-work.port.js';
import type { SubmitTaskResponseCommand } from './submit-task-response.use-case.types.js';
import { TaskResponseQueryPolicy } from './task-response-query.policy.js';

export type { SubmitTaskResponseCommand } from './submit-task-response.use-case.types.js';

export class SubmitTaskResponseUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly taskRepository: ITaskRepositoryPort,
    private readonly taskResponseRepository: ITaskResponseRepositoryPort,
  ) {}

  async execute(command: SubmitTaskResponseCommand) {
    if (command.performerId.trim().length === 0) {
      throw new ApplicationError('AUTH.SESSION_EXPIRED');
    }
    const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    return this.unitOfWork.run(async (context) => {
      const task = await TaskResponseQueryPolicy.getTaskForResponseOrThrow(this.taskRepository, command.taskId);
      TaskResponseQueryPolicy.assertTaskAcceptsResponses(task, command.performerId, now);
      const existing = await this.taskResponseRepository.findResponseByTaskAndPerformer(
        task.id,
        command.performerId,
      );
      if (existing !== null) {
        throw new ApplicationError('RESPONSES.DUPLICATE_ACTIVE', {
          field: 'taskId',
          responseId: existing.id,
          status: existing.status,
        });
      }
      const response = TaskResponseEntityService.createTaskResponse({
        id: randomUUID(),
        taskId: task.id,
        performerId: command.performerId,
        proposedPriceMinor: command.input.proposedPriceMinor,
        proposedCompletionAt: command.input.proposedCompletionAt,
        message: command.input.message,
        now,
      });
      const saved = await this.taskResponseRepository.saveResponse(context, response.toRecord());
      context.addEvent(
        TaskResponseEventsFactory.submitted(
          saved.id,
          saved.taskId,
          saved.performerId,
          command.correlationId,
        ),
      );
      context.addEvent(
        TaskResponseEventsFactory.statusChanged(saved.id, saved.taskId, null, TaskResponseStatuses.SUBMITTED, command.correlationId,
        ),
      );
      return saved;
    });
  }
}
