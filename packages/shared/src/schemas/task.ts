import { z } from 'zod';
import {
  TASK_CATEGORIES,
  TASK_CURRENCY,
  TASK_DESCRIPTION_MAX_LENGTH,
  TASK_DESCRIPTION_MIN_LENGTH,
  TASK_STATUSES,
  TASK_TITLE_MAX_LENGTH,
  TASK_TITLE_MIN_LENGTH,
} from '../constants/index';
import { paginationQuerySchema } from './pagination';

const identifier = z.string().uuid();
const dateTime = z.string().datetime({ offset: false, precision: 0 });
const budgetMinor = z.number().int().positive().safe();
const futureDateTime = dateTime.refine((value) => Date.parse(value) > Date.now(), {
  message: 'deadlineAt must be in the future',
});

export const taskIdSchema = identifier;
export const taskCategorySchema = z.enum(TASK_CATEGORIES);
export const taskStatusSchema = z.enum(TASK_STATUSES);
export const taskCurrencySchema = z.literal(TASK_CURRENCY);
export const taskTitleSchema = z
  .string()
  .trim()
  .min(TASK_TITLE_MIN_LENGTH)
  .max(TASK_TITLE_MAX_LENGTH);
export const taskDescriptionSchema = z
  .string()
  .trim()
  .min(TASK_DESCRIPTION_MIN_LENGTH)
  .max(TASK_DESCRIPTION_MAX_LENGTH);
export const taskBudgetMinorSchema = budgetMinor;
export const taskDeadlineAtSchema = dateTime;

export const createTaskSchema = z
  .object({
    title: taskTitleSchema,
    description: taskDescriptionSchema,
    category: taskCategorySchema,
    budgetMinor,
    deadlineAt: futureDateTime,
  })
  .strict();

export const updateTaskSchema = z
  .object({
    title: taskTitleSchema.optional(),
    description: taskDescriptionSchema.optional(),
    category: taskCategorySchema.optional(),
    budgetMinor: budgetMinor.optional(),
    deadlineAt: futureDateTime.optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one task field is required',
  });

export const listTasksQuerySchema = paginationQuerySchema
  .extend({
    status: taskStatusSchema.optional(),
    ownerId: identifier.optional(),
    keyword: z.string().trim().min(1).max(TASK_TITLE_MAX_LENGTH).optional(),
    category: taskCategorySchema.optional(),
    minBudgetMinor: budgetMinor.optional(),
    maxBudgetMinor: budgetMinor.optional(),
    deadlineFrom: dateTime.optional(),
    deadlineBefore: dateTime.optional(),
  })
  .strict()
  .refine(
    (value) =>
      value.minBudgetMinor === undefined ||
      value.maxBudgetMinor === undefined ||
      value.minBudgetMinor <= value.maxBudgetMinor,
    {
      message: 'minBudgetMinor must be less than or equal to maxBudgetMinor',
      path: ['maxBudgetMinor'],
    },
  );

export const listMyTasksQuerySchema = paginationQuerySchema
  .extend({
    status: taskStatusSchema.optional(),
  })
  .strict();

export const TaskDtoSchema = z
  .object({
    id: identifier,
    ownerId: identifier,
    title: taskTitleSchema,
    description: taskDescriptionSchema,
    category: taskCategorySchema,
    budgetMinor,
    currency: taskCurrencySchema,
    deadlineAt: dateTime,
    status: taskStatusSchema,
    publishedAt: dateTime.nullable(),
    reviewSubmittedAt: dateTime.nullable().optional(),
    completedAt: dateTime.nullable().optional(),
    cancelledAt: dateTime.nullable().optional(),
    selectedProposalId: identifier.nullable().optional(),
    selectedPerformerId: identifier.nullable().optional(),
    escrowDealId: identifier.nullable().optional(),
    createdAt: dateTime,
    updatedAt: dateTime,
  })
  .strict();

export const EscrowSummaryDtoSchema = z
  .object({
    dealId: identifier,
    status: z.enum(['CREATED', 'HELD', 'SPLIT', 'PAID', 'FAILED', 'CANCELLED']),
    amountMinor: budgetMinor,
    currency: taskCurrencySchema,
    platformFeeMinor: z.number().int().nonnegative().safe(),
    netPayoutMinor: z.number().int().nonnegative().safe(),
    heldAt: dateTime.nullable().optional(),
    releasedAt: dateTime.nullable().optional(),
  })
  .strict();

export const TaskSelectionResultDtoSchema = z
  .object({
    task: TaskDtoSchema,
    selectedResponseId: identifier,
    rejectedResponseIds: z.array(identifier),
    deal: EscrowSummaryDtoSchema,
  })
  .strict();

export const TaskCompletionResultDtoSchema = z
  .object({
    task: TaskDtoSchema,
    deal: EscrowSummaryDtoSchema,
  })
  .strict();

export const TaskDetailDtoSchema = TaskDtoSchema.extend({
  responseCount: z.number().int().nonnegative().optional(),
  escrow: EscrowSummaryDtoSchema.nullable().optional(),
}).strict();

export const TaskListDtoSchema = z.array(TaskDetailDtoSchema);
