import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AGREEMENT_STATUSES, type AgreementStatus } from '@shared/constants/index.js';
import { StatusEventResponseDto } from './status-event-response.dto.js';

export class AgreementResponseDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id!: string;

  @ApiProperty({ type: String, example: 'AGR-2026-A1B2C3D4' })
  reference!: string;

  @ApiProperty({ type: String, format: 'uuid' })
  taskId!: string;

  @ApiProperty({ type: String, format: 'uuid' })
  responseId!: string;

  @ApiProperty({ type: String, format: 'uuid' })
  customerId!: string;

  @ApiProperty({ type: String, format: 'uuid' })
  performerId!: string;

  @ApiProperty({ type: String, minLength: 1, maxLength: 5000 })
  scope!: string;

  @ApiProperty({ type: Number, description: 'Original proposed price in minor RUB units' })
  responsePriceMinor!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  responseCompletionAt!: string;

  @ApiProperty({ type: String, minLength: 1, maxLength: 2000 })
  responseMessage!: string;

  @ApiProperty({ type: Number, description: 'Final agreed amount in minor RUB units' })
  amountMinor!: number;

  @ApiProperty({ type: String, example: 'RUB' })
  currency!: 'RUB';

  @ApiProperty({ type: String, format: 'date-time' })
  completionTargetAt!: string;

  @ApiProperty({ enum: AGREEMENT_STATUSES })
  status!: AgreementStatus;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  customerConfirmedAt!: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  performerConfirmedAt!: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  completionSubmittedAt!: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  completedAt!: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  cancelledAt!: string | null;

  @ApiProperty({ type: String, nullable: true, minLength: 1, maxLength: 500 })
  cancellationReason!: string | null;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  paymentDealId!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: string;

  @ApiProperty({ type: StatusEventResponseDto, isArray: true })
  statusEvents!: StatusEventResponseDto[];

  @ApiPropertyOptional({ type: String, format: 'uuid', description: 'Other party user id' })
  counterpartyId?: string;

  @ApiPropertyOptional({ type: String, nullable: true, description: 'Other party display name' })
  counterpartyDisplayName?: string | null;

  @ApiPropertyOptional({ type: String, description: 'Action available to the caller' })
  nextAction?: string;
}
