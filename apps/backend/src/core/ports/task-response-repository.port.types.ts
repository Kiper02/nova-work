import type {
  ListMyResponsesQueryDto,
  ListTaskResponsesQueryDto,
  TaskResponseDto,
} from '@shared/dto/task-response.js';
import type { TaskResponseStatus } from '@shared/constants/index.js';

export type TaskResponseRecord = TaskResponseDto;

export type ListTaskResponsesQuery = Omit<ListTaskResponsesQueryDto, 'page' | 'limit'> & {
  readonly page: number;
  readonly limit: number;
};

export type ListMyResponsesQuery = Omit<ListMyResponsesQueryDto, 'page' | 'limit'> & {
  readonly page: number;
  readonly limit: number;
};

export type ResponseStatusFilter = TaskResponseStatus | undefined;
