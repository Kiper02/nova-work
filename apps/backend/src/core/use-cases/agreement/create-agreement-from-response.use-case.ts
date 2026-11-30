import { randomUUID } from 'node:crypto';
import { AgreementEventsFactory } from '../../domain/Agreement/events/agreement-events.factory.js';
import { AgreementStatuses } from '../../domain/Agreement/enums/agreement-status.constants.js';
import { AgreementEntityService } from '../../domain/Agreement/entities/agreement.entity.service.js';
import { ApplicationError } from '../../domain/Shared/exceptions/application-error.js';
import { Task } from '../../domain/Task/entities/task.entity.js';
import { TaskEventsFactory } from '../../domain/Task/events/task-events.factory.js';
import { TaskStatuses } from '../../domain/Task/enums/task-status.constants.js';
import { TaskResponse } from '../../domain/TaskResponse/entities/task-response.entity.js';
import { TaskResponseEventsFactory } from '../../domain/TaskResponse/events/task-response-events.factory.js';
import { TaskResponseStatuses } from '../../domain/TaskResponse/enums/task-response-status.constants.js';
import type { IAgreementRepositoryPort } from '../../ports/agreement-repository.port.js';
import type { ITaskRepositoryPort } from '../../ports/task-repository.port.js';
import type { ITaskResponseRepositoryPort } from '../../ports/task-response-repository.port.js';
import type { IUnitOfWork } from '../../ports/unit-of-work.port.js';
import { TaskStatusEventFactory } from '../task/task-status-event.factory.js';
import { TaskResponseQueryPolicy } from '../task-response/task-response-query.policy.js';
import { TaskQueryService } from '../task/task-query.service.js';
import { AgreementStatusEventFactory } from './agreement-status-event.factory.js';
import type { CreateAgreementFromResponseCommand } from './create-agreement-from-response.use-case.types.js';

export type { CreateAgreementFromResponseCommand } from './create-agreement-from-response.use-case.types.js';

export class CreateAgreementFromResponseUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly taskRepository: ITaskRepositoryPort,
    private readonly taskResponseRepository: ITaskResponseRepositoryPort,
    private readonly agreementRepository: IAgreementRepositoryPort,
  ) {}

  async execute(command: CreateAgreementFromResponseCommand) {
    const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    return this.unitOfWork.run(async (context) => {
      const responseRecord = await TaskResponseQueryPolicy.getResponseOrThrow(
        this.taskResponseRepository,
        command.responseId,
      );
      const taskRecord = await TaskQueryService.getTaskOrThrow(this.taskRepository, responseRecord.taskId);
      TaskResponseQueryPolicy.assertTaskOwnedBy(taskRecord, command.customerId);
      if (responseRecord.performerId === command.customerId) {
        throw new ApplicationError('RESPONSES.FORBIDDEN', {
          field: 'performerId',
          responseId: responseRecord.id,
        });
      }

      const existingByTask = await this.agreementRepository.findAgreementByTask(taskRecord.id);
      if (existingByTask !== null) {
        throw new ApplicationError('AGREEMENTS.ALREADY_EXISTS', {
          field: 'taskId',
          taskId: taskRecord.id,
          agreementId: existingByTask.id,
        });
      }
      const existingByResponse = await this.agreementRepository.findAgreementByResponse(
        responseRecord.id,
      );
      if (existingByResponse !== null) {
        throw new ApplicationError('AGREEMENTS.ALREADY_EXISTS', {
          field: 'responseId',
          responseId: responseRecord.id,
          agreementId: existingByResponse.id,
        });
      }

      const response = new TaskResponse(responseRecord);
      response.assertActive();
      TaskResponseQueryPolicy.assertTaskIsOpen(taskRecord);
      const task = new Task(taskRecord);

      const acceptedResponse = {
        ...response.toRecord(),
        status: TaskResponseStatuses.ACCEPTED,
        updatedAt: now,
      };
      const inDealTask = new Task({
        ...task.toRecord(),
        status: TaskStatuses.IN_DEAL,
        updatedAt: now,
      });
      const agreement = AgreementEntityService.createAgreement({
        id: randomUUID(),
        taskId: taskRecord.id,
        responseId: responseRecord.id,
        customerId: taskRecord.ownerId,
        performerId: responseRecord.performerId,
        scope: taskRecord.description,
        responsePriceMinor: responseRecord.proposedPriceMinor,
        responseCompletionAt: responseRecord.proposedCompletionAt,
        responseMessage: responseRecord.message,
        amountMinor: responseRecord.proposedPriceMinor,
        completionTargetAt: responseRecord.proposedCompletionAt,
        now,
      });

      await this.taskResponseRepository.saveResponse(context, acceptedResponse);
      const savedTask = await this.taskRepository.saveTask(context, inDealTask.toRecord());
      const savedAgreement = await this.agreementRepository.saveAgreement(
        context,
        agreement.toRecord(),
      );
      await this.taskRepository.saveStatusEvent(
        context,
        TaskStatusEventFactory.createTaskStatusEvent(
          savedTask.id,
          command.customerId,
          task.status,
          savedTask.status,
          null,
          now,
        ),
      );
      await this.agreementRepository.saveStatusEvent(
        context,
        AgreementStatusEventFactory.createAgreementStatusEvent(
          savedAgreement.id,
          command.customerId,
          null,
          AgreementStatuses.PENDING_CONFIRMATION,
          null,
          now,
        ),
      );

      context.addEvent(
        TaskEventsFactory.statusChanged(
          savedTask.id,
          command.customerId,
          task.status,
          savedTask.status,
          command.correlationId,
        ),
      );
      context.addEvent(
        TaskResponseEventsFactory.statusChanged(response.id, response.taskId, response.status, TaskResponseStatuses.ACCEPTED, command.correlationId),
      );
      context.addEvent(
        AgreementEventsFactory.created(
          savedAgreement.id,
          savedAgreement.taskId,
          savedAgreement.responseId,
          savedAgreement.customerId,
          savedAgreement.performerId,
          command.correlationId,
        ),
      );
      context.addEvent(
        AgreementEventsFactory.statusChanged(
          savedAgreement.id,
          savedAgreement.taskId,
          null,
          AgreementStatuses.PENDING_CONFIRMATION,
          command.customerId,
          command.correlationId,
        ),
      );
      return savedAgreement;
    });
  }
}
