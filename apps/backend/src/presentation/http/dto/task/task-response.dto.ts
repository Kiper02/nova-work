import { ApiProperty } from '@nestjs/swagger';
import {
  TASK_CATEGORIES,
  TASK_STATUSES,
  type TaskCategory,
  type TaskStatus,
} from '@shared/constants/index.js';

export class TaskResponseDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id!: string;

  @ApiProperty({ type: String, format: 'uuid' })
  ownerId!: string;

  @ApiProperty({ type: String })
  title!: string;

  @ApiProperty({ type: String })
  description!: string;

  @ApiProperty({ enum: TASK_CATEGORIES })
  category!: TaskCategory;

  @ApiProperty({ type: Number })
  budgetMinor!: number;

  @ApiProperty({ type: String, example: 'RUB' })
  currency!: 'RUB';

  @ApiProperty({ type: String, format: 'date-time' })
  deadlineAt!: string;

  @ApiProperty({ enum: TASK_STATUSES })
  status!: TaskStatus;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  publishedAt!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: string;
}
