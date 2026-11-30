import type { TaskCategory, TaskCurrency, TaskStatus } from '@shared/constants/index';
import type { PaginatedDto } from '@shared/dto/common';
import type { TaskDetailDto, TaskDto } from '@shared/dto/task';

export interface TaskEntityView {
  readonly id: string;
  readonly ownerId: string;
  readonly title: string;
  readonly description: string;
  readonly category: TaskCategory;
  readonly budgetMinor: number;
  readonly currency: TaskCurrency;
  readonly deadlineAt: string;
  readonly status: TaskStatus;
  readonly publishedAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly responseCount: number | null;
}

export function mapTaskDto(dto: TaskDto | TaskDetailDto): TaskEntityView {
  return {
    id: dto.id,
    ownerId: dto.ownerId,
    title: dto.title,
    description: dto.description,
    category: dto.category,
    budgetMinor: dto.budgetMinor,
    currency: dto.currency,
    deadlineAt: dto.deadlineAt,
    status: dto.status,
    publishedAt: dto.publishedAt,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    responseCount:
      'responseCount' in dto && typeof dto.responseCount === 'number' ? dto.responseCount : null,
  };
}

export function mapTaskPageDto(dto: PaginatedDto<TaskDetailDto>): PaginatedDto<TaskEntityView> {
  return {
    data: dto.data.map(mapTaskDto),
    meta: dto.meta,
  };
}
