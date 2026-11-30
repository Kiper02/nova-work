import {
  TASK_CURRENCY,
  TASK_DESCRIPTION_MAX_LENGTH,
  TASK_DESCRIPTION_MIN_LENGTH,
  TASK_TITLE_MAX_LENGTH,
  TASK_TITLE_MIN_LENGTH,
  TASK_CATEGORIES,
  type TaskCategory,
} from '@shared/constants/index.js';

import { ApplicationError } from '../../Shared/exceptions/application-error.js';
import { TaskStatuses } from '../enums/task-status.constants.js';
import type { CreateTaskInput, TaskInput, UpdateTaskInput } from './task.entity.types.js';
import { Task } from './task.entity.js';

export class TaskEntityService {

  private static invalidField(field: string, reason: string): ApplicationError {
    return new ApplicationError('TASKS.INVALID_FIELD', { field, reason });
  }

  private static ensureString(value: unknown, field: string): string {
    if (typeof value !== 'string') {
      throw TaskEntityService.invalidField(field, 'must-be-string');
    }
    return value;
  }

  static normalizeTaskTitle(value: unknown): string {
    const title = TaskEntityService.ensureString(value, 'title').trim();
    if (title.length < TASK_TITLE_MIN_LENGTH || title.length > TASK_TITLE_MAX_LENGTH) {
      throw TaskEntityService.invalidField('title', 'invalid-length');
    }
    return title;
  }

  static normalizeTaskDescription(value: unknown): string {
    const description = TaskEntityService.ensureString(value, 'description').trim();
    if (
      description.length < TASK_DESCRIPTION_MIN_LENGTH ||
      description.length > TASK_DESCRIPTION_MAX_LENGTH
    ) {
      throw TaskEntityService.invalidField('description', 'invalid-length');
    }
    return description;
  }

  static normalizeTaskCategory(value: unknown): TaskCategory {
    if (typeof value !== 'string' || !TASK_CATEGORIES.includes(value as TaskCategory)) {
      throw TaskEntityService.invalidField('category', 'invalid-value');
    }
    return value as TaskCategory;
  }

  static normalizeTaskBudgetMinor(value: unknown): number {
    if (
      typeof value !== 'number' ||
      !Number.isInteger(value) ||
      !Number.isSafeInteger(value) ||
      value <= 0
    ) {
      throw TaskEntityService.invalidField('budgetMinor', 'must-be-positive-integer');
    }
    return value;
  }

  static normalizeTaskDeadlineAt(value: unknown, now: string): string {
    if (typeof value !== 'string') {
      throw TaskEntityService.invalidField('deadlineAt', 'must-be-string');
    }
    const deadlineAt = Date.parse(value);
    const nowAt = Date.parse(now);
    if (!Number.isFinite(deadlineAt)) {
      throw TaskEntityService.invalidField('deadlineAt', 'invalid-date-time');
    }
    if (!Number.isFinite(nowAt) || deadlineAt <= nowAt) {
      throw TaskEntityService.invalidField('deadlineAt', 'must-be-future');
    }
    return new Date(deadlineAt).toISOString().replace(/\.\d{3}Z$/, 'Z');
  }

  static createTask(input: CreateTaskInput): Task {
    return new Task({
      id: input.id,
      ownerId: input.ownerId,
      title: TaskEntityService.normalizeTaskTitle(input.title),
      description: TaskEntityService.normalizeTaskDescription(input.description),
      category: TaskEntityService.normalizeTaskCategory(input.category),
      budgetMinor: TaskEntityService.normalizeTaskBudgetMinor(input.budgetMinor),
      currency: TASK_CURRENCY,
      deadlineAt: TaskEntityService.normalizeTaskDeadlineAt(input.deadlineAt, input.now),
      status: TaskStatuses.DRAFT,
      publishedAt: null,
      createdAt: input.now,
      updatedAt: input.now,
    });
  }

  static updateTask(task: Task, input: UpdateTaskInput): Task {
    task.assertCanBeEdited();
    const next: TaskInput = {
      ...task.toRecord(),
      title: input.title === undefined ? task.title : TaskEntityService.normalizeTaskTitle(input.title),
      description:
        input.description === undefined
          ? task.description
          : TaskEntityService.normalizeTaskDescription(input.description),
      category: input.category === undefined ? task.category : TaskEntityService.normalizeTaskCategory(input.category),
      budgetMinor:
        input.budgetMinor === undefined
          ? task.budgetMinor
          : TaskEntityService.normalizeTaskBudgetMinor(input.budgetMinor),
      deadlineAt:
        input.deadlineAt === undefined
          ? task.deadlineAt
          : TaskEntityService.normalizeTaskDeadlineAt(input.deadlineAt, input.now),
      updatedAt: input.now,
    };
    return new Task(next);
  }
}
