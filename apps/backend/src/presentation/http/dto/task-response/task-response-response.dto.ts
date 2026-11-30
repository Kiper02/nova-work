import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TASK_RESPONSE_STATUSES, type TaskResponseStatus } from '@shared/constants/index.js';

export class TaskResponseResponseDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id!: string;

  @ApiProperty({ type: String, format: 'uuid' })
  taskId!: string;

  @ApiProperty({ type: String, format: 'uuid' })
  performerId!: string;

  @ApiPropertyOptional({ type: String, description: 'Display label of the performer' })
  performerDisplayName?: string;

  @ApiProperty({ type: Number })
  proposedPriceMinor!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  proposedCompletionAt!: string;

  @ApiProperty({ type: String })
  message!: string;

  @ApiProperty({ enum: TASK_RESPONSE_STATUSES })
  status!: TaskResponseStatus;

  @ApiProperty({ type: String, format: 'date-time' })
  submittedAt!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: string;

  @ApiPropertyOptional({ type: String, description: 'Title of the responded task' })
  taskTitle?: string;
}
