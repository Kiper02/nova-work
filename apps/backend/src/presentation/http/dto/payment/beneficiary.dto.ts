import { ApiProperty } from '@nestjs/swagger';
import { RequisiteSummaryDto } from './requisite-summary.dto.js';

export class BeneficiaryDto {
  @ApiProperty({ type: String, format: 'uuid', example: 'c9d9d0d0-1111-4111-8111-111111111111' })
  id!: string;

  @ApiProperty({ type: String, format: 'uuid', example: 'c9d9d0d0-1111-4111-8111-111111111111' })
  userId!: string;

  @ApiProperty({
    type: String,
    enum: ['INDIVIDUAL', 'SELF_EMPLOYED', 'SOLE_PROPRIETOR', 'LEGAL_ENTITY'],
    example: 'INDIVIDUAL',
  })
  subjectType!: string;

  @ApiProperty({ type: String, enum: ['PENDING', 'VERIFIED', 'REJECTED'], example: 'VERIFIED' })
  verificationStatus!: string;

  @ApiProperty({ type: String, nullable: true, example: 'provider-beneficiary-1' })
  providerExternalId!: string | null;

  @ApiProperty({ type: RequisiteSummaryDto })
  requisiteSummary!: RequisiteSummaryDto;

  @ApiProperty({ type: String, format: 'date-time', example: '2026-11-29T12:00:00.000Z' })
  createdAt!: string;

  @ApiProperty({ type: String, format: 'date-time', example: '2026-11-29T12:00:00.000Z' })
  updatedAt!: string;
}
