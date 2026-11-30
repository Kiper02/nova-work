import { z } from 'zod';
import {
  createTaskResponseSchema,
  listMyResponsesQuerySchema,
  listTaskResponsesQuerySchema,
  submitTaskResponseSchema,
  TaskResponseDtoSchema,
  TaskResponseListDtoSchema,
  updateTaskResponseSchema,
} from '../schemas/task-response';

export type SubmitTaskResponseRequestDto = z.infer<typeof submitTaskResponseSchema>;
export type CreateTaskResponseRequestDto = z.infer<typeof createTaskResponseSchema>;
export type UpdateTaskResponseRequestDto = z.infer<typeof updateTaskResponseSchema>;
export type ListTaskResponsesQueryDto = z.infer<typeof listTaskResponsesQuerySchema>;
export type ListMyResponsesQueryDto = z.infer<typeof listMyResponsesQuerySchema>;
export type TaskResponseDto = z.infer<typeof TaskResponseDtoSchema>;
export type TaskResponseListDto = z.infer<typeof TaskResponseListDtoSchema>;
