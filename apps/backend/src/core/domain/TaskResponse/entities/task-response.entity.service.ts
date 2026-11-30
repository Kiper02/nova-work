import {
  TASK_RESPONSE_MESSAGE_MAX_LENGTH,
  TASK_RESPONSE_MESSAGE_MIN_LENGTH,
} from '@shared/constants/index.js';

  import { ApplicationError } from '../../Shared/exceptions/application-error.js';
  import { StatusEventFactory } from '../../Shared/events/status-event.factory.js';
  import { TaskResponse } from './task-response.entity.js';
  import type {
    CreateTaskResponseInput,
    TaskResponseInput,
    UpdateTaskResponseInput,
  } from './task-response.entity.types.js';
  import { TaskResponseStatuses } from '../enums/task-response-status.constants.js';


export class TaskResponseEntityService {
  private static invalidField(field: string, reason: string): ApplicationError {
    return new ApplicationError('RESPONSES.INVALID_FIELD', { field, reason });
  }

  static normalizeProposedPriceMinor(value: unknown): number {
    if (
      typeof value !== 'number' ||
      !Number.isInteger(value) ||
      !Number.isSafeInteger(value) ||
      value <= 0
    ) {
      throw TaskResponseEntityService.invalidField('proposedPriceMinor', 'must-be-positive-integer');
    }
    return value;
  }

  static normalizeProposedCompletionAt(value: unknown, now: string): string {
    if (typeof value !== 'string') {
      throw TaskResponseEntityService.invalidField('proposedCompletionAt', 'must-be-string');
    }
    const completionAt = Date.parse(value);
    const nowAt = Date.parse(now);
    if (!Number.isFinite(completionAt)) {
      throw TaskResponseEntityService.invalidField('proposedCompletionAt', 'invalid-date-time');
    }
    if (!Number.isFinite(nowAt) || completionAt <= nowAt) {
      throw TaskResponseEntityService.invalidField('proposedCompletionAt', 'must-be-future');
    }
    return StatusEventFactory.toUtcSecondPrecision(value);
  }

  static normalizeMessage(value: unknown): string {
    if (typeof value !== 'string') {
      throw TaskResponseEntityService.invalidField('message', 'must-be-string');
    }
    const message = value.trim();
    if (
      message.length < TASK_RESPONSE_MESSAGE_MIN_LENGTH ||
      message.length > TASK_RESPONSE_MESSAGE_MAX_LENGTH
    ) {
      throw TaskResponseEntityService.invalidField('message', 'invalid-length');
    }
    return message;
  }

  static createTaskResponse(input: CreateTaskResponseInput): TaskResponse {
    return new TaskResponse({
      id: input.id,
      taskId: input.taskId,
      performerId: input.performerId,
      proposedPriceMinor: TaskResponseEntityService.normalizeProposedPriceMinor(input.proposedPriceMinor),
      proposedCompletionAt: TaskResponseEntityService.normalizeProposedCompletionAt(input.proposedCompletionAt, input.now),
      message: TaskResponseEntityService.normalizeMessage(input.message),
      status: TaskResponseStatuses.SUBMITTED,
      submittedAt: input.now,
      updatedAt: input.now,
    });
  }

  static updateTaskResponse(

    response: TaskResponse,
    input: UpdateTaskResponseInput,
  ): TaskResponse {
    response.assertActive();
    const next: TaskResponseInput = {
      ...response.toRecord(),
      proposedPriceMinor:
        input.proposedPriceMinor === undefined
          ? response.proposedPriceMinor
          : TaskResponseEntityService.normalizeProposedPriceMinor(input.proposedPriceMinor),
      proposedCompletionAt:
        input.proposedCompletionAt === undefined
          ? response.proposedCompletionAt
          : TaskResponseEntityService.normalizeProposedCompletionAt(input.proposedCompletionAt, input.now),
      message: input.message === undefined ? response.message : TaskResponseEntityService.normalizeMessage(input.message),
      status: TaskResponseStatuses.UPDATED,
      updatedAt: input.now,
    };
    return new TaskResponse(next);
  }
}
