import { ApiProperty } from '@nestjs/swagger';
import {
  AGREEMENT_REASON_MAX_LENGTH,
  AGREEMENT_STATUSES,
  type AgreementStatus,
} from '@shared/constants/index.js';

export class StatusEventResponseDto {
  @ApiProperty({ enum: AGREEMENT_STATUSES, nullable: true })
  fromStatus!: AgreementStatus | null;

  @ApiProperty({ enum: AGREEMENT_STATUSES })
  toStatus!: AgreementStatus;

  @ApiProperty({ type: String, format: 'uuid' })
  actorId!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    maxLength: AGREEMENT_REASON_MAX_LENGTH,
    description: 'Present only for rejection or cancellation',
  })
  reason!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  occurredAt!: string;
}
