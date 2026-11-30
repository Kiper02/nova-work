import { ApiProperty } from '@nestjs/swagger';
import { DealSplitDto } from './deal-split.dto.js';

export class DealDto {
  @ApiProperty({ type: String, format: 'uuid', example: 'c9d9d0d0-1111-4111-8111-111111111111' })
  id!: string;

  @ApiProperty({ type: String, format: 'uuid', example: 'c9d9d0d0-1111-4111-8111-111111111111' })
  userId!: string;

  @ApiProperty({ type: String, example: 'nominal-account-1' })
  nominalAccountId!: string;

  @ApiProperty({ type: Number, example: 100000 })
  amountMinor!: number;

  @ApiProperty({ type: String, example: 'RUB' })
  currency!: string;

  @ApiProperty({ type: Number, example: 5000 })
  platformFeeMinor!: number;

  @ApiProperty({ type: Number, example: 95000 })
  netPayoutMinor!: number;

  @ApiProperty({
    type: String,
    enum: ['CREATED', 'HELD', 'SPLIT', 'PAID', 'FAILED', 'CANCELLED'],
    example: 'PAID',
  })
  status!: string;

  @ApiProperty({ type: String, format: 'date-time', example: '2026-11-29T12:00:00.000Z' })
  createdAt!: string;

  @ApiProperty({ type: String, format: 'date-time', example: '2026-11-29T12:00:00.000Z' })
  updatedAt!: string;

  @ApiProperty({ type: [DealSplitDto] })
  splits!: DealSplitDto[];
}
