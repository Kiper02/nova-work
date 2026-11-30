import { ApiProperty } from '@nestjs/swagger';
import { TASK_CATEGORIES, type TaskCategory } from '@shared/constants/index.js';

export class CreateTaskDto {
  @ApiProperty({ type: String, minLength: 3, maxLength: 120, example: 'Design landing page' })
  title!: string;

  @ApiProperty({
    type: String,
    minLength: 10,
    maxLength: 5000,
    example: 'Need a responsive landing page for a new product launch.',
  })
  description!: string;

  @ApiProperty({ enum: TASK_CATEGORIES, example: 'DESIGN' })
  category!: TaskCategory;

  @ApiProperty({ type: Number, example: 150000, description: 'Budget in minor RUB units' })
  budgetMinor!: number;

  @ApiProperty({ type: String, format: 'date-time', example: '2026-12-31T12:00:00Z' })
  deadlineAt!: string;
}
