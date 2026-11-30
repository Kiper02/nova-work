import { z } from 'zod';
import {
  createTaskSchema,
  EscrowSummaryDtoSchema,
  listMyTasksQuerySchema,
  listTasksQuerySchema,
  TaskCompletionResultDtoSchema,
  TaskDetailDtoSchema,
  TaskDtoSchema,
  TaskListDtoSchema,
  TaskSelectionResultDtoSchema,
  updateTaskSchema,
} from '../schemas/task';

export type CreateTaskRequestDto = z.infer<typeof createTaskSchema>;
export type UpdateTaskRequestDto = z.infer<typeof updateTaskSchema>;
export type ListTasksQueryDto = z.infer<typeof listTasksQuerySchema>;
export type ListMyTasksQueryDto = z.infer<typeof listMyTasksQuerySchema>;
export type TaskDto = z.infer<typeof TaskDtoSchema>;
export type EscrowSummaryDto = z.infer<typeof EscrowSummaryDtoSchema>;
export type TaskSelectionResultDto = z.infer<typeof TaskSelectionResultDtoSchema>;
export type TaskCompletionResultDto = z.infer<typeof TaskCompletionResultDtoSchema>;
export type TaskDetailDto = z.infer<typeof TaskDetailDtoSchema>;
export type TaskListDto = z.infer<typeof TaskListDtoSchema>;
